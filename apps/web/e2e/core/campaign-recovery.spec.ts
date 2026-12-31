import { expect, test, type Page } from "@playwright/test";

async function enter(page: Page, seed = 15) {
  await page.goto("/?seed=" + seed);
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("前往出征准备");
  await click("抽取首趟任务");
  await page.locator("button[data-quest]").first().click();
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
  await click("存档管理");
  await click("自动备份");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await expect(dialog.locator('[data-source="draft"]')).toContainText("1 步");
  await expect(dialog.locator('[data-source="auto"]')).toContainText("进入地牢");
  await expect(dialog.locator('[data-source="draft"] li')).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath("recovery.png") });
  await dialog.locator('[data-source="draft"]').getByRole("button", { name: /^读取/ }).click();
  await expect(page.getByRole("status")).toContainText("已读取恢复草稿 · 第 1 步");
  await expect(page.getByRole("button", { name: "掷开局补给骰" })).toBeEnabled();
  await page.reload();
  await click("存档管理");
  await click("读取快捷档");
  await expect(page.getByRole("status")).toContainText("已读取本机快捷档 · 第 0 步");
});

test("草稿被破坏时拒绝读档，原有节点仍可恢复", async ({ page }) => {
  const click = await enter(page);
  await expect(page.getByRole("status")).toContainText("自动备份 · 第 0 步");
  await click("抽取迫近威胁");
  await page.reload();
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((key) =>
      key.startsWith("ddbg.core-quest.save.v1.draft."),
    )!;
    const raw = localStorage.getItem(key)!;
    const prefix = raw.slice(0, raw.indexOf("|") + 1);
    const slot = JSON.parse(raw.slice(prefix.length));
    // 故障注入只破坏摘要，检查读档拒绝。
    slot.save.stateDigest = "sha256:" + "0".repeat(64);
    localStorage.setItem(key, prefix + JSON.stringify(slot));
  });
  await click("存档管理");
  await click("自动备份");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await dialog.locator('[data-source="draft"]').getByRole("button", { name: /^读取/ }).click();
  await expect(dialog.getByRole("status")).toContainText("未替换当前进度");
  await dialog.locator('[data-source="auto"] button').click();
  await expect(page.getByRole("status")).toContainText("已读取自动备份 · 第 0 步");
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeEnabled();
});

test("不同种子的页面改写快捷档后，原页可核对目标、取消或确认读取", async ({ page, context }) => {
  const click = await enter(page);
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await click("保存进度");
  await expect(status).toContainText("已保存到本机快捷档");
  const other = await context.newPage();
  const next = await enter(other, 16);
  await next("抽取迫近威胁");
  await next("保存进度");
  await expect(status).toContainText("快捷档已由其他页面更新");
  await expect(status).not.toContainText("已保存到本机快捷档");
  const read = async (accept: boolean) => {
    const prompt = page.waitForEvent("dialog");
    await click("存档管理");
    const action = click("读取快捷档");
    const dialog = await prompt;
    const message = dialog.message();
    if (accept) await dialog.accept();
    else await dialog.dismiss();
    await action;
    expect(message).toMatch(/种子 16 · 第 1 幕 · .+ · 第 1 步/);
  };
  await read(false);
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeEnabled();
  await read(true);
  await expect(status).toContainText("已读取本机快捷档 · 第 1 步");
  await expect(status).not.toContainText("已由其他页面更新");
  await expect(page.getByRole("button", { name: "掷开局补给骰" })).toBeEnabled();
});

test("移除当前草稿后刷新不会补写，下一步仍可生成新草稿", async ({ page }) => {
  const click = await enter(page);
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const remove = async () => {
    await click("抽取迫近威胁");
    await expect(status).toContainText("恢复草稿 · 第 1 步");
    await click("存档管理");
    await click("存档位");
    await click("自动备份");
    const dialog = page.getByRole("dialog", { name: "本机存档位" });
    await expect(dialog.locator('[data-source="draft"]')).toContainText("本页使用中");
    await click("移除草稿");
    await click("确认移除");
    await expect(dialog.locator('[data-source="draft"]')).toHaveCount(0);
    await dialog.getByRole("button", { name: "关闭", exact: true }).click();
    await expect(status).toContainText("自动备份 · 第 0 步 · 当前 1 步");
  };
  await expect(status).toContainText("自动备份 · 第 0 步");
  await remove();
  await page.reload();
  await page.getByRole("button", { name: /继续上次.*第 0 步/ }).click();
  await remove();
  await click("掷开局补给骰");
  await expect(status).toContainText("恢复草稿 · 第 2 步");
  await page.reload();
  await page.getByRole("button", { name: /继续上次.*第 2 步/ }).click();
  await expect(status).toContainText("已读取恢复草稿 · 第 2 步");
});

test("两页分别恢复各自的草稿，同任务才提示共用快捷档", async ({ page, context }) => {
  const click = await enter(page);
  const other = await context.newPage();
  await click("抽取迫近威胁");
  // 第 0 步节点已有同键保护副本，必须等到两个页面都真正写完第 1 步。
  await expect(page.getByRole("status")).toContainText("恢复草稿 · 第 1 步");
  const otherClick = await enter(other, 16);
  await otherClick("抽取迫近威胁");
  await expect(other.getByRole("status")).toContainText("恢复草稿 · 第 1 步");
  await expect(page.getByText(/同种子任务另有页面/)).toHaveCount(0);
  await page.reload();
  await click("存档管理");
  await click("自动备份");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  const drafts = dialog.locator('[data-source="draft"]');
  await expect(drafts).toHaveCount(2);
  await drafts.filter({ hasText: "种子 15" }).getByRole("button", { name: /^读取/ }).click();
  await expect(page.getByRole("status")).toContainText("已读取恢复草稿 · 第 1 步");
  const home = await context.newPage();
  await home.goto("/");
  await home.getByRole("button", { name: /继续上次.*种子 16.*第 1 步/ }).click();
  await expect(home.getByRole("status")).toContainText("已读取恢复草稿 · 第 1 步");
  await expect(other.getByText(/同种子任务另有页面/)).toBeVisible();
  await expect(home.getByText(/同种子任务另有页面/)).toBeVisible();
  await expect(page.getByText(/同种子任务另有页面/)).toHaveCount(0);
  await home.close();
  await expect(other.getByText(/同种子任务另有页面/)).toHaveCount(0);
  await page.reload();
  await click("存档管理");
  await click("自动备份");
  const remove = drafts.filter({ hasText: "种子 15" });
  await remove.getByRole("button", { name: "移除草稿" }).click();
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(drafts).toHaveCount(2);
  await remove.getByRole("button", { name: "移除草稿" }).click();
  await remove.getByRole("button", { name: "确认移除" }).click();
  await expect(drafts).toHaveCount(1);
  await expect(drafts).toContainText("种子 16");
});

test("共享节点全部轮换后，原页仍能从独立草稿继续并写入具名存档", async ({ page, context }) => {
  const click = await enter(page);
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await click("抽取迫近威胁");
  await click("掷开局补给骰");
  for (let i = 0; i < 3; i++)
    await page.getByTestId("dungeon-pending-choice").getByRole("button").first().click();
  await click("查看唯一路线风险");
  await expect(page.getByRole("button", { name: "返回探索 · Esc" })).toBeVisible();
  await page.locator('[data-route="true"]').first().click();
  await expect(page.locator('g[data-planned="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: /^确认前往 / }).click();
  await expect(status).toContainText("自动备份 · 第 7 步");
  await click("存档管理");
  await click("存档位");
  await click("自动备份");
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await expect(dialog.locator('[data-source="draft"]')).toHaveCount(0);
  await expect(dialog.locator('[data-source="auto"]').first()).toContainText("种子 15 · 7 步");
  const other = await context.newPage();
  for (const seed of [16, 17, 18]) {
    await enter(other, seed);
    await expect(other.getByRole("status")).toContainText("自动备份 · 第 0 步");
  }
  await expect(dialog.locator('[data-source="auto"]').first()).toContainText("种子 15 · 7 步");
  await click("刷新列表");
  await expect(dialog.locator('[data-source="draft"]')).toContainText("种子 15 · 7 步");
  await dialog.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(status).toContainText("恢复草稿 · 第 7 步");
  await page.reload();
  await expect(page.getByRole("button", { name: /继续上次.*种子 18/ })).toBeVisible();
  await click("存档管理");
  await click("自动备份");
  await expect(dialog.locator('[data-source="auto"]')).toHaveCount(3);
  await dialog.getByRole("checkbox", { name: /只看草稿/ }).check();
  const draft = dialog.locator("article");
  await expect(draft).toHaveCount(1);
  await expect(draft).toContainText("种子 15 · 7 步");
  await draft.getByRole("button", { name: /^读取/ }).click();
  await expect(status).toContainText("已读取恢复草稿 · 第 7 步");
  await click("掷探索骰并开始结算");
  await click("存档管理");
  await click("存档位");
  await dialog.getByLabel("战役名称").fill("宿营前");
  await click("写入 1");
  await expect(dialog.getByText("宿营前", { exact: true })).toBeVisible();
  await page.reload();
  await click("存档管理");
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
  for (const label of [
    "前往出征准备",
    "抽取首趟任务",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
  ]) {
    await click(label);
    if (label === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  const cue = page.getByTestId("player-handoff");
  await expect(cue).toHaveText("乙 · 恶女");
  await page.getByTestId("dungeon-pending-choice").getByRole("button").first().click();
  await expect(cue).toHaveText("甲 · 强盗");
  await click("保存进度");
  await expect(page.getByRole("status")).toContainText("已保存到本机快捷档");
  await page.reload();
  await click("存档管理");
  await click("读取快捷档");
  await expect(cue).toHaveText("甲 · 强盗");
  await page.getByRole("button", { name: /战役概览/ }).click();
  await click("分配同屏玩家");
  await click("单人");
  await click("确认分配");
  await page.keyboard.press("Escape");
  await expect(cue).toHaveCount(0);
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
});

test("四人补给双击和长按不能替下一位选择，修女仍可连续自选两颗", async ({ page }) => {
  await page.goto("/?seed=15");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const name of [
    "分配同屏玩家",
    "4 人",
    "确认分配",
    "Radiant",
    "前往出征准备",
    "抽取首趟任务",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "火把",
  ]) {
    await button(name).click();
    if (name === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  const tray = page.getByRole("region", { name: "开局补给" });
  const cue = page.getByTestId("player-handoff");
  await expect(cue).toHaveText("玩家 2 · 恶女");
  await button("药水").dblclick();
  await expect(cue).toHaveText("玩家 3 · 强盗");
  await expect(tray.getByRole("heading")).toBeFocused();
  await expect(tray).toContainText("已加入药水 ×1");
  await expect(tray).toContainText("公共补给 5/16");
  await button("药水").focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(cue).toHaveText("玩家 4 · 修女");
  await expect(tray).toContainText("公共补给 6/16");
  await button("食物").dblclick();
  await expect(page.getByTestId("tabletop-provision-count")).toContainText("8/16");
});

test("提前回村后双击或长按不能连续升级，支付一次只升一级", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?seed=15");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const action of [
    "Radiant",
    "前往出征准备",
    "抽取首趟任务",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "火把",
    "药水",
    "工具（铲子）",
    "火把",
    "食物",
    "离开地牢",
    "全员同意离开",
    "核对本次任务收益",
    "兑换剩余补给并完成回村",
  ]) {
    await button(action).click();
    if (action === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  await page.getByText("建筑升级与下次出征准备", { exact: true }).click();
  const shop = button("升级铁匠（10 金）");
  const quote = page.getByRole("dialog", { name: "升级铁匠" });
  const buildings = page.getByTestId("hamlet-buildings");
  await shop.dblclick();
  await expect(quote).toContainText("铁匠 I → II");
  await expect(quote).toContainText("28 → 18");
  await page.keyboard.press("Escape");
  await expect(shop).toBeFocused();
  await expect(buildings).toContainText("铁匠 I");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(quote).toContainText("28 → 18");
  await button("取消").click();
  await shop.click();
  await button("确认支付 10 金").dblclick();
  await expect(quote).toHaveCount(0);
  await expect(buildings.getByText("铁匠 II", { exact: true })).toBeVisible();
  await shop.click();
  await expect(quote).toContainText("18 → 8");
  await button("确认支付 10 金").click();
  await expect(buildings).toContainText("铁匠 III");
  await expect(shop).toBeDisabled();
  await button("日志").click();
  await page.getByRole("searchbox").fill("铁匠");
  const log = page.getByRole("region", { name: "日志抽屉" });
  await expect(log).toContainText("2 条记录");
  await expect(log).toContainText("铁匠升至 III 级 · 支付 10 金 · 余额 8 金");
  await page.getByRole("searchbox").fill("blacksmith");
  await expect(log).toContainText("2 条记录");
});

test("读回入口后提前离开，村庄无收益消费可取消，跨日与自动备份跟随新进度", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?seed=15");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const cue = page.getByTestId("player-handoff");
  const confirmService = async (label: string, reason: string, accept = false) => {
    let prompt = "";
    page.once("dialog", async (dialog) => {
      prompt = dialog.message();
      if (accept) await dialog.accept();
      else await dialog.dismiss();
    });
    await click(label);
    expect(prompt).toContain(reason);
  };
  for (const name of [
    "分配同屏玩家",
    "4 人",
    "确认分配",
    "Radiant",
    "前往出征准备",
    "抽取首趟任务",
    "进入地牢",
  ]) {
    await click(name);
    if (name === "抽取首趟任务") await click("Scout Ahead I");
  }
  await expect(status).toContainText("自动备份 · 第 0 步");
  await page.reload();
  await page.getByRole("button", { name: /继续上次.*进入地牢.*第 0 步/ }).click();
  await expect(status).toContainText("已读取自动备份 · 第 0 步");
  for (const name of [
    "抽取迫近威胁",
    "掷开局补给骰",
    "火把",
    "药水",
    "药水",
    "工具（铲子）",
    "食物",
    "离开地牢",
  ])
    await click(name);
  const preview = page.getByRole("complementary", { name: "离开前核对" });
  await expect(preview).toContainText("本幕普通任务 0/2 → 1/2");
  await expect(preview).toContainText("任务 XP 0/3");
  await expect(preview).toContainText("每人 0 XP · 驿站 0 XP");
  await expect(preview).toContainText("现有 8 份补给");
  for (const name of ["全员同意离开", "核对本次任务收益"]) await click(name);
  await expect(button("开始回村结算")).toHaveCount(0);
  await expect(page.getByText("先使用补给", { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(button("兑换剩余补给并完成回村")).toBeInViewport({ ratio: 1 });
  await page.getByText("先使用补给", { exact: true }).click();
  await expect(page.getByRole("group", { name: "回村前补给" })).toBeVisible();
  await page.getByText("先使用补给", { exact: true }).click();
  for (const name of ["兑换剩余补给并完成回村", "抽村庄事件", "开始首日看守人", "疗养院 I 可访问"])
    await click(name);
  const care = "疗养院 I：治疗 5（1 金）";
  await expect(button(care)).toContainText("生命已满");
  await confirmService(care, "生命已满");
  await expect(cue).toContainText("十字军");
  await expect(page.getByTestId("dungeon-gold")).toContainText("28");
  await confirmService(care, "生命已满", true);
  await click("酒馆 I 可访问");
  const inn = "酒馆 I：压力 −3（1 金）";
  await confirmService(inn, "压力已为零");
  await expect(cue).toContainText("恶女");
  await expect(page.getByTestId("dungeon-gold")).toContainText("27");
  await confirmService(inn, "压力已为零", true);
  await click("跳过强盗今天的行动");
  await click("跳过修女今天的行动");
  const nextDay = button("开始第 2 天看守人");
  await expect(nextDay).toBeInViewport({ ratio: 1 });
  await expect(nextDay).toBeFocused();
  await expect(status).toHaveText("自动备份 · 第 18 步");
  await page.reload();
  await page.getByRole("button", { name: /继续上次.*村庄第 1 天结束.*第 18 步/ }).click();
  // 刷新后首次读取需冷启动回放 Worker，与 loadQuestAndWait 一样等待严格校验完成。
  await expect(status).toHaveText("已读取自动备份 · 第 18 步", { timeout: 20_000 });
  await nextDay.click();
  await click("公会 暂无可升级项");
  const guild = "访问公会：永久升级英雄/技能";
  await expect(button(guild)).toContainText("还差 2 XP");
  await click("预览升级 Smite");
  await expect(page.getByRole("button", { name: "放大 Smite II", exact: true })).toBeVisible();
  await confirmService(guild, "没有可升级项目");
  await expect(cue).toContainText("十字军");
  await confirmService(guild, "没有可升级项目", true);
  await expect(page.getByTestId("dungeon-pending-choice")).toContainText("暂无可升级项目");
  await click("结束公会访问");
  await expect(cue).toContainText("恶女");
});
