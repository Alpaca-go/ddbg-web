import { establishInitialThreatIfShown } from "../helpers/initial-threat-setup";
import { expect, test } from "@playwright/test";

test("UX-02A：正式探索地图优先布局与顶栏资源", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);

  await page.goto("/?seed=1");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.getByTestId("embark-mode-radiant").click();
  await click("前往出征准备");
  await expect(page.getByRole("button", { name: "抽取首趟任务", exact: true })).toBeEnabled({
    timeout: 45000,
  });
  await click("抽取首趟任务");
  await page.locator("button[data-quest]").first().click();
  await click("进入地牢");
  await establishInitialThreatIfShown(page);
  await click("掷开局补给骰");
  const choice = page.getByTestId("dungeon-pending-choice");
  for (let step = 0; step < 40; step++) {
    if (await page.getByTestId("formal-dungeon-exploration").count()) break;
    if (await choice.count()) {
      await choice.getByRole("button").first().click();
      continue;
    }
    const scout = page.getByRole("button", { name: "侦察", exact: true });
    if ((await scout.count()) && (await scout.isEnabled())) {
      await scout.click();
      continue;
    }
    throw new Error(await page.getByTestId("tabletop-formal-center").innerText());
  }

  await expect(page.getByTestId("formal-dungeon-exploration")).toBeVisible();
  await expect(page.getByTestId("quest-map-frame")).toBeVisible();
  await expect(page.getByTestId("tabletop-provision-count")).toContainText("/16");
  await expect(page.getByTestId("dungeon-exploration-decisions")).toBeVisible();
  await expect(page.getByTestId("dungeon-exploration-commands")).toBeVisible();
  const rail = page.getByTestId("formal-dungeon-actions");
  await expect(rail.getByTestId("tabletop-quest-progress")).toBeVisible();
  await expect(rail.getByLabel("探索补给", { exact: true })).toBeVisible();
  const map = page.getByTestId("quest-map-frame");
  const mapBefore = await map.boundingBox();

  const offered = page.locator('g[data-offered="true"]').first();
  await expect(offered).toHaveAttribute("aria-description", /未揭示|灰点/);
  await offered.dblclick();
  const route = page.locator('[data-route="true"]').first();
  await expect(route).toBeVisible();
  expect(await map.boundingBox()).toEqual(mapBefore);
  await expect(page.locator('g[data-planned="true"]')).toHaveCount(0);
  // 收起顶栏、日志时，背后的选路预览应保持原样。
  for (const control of [
    page.getByTestId("tabletop-flow-step"),
    page.getByRole("button", { name: "存档管理", exact: true }),
    page.getByRole("button", { name: "日志", exact: true }),
  ]) {
    await control.click();
    await page.keyboard.press("Escape");
    await expect(control).toBeFocused();
    await expect(route).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(offered).toBeVisible();
  await offered.focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(route).toBeVisible();
  await page.keyboard.press("Escape");
  await click("查看唯一路线风险");
  await expect(route).toBeVisible();
  await route.focus();
  for (const { width, height, tag } of [
    { width: 1280, height: 800, tag: "1280" },
    { width: 1920, height: 1080, tag: "1920" },
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({
      path: testInfo.outputPath(`ux02a-exploration-${tag}.png`),
    });
  }
  await click("存档管理");
  await click("存档位");
  await click("写入 1");
  const slots = page.getByRole("dialog", { name: "本机存档位" });
  await expect(slots.getByRole("status")).toContainText("已保存至存档位 1");
  await click("写入 1");
  await expect(slots.getByRole("button", { name: "确认覆盖 1" })).toBeVisible();
  await click("取消");
  await page.screenshot({ path: testInfo.outputPath("slots.png") });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("status")).toContainText("已保存到存档位 1");
  await page.reload();
  await click("存档管理");
  await click("读取 1");
  await expect(page.getByRole("status")).toContainText("已读取存档位 1", { timeout: 30000 });
  await expect(route).toHaveCount(0);
  await click("查看唯一路线风险");
  await expect(route).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(route).toHaveCount(0);
  await click("查看唯一路线风险");
  await expect(page.getByRole("status")).toContainText("已读取存档位 1");
  await route.press("Enter");
  await expect(page.locator('g[data-planned="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: /^确认前往 / }).click();
  await expect(page.getByRole("status")).toContainText("自动备份 · 第 8 步", { timeout: 15000 });
  await expect(page.getByRole("button", { name: "掷探索骰并开始结算" })).toBeVisible();
  const routeSummary = page.getByTestId("formal-dungeon-actions").getByText(/S → .*结算危险后抵达/);
  const selected = await routeSummary.innerText();
  const marker = page.locator('.quest-map-frame g[data-planned="true"]');
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveAttribute("data-party", "false");
  const destination = await marker.getAttribute("data-testid");
  await click("离开地牢");
  await expect(page.getByRole("button", { name: "掷探索骰并开始结算" })).toHaveCount(0);
  await click("取消离开");
  await expect(routeSummary).toHaveText(selected);
  await expect(marker).toHaveAttribute("data-testid", destination!);
  await click("掷探索骰并开始结算");
  await expect(page.getByRole("button", { name: "离开地牢", exact: true })).toHaveCount(0);
});
