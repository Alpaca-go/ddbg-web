import { expect } from "@playwright/test";
import { loadQuestAndWait, seedLocalQuestSave } from "../helpers/local-quest-save";
import { ssrTest } from "../helpers/ssr-test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";
import type { QuestSave } from "../../../../packages/data/src/shared/quest-save";

const test = ssrTest(import.meta.url);

test("B12：回村结算后抽取下一任务并进入第二任务开局补给", async ({ page }) => {
  test.setTimeout(180_000);
  page.setDefaultTimeout(15_000);

  const server = await createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
  let save: QuestSave;
  try {
    // 与正式读档入口共享完整目录，避免手工拼装出从未发布的卡牌顺序。
    const { taskSources: sources } = await server.ssrLoadModule(
      fileURLToPath(new URL("../../src/dungeon-sandbox/task-sources.ts", import.meta.url)),
    );
    const offerHelper = await server.ssrLoadModule(
      fileURLToPath(
        new URL("../../../../packages/engine/tests/helpers/quest-offer-seed.ts", import.meta.url),
      ),
    );

    const seed = offerHelper.scoutThenWipeOfferSeed(sources);
    const fixture = offerHelper.firstQuestHamletReadySave(sources, seed, "quest:p001", 4);
    expect(fixture.game.dungeon!.hamlet!.phase).toBe("preparationComplete");
    save = fixture.save;
  } finally {
    await server.close();
  }

  await page.goto("/");
  await seedLocalQuestSave(page, save);
  await loadQuestAndWait(page);

  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-phase", "hamlet");
  await expect(page.getByTestId("hamlet-event")).toContainText("准备天数已用完");
  await expect(page.getByTestId("offer-next-quest")).toBeVisible();

  await page.getByTestId("offer-next-quest").click();
  await page.setViewportSize({ width: 1093, height: 614 });
  const choice = page.getByTestId("dungeon-pending-choice");
  await expect(choice).toContainText("选择下一任务");
  const cards = choice.locator("button[data-quest]");
  await expect(cards).toHaveCount(2);
  const questLabel = (await cards.nth(1).innerText()).trim();
  const other = (await cards.first().innerText()).trim();
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const drawnStep = save.commands.length + 1;
  await expect(status).toContainText("第 " + drawnStep + " 步");
  const confirm = choice.getByRole("button", { name: "确认出征" });
  await expect(confirm).toBeDisabled();
  await expect(confirm).toBeInViewport({ ratio: 1 });
  const before = await confirm.boundingBox();
  await cards.first().click();
  await choice
    .getByRole("button", { name: /放大查看任务卡/ })
    .nth(1)
    .click();
  await expect(page.getByTestId("card-inspect-modal")).toContainText(questLabel);
  await page.keyboard.press("Escape");
  await expect(cards.first()).toHaveAttribute("aria-pressed", "true");
  await cards.nth(1).click();
  await expect(choice.locator(".quest-kept")).toContainText("保留 " + questLabel);
  await expect(choice.locator(".quest-kept")).toContainText("永久弃置 " + other);
  await expect(confirm).toBeInViewport({ ratio: 1 });
  expect((await confirm.boundingBox())!.x).toBeCloseTo(before!.x, 0);
  await expect(status).toContainText("第 " + drawnStep + " 步");
  await expect(status).not.toContainText("未保存");
  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-phase", "hamlet");
  await choice.getByRole("button", { name: "确认出征" }).click();

  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-phase", "expeditionPrep");
  await expect(page.getByTestId("expedition-prep-center")).toBeVisible();
  await expect(page.getByRole("button", { name: "掷开局补给骰", exact: true })).toBeVisible();
  await expect(page.getByTestId("phase-crumb-expeditionPrep")).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByTestId("quest-card-readonly-name")).toHaveText(questLabel);
  const committed = "第 " + (drawnStep + 1) + " 步";
  await expect(status).toContainText(committed);
  await page.reload();
  await page.getByRole("button", { name: new RegExp("继续上次.*" + committed) }).click();
  await expect(page.getByTestId("quest-card-readonly-name")).toHaveText(questLabel, {
    timeout: 30000,
  });
  await page.getByRole("button", { name: "日志", exact: true }).click();
  const record = page
    .getByRole("region", { name: "日志抽屉" })
    .getByRole("listitem")
    .filter({ hasText: "出征 " + questLabel });
  await expect(record).toContainText("永久弃置");
  await expect(record).toContainText(other);
});
