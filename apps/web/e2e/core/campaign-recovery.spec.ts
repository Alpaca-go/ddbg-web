import { expect, test, type Page } from "@playwright/test";

async function enter(page: Page, seed = 15) {
  await page.goto("/?seed=" + seed);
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
    const key = Object.keys(localStorage).find((k) =>
      k.startsWith("ddbg.core-quest.save.v1.draft."),
    )!;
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

test("共享节点全部轮换后，原页仍能从独立草稿继续并写入具名存档", async ({ page, context }) => {
  const click = await enter(page);
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await click("抽取迫近威胁");
  await click("掷开局补给骰");
  for (let i = 0; i < 3; i++)
    await page.getByTestId("dungeon-pending-choice").getByRole("button").first().click();
  await click("选择下一段探索");
  await expect(status).toContainText("自动备份 · 第 6 步");
  await click("存档位");
  await click("自动备份");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await expect(dialog.locator('[data-source="draft"]')).toHaveCount(0);
  await expect(dialog.locator('[data-source="auto"]').first()).toContainText("种子 15 · 6 步");
  const other = await context.newPage();
  for (const seed of [16, 17, 18]) {
    await enter(other, seed);
    await expect(other.getByRole("status")).toContainText("自动备份 · 第 0 步");
  }
  await expect(dialog.locator('[data-source="auto"]').first()).toContainText("种子 15 · 6 步");
  await click("刷新列表");
  await expect(dialog.locator('[data-source="draft"]')).toContainText("种子 15 · 6 步");
  await dialog.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(status).toContainText("恢复草稿 · 第 6 步");
  await page.reload();
  await click("恢复进度");
  await expect(dialog.locator('[data-source="auto"]')).toHaveCount(3);
  await dialog.getByRole("checkbox", { name: /只看草稿/ }).check();
  const draft = dialog.locator("article");
  await expect(draft).toHaveCount(1);
  await expect(draft).toContainText("种子 15 · 6 步");
  await draft.getByRole("button", { name: /^读取/ }).click();
  await expect(status).toContainText("已读取恢复草稿 · 第 6 步");
  await page.locator('[data-route="true"]').first().click();
  await click("掷探索骰并开始结算");
  await click("存档位");
  await dialog.getByLabel("战役名称").fill("宿营前");
  await click("写入 1");
  await expect(dialog.getByText("宿营前", { exact: true })).toBeVisible();
  await page.reload();
  await click("存档位");
  await expect(dialog.getByText("宿营前", { exact: true })).toBeVisible();
  await click("读取 1");
  await expect(status).toContainText("已读取存档位 1 · 第 8 步");
});

test("两名玩家按席位接手开局补给，读档后还能修改或关闭同屏分配", async ({ page }) => {
  await page.goto("/?seed=15");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("分配同屏玩家");
  await click("2 人");
  await page.getByLabel("玩家 1 昵称").fill("甲");
  await page.getByLabel("玩家 2 昵称").fill("乙");
  await click("确认分配");
  for (const label of ["前往出征准备", "抽取首趟任务", "进入地牢", "抽取迫近威胁", "掷开局补给骰"])
    await click(label);
  const cue = page.getByTestId("player-handoff");
  await expect(cue).toHaveText("乙 · 恶女");
  await page.getByTestId("dungeon-pending-choice").getByRole("button").first().click();
  await expect(cue).toHaveText("甲 · 强盗");
  await click("保存进度");
  await expect(page.getByRole("status")).toContainText("已保存到本机快捷档");
  await page.reload();
  await click("读取本机存档");
  await expect(cue).toHaveText("甲 · 强盗");
  await click("战役设置");
  await click("分配同屏玩家");
  await click("单人");
  await click("确认分配");
  await page.keyboard.press("Escape");
  await expect(cue).toHaveCount(0);
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
});
