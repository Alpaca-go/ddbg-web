import { expect, test } from "@playwright/test";
import { loadQuestAndWait, readSavedDungeon, saveQuestAndWait } from "../helpers/local-quest-save";

test("正式首趟抽到 Worm Squash，出征后保存并重载", async ({ page }) => {
  await page.goto("/?seed=1");
  await page.getByTestId("content-pack-warrens").check();
  await page.getByTestId("content-pack-cove").check();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page
    .getByRole("combobox", { name: "首趟任务抽法" })
    .selectOption("hamlet-quest-draw:warrens-two");
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  const quests = page.getByTestId("quest-pair");
  await expect(quests.locator("button[data-quest]")).toHaveCount(2);
  await expect(quests.locator('button[data-quest="quest:warrens:p004"]')).toHaveCount(1);
  await quests.locator('button[data-quest="quest:warrens:p004"]').click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  const pool = page.getByTestId("initial-threat-setup");
  await expect(pool).toContainText(/Cove|海湾/);
  await expect(pool).toContainText(/Warrens|兽窟/);
  await expect(pool).toContainText("遗迹");
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toBeVisible();
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).click();
  await saveQuestAndWait(page);
  expect(await readSavedDungeon(page)).toMatchObject({
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
  });
  await page.reload();
  await loadQuestAndWait(page);
  await expect(page.getByTestId("campaign-active-packs")).toContainText("Warrens");
  await expect(page.getByRole("button", { name: "保存进度", exact: true })).toBeVisible();
});

test("Warrens Stygian 从地点池抽到 Brigand Vvulf，严格重载后仍是同一首领", async ({ page }) => {
  await page.goto("/?seed=18");
  await page.getByTestId("content-pack-warrens").check();
  await page.getByTestId("embark-mode-stygian").click();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page
    .getByRole("combobox", { name: "首趟任务抽法" })
    .selectOption("hamlet-quest-draw:warrens-two");
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await expect(page.locator("button[data-quest]")).toHaveCount(2);
  await page.locator("button[data-quest]").first().click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  const pool = page.getByTestId("initial-threat-setup");
  await expect(pool).toContainText(/Warrens|兽窟/);
  await expect(pool).toContainText("遗迹");
  await expect(pool).not.toContainText(/Cove|海湾/);
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  const result = page.getByTestId("initial-threat-result");
  await expect(result).toContainText("Brigand Vvulf I");
  const revealed = await result.innerText();
  await saveQuestAndWait(page);
  expect(await readSavedDungeon(page)).toMatchObject({
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
  });
  await page.reload();
  await loadQuestAndWait(page);
  await expect(result).toHaveText(revealed, { useInnerText: true });
});
