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
  const choice = page.getByTestId("dungeon-pending-choice");
  await expect(choice).toContainText("选择下一任务");
  const questButton = choice.getByRole("button").first();
  const questLabel = (await questButton.innerText()).trim();
  await questButton.click();

  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-phase", "expeditionPrep");
  await expect(page.getByTestId("expedition-prep-center")).toBeVisible();
  await expect(page.getByRole("button", { name: "掷开局补给骰", exact: true })).toBeVisible();
  await expect(page.getByTestId("phase-crumb-expeditionPrep")).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByTestId("quest-card-readonly-name")).toHaveText(questLabel);
});
