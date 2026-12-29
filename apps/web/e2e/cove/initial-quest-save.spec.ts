import { expect, test } from "@playwright/test";

test("Cove 首趟抽取地点任务并在刷新后读档", async ({ page }) => {
  await page.goto("/?seed=2");
  await page.getByTestId("content-pack-cove").check();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page
    .getByRole("combobox", { name: "首趟任务抽法" })
    .selectOption("hamlet-quest-draw:cove-two");
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();

  const quests = page.getByTestId("quest-pair");
  const options = quests.locator("button[data-quest]");
  await expect(options).toHaveCount(2);
  const ids = await options.evaluateAll((items) =>
    items.map((item) => item.getAttribute("data-quest")!),
  );
  expect(ids).toEqual([
    expect.stringMatching(/^quest:cove:/),
    expect.stringMatching(/^quest:cove:/),
  ]);
  await quests.locator("button[data-quest]").nth(1).click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("campaign-active-packs")).toContainText("核心包 + Cove");

  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("已保存");
  await page.reload();
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByTestId("campaign-active-packs")).toContainText("核心包 + Cove");
  await expect(page.getByRole("button", { name: "保存进度", exact: true })).toBeVisible();
});
