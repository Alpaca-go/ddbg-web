import { expect, test, type Page } from "@playwright/test";

async function enter(page: Page) {
  await page.goto("/?seed=15");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("前往出征准备");
  await click("抽取首趟任务");
  await click("进入地牢");
  return click;
}

test("自动备份与快捷档分开，刷新后可从最新一步的草稿继续", async ({ page }, testInfo) => {
  const click = await enter(page);
  await expect(page.getByRole("status")).toContainText("自动备份 · 第 0 步");
  await click("保存进度");
  await expect(page.getByRole("status")).toContainText("已保存到本机快捷档");
  await click("抽取迫近威胁");
  await expect(page.getByRole("status")).toContainText("步后有未保存操作");
  await page.reload();
  await click("恢复进度");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await expect(dialog.locator('[data-source="draft"]')).toContainText("1 步");
  await expect(dialog.locator('[data-source="auto"]')).toContainText("进入地牢");
  await expect(dialog.locator('[data-source="draft"] li')).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath("recovery.png") });
  await dialog.locator('[data-source="draft"] button').click();
  await expect(page.getByRole("status")).toContainText("已读取恢复草稿 · 第 1 步");
  await expect(page.getByRole("button", { name: "掷开局补给骰" })).toBeEnabled();
  await page.reload();
  await click("读取本机存档");
  await expect(page.getByRole("status")).toContainText("已读取本机快捷档 · 第 0 步");
});

test("草稿被破坏时拒绝读档，原有节点仍可恢复", async ({ page }) => {
  const click = await enter(page);
  await expect(page.getByRole("status")).toContainText("自动备份 · 第 0 步");
  await click("抽取迫近威胁");
  await page.reload();
  await page.evaluate(() => {
    const key = "ddbg.core-quest.save.v1.draft";
    const raw = localStorage.getItem(key)!;
    const prefix = raw.slice(0, raw.indexOf("|") + 1);
    const slot = JSON.parse(raw.slice(prefix.length));
    // 故障注入只破坏摘要，检查读档拒绝。
    slot.save.stateDigest = "sha256:" + "0".repeat(64);
    localStorage.setItem(key, prefix + JSON.stringify(slot));
  });
  await click("恢复进度");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await dialog.locator('[data-source="draft"] button').click();
  await expect(dialog.getByRole("status")).toContainText("未替换当前进度");
  await dialog.locator('[data-source="auto"] button').click();
  await expect(page.getByRole("status")).toContainText("已读取自动备份 · 第 0 步");
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeEnabled();
});
