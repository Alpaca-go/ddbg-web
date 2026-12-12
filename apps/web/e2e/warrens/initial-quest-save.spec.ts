import { expect, test } from "@playwright/test";

test("正式首趟抽到 Worm Squash，出征后保存并重载", async ({ page }) => {
  await page.goto("/?seed=1");
  await page.getByTestId("content-pack-warrens").check();
  await page.getByTestId("content-pack-cove").check();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page
    .getByRole("combobox", { name: "首趟任务抽法" })
    .selectOption("hamlet-quest-draw:warrens-two");
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  const quests = page.getByRole("combobox", { name: "任务卡", exact: true });
  await expect(quests.locator("option")).toHaveCount(2);
  await expect(quests.locator('option[value="quest:warrens:p004"]')).toHaveCount(1);
  await quests.selectOption("quest:warrens:p004");
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("initial-threat-setup")).toContainText("Brigand Vvulf");
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toBeVisible();
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).click();
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("已保存");
  await page.reload();
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByTestId("campaign-active-packs")).toContainText("Warrens");
  await expect(page.getByRole("button", { name: "保存进度", exact: true })).toBeVisible();
});

test("Warrens Stygian 正式出征开放当地 Boss 池并能严格重载", async ({ page }) => {
  await page.goto("/?seed=1");
  await page.getByTestId("content-pack-warrens").check();
  await page.getByTestId("embark-mode-stygian").click();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page
    .getByRole("combobox", { name: "首趟任务抽法" })
    .selectOption("hamlet-quest-draw:warrens-two");
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "任务卡", exact: true }).locator("option"),
  ).toHaveCount(2);
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("initial-threat-setup")).toContainText("Brigand Vvulf");
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toBeVisible();
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("已保存");
  await page.reload();
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toBeVisible();
});
