import { expect, test } from "@playwright/test";
import { loadQuestAndWait, saveQuestAndWait } from "../helpers/local-quest-save";

test("开局多选内容包、固定核心包，保存读取沿用原选择", async ({ page }) => {
  await page.goto("/");
  // 首次访问时 Vite 需转换战役目录，等待建队页挂载后再检查默认选择。
  await expect(page.getByTestId("campaign-content-packs")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("content-pack-core")).toBeChecked();
  await expect(page.getByTestId("content-pack-core")).toBeDisabled();
  await expect(page.getByTestId("content-pack-weald")).not.toBeChecked();
  await page.getByTestId("content-pack-weald").check();
  await page.getByTestId("content-pack-cove").check();
  await page.getByTestId("content-pack-warrens").check();
  await page.getByTestId("content-pack-warrens").uncheck();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  const seed = page.getByLabel("战役随机种子", { exact: true });
  const first = await seed.inputValue();
  expect(first).toMatch(/^\d+$/);
  expect(Number(first)).toBeLessThanOrEqual(0xffffffff);
  await page.getByText("高级选项 · 战役种子").click();
  await expect(page.getByText("当前种子 " + first)).toBeVisible();
  await page.getByRole("button", { name: "返回建队", exact: true }).click();
  await expect(page.getByTestId("content-pack-weald")).toBeChecked();
  await expect(page.getByTestId("content-pack-cove")).toBeChecked();
  await expect(page.getByTestId("content-pack-warrens")).not.toBeChecked();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await expect(seed).toHaveValue(first);
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await page.locator("button[data-quest]").first().click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("campaign-active-packs")).toContainText("核心包 + Weald + Cove");
  await expect(page.getByTestId("campaign-content-packs")).toHaveCount(0);
  await saveQuestAndWait(page);
  await page.goto("/?seed=0");
  await loadQuestAndWait(page);
  await expect(page.getByTestId("campaign-active-packs")).toContainText("核心包 + Weald + Cove");
  await page.getByRole("button", { name: /战役概览/ }).click();
  await expect(page.getByRole("dialog", { name: "战役概览" })).toContainText(
    "种子 " + first + " · 第 0 步",
  );
});
