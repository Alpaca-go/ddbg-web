import { test, expect } from "@playwright/test";

test("四席战斗记录区分位移待选、击杀回退、重新提交和暴击治疗", async ({ page }, info) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?seed=687770518");
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const press = async (...items: (string | RegExp)[]) => {
    for (const name of items) await button(name).click({ timeout: 30000 });
  };
  const shot = (id: string) => page.screenshot({ path: info.outputPath(id + ".jpg") });
  const eat = /^用 1 份食物/,
    torch = /^用 1 份火把/,
    trap = /^接受陷阱攻击/;
  const start = "结算回合开始效果",
    end = "结束回合",
    attack = "攻击 1 个目标",
    enemy = "选择目标 · 2 · Cultist Brawler";
  await press(
    "分配同屏玩家",
    "4 人",
    "确认分配",
    "前往出征准备",
    "抽取首趟任务",
    "Dem Bones I",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "确认前往 F",
    "掷探索骰并开始结算",
    /一起结算本人的/,
    eat,
    eat,
    "强盗第 1 颗 · 饥饿",
    eat,
    "承受危险 基础压力 +2",
    "修女第 1 颗 · 饥饿",
    eat,
    trap,
  );
  await expect(page.locator(".journey-recap summary")).toContainText("4 份");
  await page.locator(".journey-recap summary").click();
  await expect(page.locator(".journey-recap")).toContainText("闪避");
  await expect(page.getByTestId("dice-tray")).toBeHidden();
  await shot("recap");
  await press(
    "确认前往 D",
    "掷探索骰并开始结算",
    trap,
    trap,
    "恶女第 1 颗 · 奇物",
    torch,
    "结算当前奇物",
    "恶女 装备 Speed Stone",
    eat,
    "强盗第 1 颗 · 碎石",
  );
  const dice = page.getByTestId("dungeon-rolls");
  await expect(dice).toContainText("缺少工具");
  await expect(dice).not.toContainText("可用工具");
  await expect(dice.locator("[data-die-id='hero-0:1']")).toContainText("暴击");
  await expect(dice.locator("[data-die-id='hero-0:2']")).toContainText("闪避");
  await expect(dice).toContainText("火把 −1 · Bookshelf");
  await shot("tools");
  await press(
    /^承受危险/,
    /^承受危险/,
    "修女第 1 颗 · 奇物",
    torch,
    "结算当前奇物",
    "强盗 装备 Critical Stone",
    trap,
    "抽房间牌并匹配战斗板块",
    "抽取怪物并记录部署",
    "直接开战",
    start,
    "怪物选招与选目标",
    "怪物移动到射程",
    "S8",
    "结算怪物技能",
  );
  const record = page.getByRole("region", { name: "战斗记录", exact: true });
  const impacts = page.locator(".battle-impacts");
  await expect(button("结算位移")).toBeVisible();
  await expect(impacts.locator("[data-tone=hit]")).toHaveCount(0);
  await press("结算位移");
  await expect(impacts).toContainText("命中 −3");
  await expect(impacts).toContainText("流血");
  await expect(impacts).toContainText("压力 +1");
  await expect(impacts).toHaveAttribute("data-kind", "live");
  await shot("monster");
  await press(start);
  await expect(impacts).toContainText("流血 -1");
  await press(enemy, attack);
  await expect(impacts).toContainText("命中 −7");
  await press(enemy, attack);
  await expect(impacts).toContainText("击败");
  await expect(record).toContainText("击败");
  await shot("death");
  await press("撤销上一步");
  await expect(record).toContainText("已撤销 Stunning Blow");
  await expect(page.locator(".rank-monster")).not.toContainText("生命 +4");
  await expect(impacts.locator("[data-impact]")).toHaveCount(0);
  await shot("undo-kill");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await press(enemy, attack);
  await expect(impacts).toContainText("击败");
  expect(await impacts.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await press(end, "展开战斗记录");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(record.locator("button").filter({ hasText: "Stunning Blow" })).toHaveCount(1);
  await expect(record).toContainText("S8 → S11");
  await expect(record).not.toContainText("预演");
  await record.locator("button").filter({ hasText: "Stunning Blow" }).click();
  await expect(
    page.locator('.tactical-overlay[data-history="live"] [data-record-ghost]'),
  ).toHaveCount(1);
  await expect(page.locator('.tactical-overlay[data-history="live"] .arrow-tip')).toHaveCount(1);
  await expect(impacts.locator("[data-impact]")).toHaveCount(0);
  await shot("history");
  await press("收起战斗记录", start);
  await page.getByRole("tab", { name: "移动", exact: true }).click();
  await press("前往 S8", "前往 S5", "确认移动", "不使用饰品，继续");
  await expect(page.locator('[data-stance-unit="hero-1"]')).toBeVisible();
  await expect(page.getByTestId("area-S5")).toHaveAccessibleName(/怪物在此结束回合，治疗 4/);
  await expect(page.locator('[data-unit-id="hero-1"] .moving-piece')).toHaveAttribute(
    "data-moving",
    "move",
  );
  await shot("move");
  await press(
    "选择目标 · 1 · Cultist Acolyte",
    attack,
    end,
    start,
    "怪物自动回合",
    start,
    "选择目标 · 1 · Cultist Acolyte",
    attack,
    "结算技能，不再使用饰品",
    "原地移动 · 最后行动",
    end,
    start,
    "Divine Grace I",
    "选择目标 · 十字军",
    "使用技能 · 1 个目标",
  );
  await expect(impacts).toContainText("暴击治疗 +5");
  await expect(record).toContainText("暴击治疗 +5");
  await shot("heal");
  await press("原地移动 · 最后行动", end);
  await expect(impacts.locator("[data-impact]")).toHaveCount(0);
  await expect(record).toContainText("修女回合已提交");
});

test("营火、补给兑换、村庄美德与铁匠强化保留本次结果，音效按需加载", async ({ page }, info) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1366, height: 768 });
  const audio: string[] = [];
  page.on("response", (response) => {
    if (response.ok() && response.url().endsWith(".wav")) audio.push(response.url());
  });
  const shot = async (label: string) => {
    await page
      .getByTestId("table-moment")
      .evaluateAll((els) =>
        Promise.all(
          els.flatMap((el) =>
            el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined)),
          ),
        ),
      );
    return page.screenshot({ path: info.outputPath(label + ".jpg") });
  };
  const press = async (...names: (string | RegExp)[]) => {
    for (const name of names)
      await page
        .getByRole("button", { name, exact: typeof name === "string" })
        .click({ timeout: 25000 });
  };
  await page.goto("/?seed=687770518");
  const tray = page.getByTestId("dice-tray");
  await press("分配同屏玩家", "4 人", "确认分配", "前往出征准备", "抽取首趟任务");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  const detail = page.getByTestId("tabletop-detail-hero");
  await expect(detail.locator("img").first()).toBeVisible();
  const image = await detail.locator("img").first().boundingBox();
  expect(image!.y + image!.height).toBeLessThanOrEqual(
    (await detail.getByTestId("tabletop-detail-wounds").boundingBox())!.y,
  );
  await shot("prep");
  await press("关闭详情", "Dem Bones I", "进入地牢", "抽取迫近威胁", "掷开局补给骰");
  await expect(tray).toContainText("补给骰");
  await expect(page.locator(".tt-root")).not.toContainText("确认前往 F");
  await tray.click();
  await press("确认前往 F", "掷探索骰并开始结算");
  await expect(tray).toContainText("探索骰");
  await expect(page.getByTestId("dungeon-rolls")).toHaveCount(0);
  await page.keyboard.press("Space");
  await press(
    /一起结算本人的/,
    /^承受危险/,
    /^承受危险/,
    "强盗第 1 颗 · 饥饿",
    /^用 1 份食物/,
    "承受危险 基础压力 +2",
    "修女第 1 颗 · 饥饿",
    /^用 1 份食物/,
    /^接受陷阱攻击/,
  );
  expect(audio).toHaveLength(0);
  await expect(tray).toContainText("陷阱判定");
  await expect(page.locator(".journey-recap")).toHaveCount(0);
  await expect(page.getByTestId("table-moment")).toHaveCount(0);
  await expect(tray).toBeHidden();
  await press("战役概览");
  const dialog = page.getByRole("dialog", { name: "战役概览" });
  await dialog.getByLabel("操作音效").check();
  await dialog.getByLabel("环境声").check();
  await expect(dialog.getByRole("checkbox", { name: /战斗快捷键/ })).toBeInViewport({ ratio: 1 });
  await expect.poll(() => audio.some((u) => u.endsWith("/cellar.wav"))).toBe(true);
  await shot("audio");
  await page.keyboard.press("Escape");
  await press("柴火休息", "全员同意休息，共同分配", "恶女分配4点治疗", "强盗分配2点减压");
  await expect.poll(() => audio.some((u) => u.endsWith("/embers.wav"))).toBe(true);
  await shot("camp");
  await press(/余下 2 点无收益/, "确认恢复并弃柴火");
  const cue = page.getByTestId("table-moment");
  await expect(cue).toContainText("恶女 生命 +4");
  await expect(cue).toContainText("强盗 压力 -2");
  await shot("rested");
  await press("离开地牢", "全员同意离开", "核对本次任务收益", "兑换剩余补给并完成回村");
  await expect(page.locator(".exchange-paid")).toContainText("金币 10 → 16");
  await press("抽村庄事件");
  await expect(page.getByTestId("dice-tray")).toContainText("村庄事件");
  await expect(page.locator(".town-winners")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(page.getByTestId("dice-tray")).toBeHidden();
  await expect(page.locator(".town-winners")).toContainText("修女 7 点 · Courageous");
  await expect(page.getByTestId("tabletop-hero-row-hero-3")).toContainText("美德");
  await shot("village");
  await press("开始首日看守人");
  await expect(tray).toContainText("看守人判定");
  await expect(page.locator(".town-workbench")).not.toContainText("今日封锁");
  await page.keyboard.press("Space");
  await press("铁匠 I 可访问", /^铁匠 I：Smite/);
  await expect(cue).toContainText("Smite II");
  await expect(page.locator(".skill-boost")).toHaveText("II");
  await expect.poll(() => audio.some((u) => u.endsWith("/coin.wav"))).toBe(true);
  await shot("forge");
});
