import { chooseManualInitiative } from "../helpers/first-battle";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
async function reachDeployment(page: Page, info: TestInfo) {
  test.setTimeout(180000);
  page.setDefaultTimeout(9500);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/?seed=687770518");
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const click = async (...items: (string | RegExp)[]) => {
    for (const item of items) await button(item).click();
  };
  const shot = async (name: string) => page.screenshot({ path: info.outputPath(name + ".jpg") });
  const dock = page.getByTestId("tabletop-action-dock");
  const hero = page.getByTestId("tabletop-hero-row-hero-0");
  const initiative = "抽取先攻",
    resolve = "结算回合开始效果",
    attack = /^(攻击 \d+ 个目标|使用技能 · \d+ 个目标|对自己使用技能)$/,
    monster = "结算怪物技能";
  const tab = (name: string) => dock.getByRole("tab", { name, exact: true }).click();
  await expect(button("治疗 1 项")).toBeVisible({ timeout: 30000 });
  await shot("muster");
  await click("分配同屏玩家", "4 人", "确认分配", "前往出征准备");
  await expect(button("抽取首趟任务")).toBeEnabled({ timeout: 45000 });
  await click(
    "抽取首趟任务",
    "Fundraiser I",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "确认前往 F",
    "掷探索骰并开始结算",
    /一起结算本人的/,
  );
  const dice = page.getByTestId("dungeon-rolls");
  await expect(page.getByRole("region", { name: "探索骰与补给" })).toContainText("待处理 6/8");
  await click(/查看探索地图/);
  await expect(page.getByRole("dialog", { name: "查看探索地图" })).toBeVisible();
  await page.keyboard.press("Escape");
  const before = await dice.boundingBox();
  await shot("same-face");
  const pay = button(/^用 1 份食物/);
  const payTop = (await pay.boundingBox())!.y;
  await click(/^用 1 份食物/);
  expect((await pay.boundingBox())!.y).toBeCloseTo(payTop, 0);
  await expect(dice.getByRole("button")).toHaveCount(0);
  await expect(page.getByLabel("处理危险", { exact: true })).toContainText("恶女");
  await click(/^用 1 份食物/);
  await expect(dice.getByRole("button")).toHaveCount(2);
  expect((await dice.boundingBox())!.y).toBeCloseTo(before!.y, 0);
  await click("强盗第 1 颗 · 饥饿", /^用 1 份食物/);
  await shot("light");
  await expect(page.getByText(/全队失去光照闪避/)).toBeVisible();
  await click(/^降低光照/, "修女第 1 颗 · 饥饿", /^用 1 份食物/, /^接受陷阱攻击/);
  await expect(page.getByLabel("上一步探索结果")).toContainText("闪避");
  await click("抽房间牌并匹配战斗板块", "抽取怪物并记录部署");
  await expect(button("直接开战")).toBeInViewport({ ratio: 1 });
  await expect(
    page.locator(".room-brief").getByText("Brigand Bloodletter", { exact: true }),
  ).toBeInViewport({ ratio: 1 });
  const board = page.getByRole("region", { name: "战前部署图" });
  await expect(board).toContainText("O8起点");
  await expect(board).toContainText("O5 !敌 1、3");
  await expect(page.getByTestId("quest-map-frame")).toHaveCount(0);
  await shot("deploy");
  await click("查看探索地图");
  await expect(page.getByTestId("quest-map-frame")).toBeVisible();
  await click("返回部署图");
  return { click, button, shot, tab, initiative, resolve, attack, monster, dock, hero };
}

test("自动顺序公开本轮阵营，英雄预演可逐步撤销，结束回合只提交一次", async ({ page }, info) => {
  const { click, button, shot, resolve, dock } = await reachDeployment(page, info);
  await click("直接开战");
  const queue = page.getByLabel("本轮行动顺序", { exact: true });
  await expect(queue).toHaveText("英英英怪怪怪英");
  await expect(queue.locator('[aria-current="step"]')).toHaveCount(1);
  await expect(button("抽取先攻")).toHaveCount(0);
  const save = async () => {
    const state = page.getByRole("region", { name: "任务存档" }).getByRole("status");
    await click("保存进度");
    await expect(state).toContainText("已保存到本机", { timeout: 20000 });
    return page.evaluate(() => JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1")!));
  };
  const base = await save();
  const table = page.locator(".tactical-overlay");
  const record = page.getByRole("region", { name: "战斗记录", exact: true });
  await expect(record).toBeVisible();
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [1024, 768],
    [1366, 768],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(table).toBeVisible();
    const rect = await table.boundingBox();
    const party = await page.getByTestId("tabletop-party").boundingBox();
    const last = await page.locator(".battle-stance-track li").last().boundingBox();
    expect(last!.x + last!.width).toBeLessThanOrEqual(party!.x + party!.width + 1);
    await shot("compact-" + width);
    await click("展开战斗记录");
    expect(await table.boundingBox()).toEqual(rect);
    await click("收起战斗记录");
  }
  const attack = async () => {
    const first = button("1 · Bone Defender · 区域 O5"),
      second = button("3 · Brigand Bloodletter · 区域 O5");
    const arrow = page.locator('[data-action-arrow="attack"][data-source="hero-0"]');
    await first.click();
    await expect(arrow.locator(".arrow-tip")).toHaveCount(1);
    await second.hover();
    await expect(arrow.locator('[data-preview="true"]')).toHaveCount(1);
    await expect(arrow.locator('[data-preview="false"][data-target]')).toHaveCount(1);
    await second.click();
    await expect(arrow.locator("[data-trunk]")).toHaveCount(1);
    await expect(arrow.locator('[data-target][data-preview="false"]')).toHaveCount(2);
    await expect(arrow).toHaveAttribute("data-settled", "true");
    for (const unit of [first, second]) {
      const id = await unit.getAttribute("data-unit-id");
      const head = arrow.locator('[data-target="' + id + '"] .arrow-tip');
      const tip = await head.evaluate((el) =>
        new DOMPoint().matrixTransform((el as SVGGraphicsElement).getScreenCTM()!).toJSON(),
      );
      const box = (await unit.boundingBox())!;
      const gap =
        Math.hypot(tip.x - box.x - box.width / 2, tip.y - box.y - box.height / 2) - box.width / 2;
      expect(gap).toBeGreaterThan(2);
      expect(gap).toBeLessThan(9);
    }
    await second.click();
    await expect(arrow.locator(".arrow-tip")).toHaveCount(1);
    await second.click();
    const life = page.locator(".rank-monster .unit-life").first();
    await expect(life).toContainText("10/10");
    await click("攻击 2 个目标");
    const dice = page.getByTestId("battle-dice");
    await expect(page.getByTestId("dice-tray")).toBeHidden();
    await expect(dice).toHaveCSS("pointer-events", "none");
    // 同一命令在撤销前后都只产生一枚真实的共享 d10。
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLElement>(".tactical-overlay .battle-dice")?.dataset.faces ===
        "4",
    );
    expect(await life.innerText()).toContain("10/10");
    await expect(record).not.toContainText("Zealous Accusation");
    await page.keyboard.press("Space");
    await expect(dice).toBeHidden();
    await expect(life).toContainText("7/10");
    await expect(table.locator("[data-impact]")).toHaveCount(2);
    await shot("hit");
    await expect(record).toContainText("预演");
    await click("展开战斗记录");
    const line = record.locator("[data-preview=true]").filter({ hasText: "Zealous Accusation" });
    await expect(line).toContainText("d10 4");
    await expect(line).toContainText("防护抵消 2");
    await line.click();
    await expect(table.locator("[data-record-focus]")).toHaveCount(3);
    await expect(table).toHaveAttribute("data-history", "preview");
    await expect(table.locator('[data-record-focus="attack"]')).toHaveCount(2);
    await expect(arrow.locator(".arrow-tip")).toHaveCount(2);
    await shot("record");
    await click("收起战斗记录");
    await expect(arrow).toHaveCount(0);
  };
  const move = () => click("预览移动至 O5", "移至 O5 · 最后行动");
  await click(resolve);
  await dock.getByRole("tab", { name: "换姿态" }).click();
  const order = () =>
    page
      .locator("[data-party-id]")
      .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-party-id")));
  const original = await order();
  await click(/^向后换姿态/);
  const moving = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .flatMap((a) => {
          const el = (a.effect as KeyframeEffect).target;
          return a.id === "table-motion" && el instanceof HTMLElement
            ? [el.dataset.partyId ?? el.dataset.stanceUnit]
            : [];
        })
        .sort(),
    );
  expect(await moving()).toEqual(["hero-0", "hero-0", "hero-1", "hero-1"]);
  expect(await order()).toEqual([original[1], original[0], ...original.slice(2)]);
  await click("撤销上一步");
  expect(await order()).toEqual(original);
  expect(await moving()).toEqual([]);
  await dock.getByRole("tab", { name: "移动" }).click();
  await click("前往 O5", "撤销路径");
  await expect(dock).toContainText("已选 0/1 步");
  await expect(dock).toContainText("剩余 2 行动");
  await expect(record).not.toContainText("已撤销 回合开始");
  await click("前往 O5", "确认移动");
  await expect(dock.getByRole("tab", { name: "移动" })).toHaveAttribute("aria-selected", "true");
  await expect(dock).toContainText("已选 0/1 步");
  await click("撤销上一步");
  await dock.getByRole("tab", { name: "技能" }).click();
  await click("1 · Bone Defender · 区域 O5");
  await expect(dock).toContainText("同区多选");
  await expect(button("3 · Brigand Bloodletter · 区域 O5")).toHaveAttribute(
    "data-area-choice",
    "add",
  );
  await click("3 · Brigand Bloodletter · 区域 O5", "取消选中");
  await expect(dock).toContainText("选择目标 1/2");
  await click("取消选中");
  await expect(dock).toContainText("剩余 2 行动");
  await attack();
  await expect(page.getByLabel("上一步结算")).toContainText("共造成 8 点伤害");
  await click("日志");
  await expect(page.getByLabel("待提交的战斗预演")).toContainText("Zealous Accusation");
  await page.keyboard.press("Escape");
  await move();
  const confirm = button("结束回合");
  await expect(confirm).toBeVisible();
  await expect(dock).toContainText("Zealous Accusation");
  await expect(dock).toContainText("移至 O5");
  await shot("turn-review");
  const pending = await save();
  expect(pending.commands).toEqual(base.commands);
  expect(pending.stateDigest).toEqual(base.stateDigest);
  await click("撤销上一步");
  await expect(dock).toContainText("剩余 1 行动");
  await expect(page.getByTestId("area-occupant-hero-0")).toHaveAccessibleName(/区域 O8$/);
  await click("撤销上一步");
  await expect(dock).toContainText("剩余 2 行动");
  await expect(page.locator(".rank-monster .unit-life").first()).toContainText("10/10");
  await expect(record).toContainText("已撤销 Zealous Accusation");
  await expect(table.locator("[data-impact]")).toHaveCount(0);
  await expect(page.locator(".rank-monster .unit-change")).toHaveCount(0);
  await shot("undo");
  await click("撤销上一步");
  await expect(button(resolve)).toBeVisible();
  await click(resolve);
  await attack();
  await move();
  await confirm.click();
  await expect(record).toContainText("已提交");
  await expect(record.locator("[data-preview=true]")).toHaveCount(0);
  await expect(table.locator("[data-impact]")).toHaveCount(0);
  await click("展开战斗记录");
  await expect(
    record.locator("[data-preview=false]").filter({ hasText: "Zealous Accusation" }),
  ).toHaveCount(1);
  await shot("committed");
  await click("收起战斗记录");
  await expect(dock).toContainText("回合开始 · 恶女");
  await expect(button("撤销上一步")).toHaveCount(0);
  await expect(queue).toHaveText("英英英怪怪怪英");
  await expect(queue.locator('[aria-current="step"]')).toHaveCount(1);
  await expect(queue.locator("span").nth(1)).toHaveAttribute("aria-current", "step");
  const committed = await save();
  expect(
    committed.commands.slice(base.commands.length).map((c: { type: string }) => c.type),
  ).toEqual(["resolveChoice", "playHeroSkillTargets", "moveHero", "drawInitiative"]);
  await page.reload();
  await click(/^继续上次.*战斗/);
  await expect(record).toBeVisible({ timeout: 30000 });
  await expect(dock).toContainText("回合开始 · 恶女");
  await expect(table.locator("[data-impact]")).toHaveCount(0);
  await expect(page.getByTestId("battle-dice")).toBeHidden();
  await click("展开战斗记录");
  await expect(record.locator("[data-preview=true]")).toHaveCount(0);
  await expect(record.locator("button").filter({ hasText: "Zealous Accusation" })).toHaveCount(1);
});

async function playToTown(page: Page, info: TestInfo) {
  const { click, button, shot, tab, initiative, resolve, attack, monster, dock, hero } =
    await reachDeployment(page, info);
  await chooseManualInitiative(page);
  await click(
    "直接开战",
    initiative,
    resolve,
    "1 · Bone Defender · 区域 O5",
    "3 · Brigand Bloodletter · 区域 O5",
  );
  await expect(page.locator(".unit-estimate")).toHaveCount(2);
  await expect(page.locator(".unit-estimate").first()).toContainText("命中 90%");
  const cast = button("攻击 2 个目标");
  await expect(cast).toBeEnabled();
  const defender = button("选择目标 · 1 · Bone Defender");
  await expect(defender).toHaveAttribute("aria-pressed", "true");
  await defender.click();
  await expect(dock.getByText("选择目标 1/2")).toBeVisible();
  const token = button("1 · Bone Defender · 区域 O5");
  await expect(token).toHaveAttribute("aria-pressed", "false");
  const firstFoe = page.locator(".rank-monster .unit-pick").first();
  await expect(firstFoe).toHaveAttribute("aria-pressed", "false");
  await firstFoe.click();
  await expect(token).toHaveAttribute("aria-pressed", "true");
  await expect(defender).toHaveAttribute("aria-pressed", "true");
  await expect(dock.getByText("选择目标 2/2")).toBeVisible();
  await page.getByTestId("area-O7").click();
  await expect(cast).toBeEnabled();
  await expect(page.locator(".unit-estimate")).toHaveCount(2);
  await shot("forecast");
  const boardBefore = await page.locator(".tactical-overlay").boundingBox();
  await dock.getByLabel("空放技能至空区域").selectOption("O7");
  await expect(button("向 O7 空放 · 消耗 1 行动")).toBeEnabled();
  await shot("empty-cast");
  await page.keyboard.press("Escape");
  await click("1 · Bone Defender · 区域 O5", "3 · Brigand Bloodletter · 区域 O5");
  await cast.click();
  await expect(page.getByLabel("上一步结算")).toContainText("共造成 8 点伤害");
  await shot("outcome");
  expect(await page.locator(".tactical-overlay").boundingBox()).toEqual(boardBefore);
  await click(
    "预览移动至 O5",
    "移至 O5 并结束回合",
    initiative,
    resolve,
    "Iron Swan I",
    /^预览换姿态/,
  );
  await expect(button("向前换姿态")).toContainText("换后无可选角色");
  await shot("stance");
  await click("向前换姿态");
  await tab("移动");
  await click("前往 O9", "前往 O6", /^(确认移动|移至 \w+ 并结束回合)$/, initiative);
  await page.getByRole("checkbox", { name: "快速战斗", exact: true }).check();
  await click(
    resolve,
    /^3 · Brigand Bloodletter 可选/,
    attack,
    "原地移动 · 结束回合",
    initiative,
    resolve,
  );
  const original = page.locator(".monster-skill-reference");
  await original.locator(":scope > summary").click();
  await expect(original).toContainText("卡面伤害");
  await expect(original.locator("small").first()).toBeVisible();
  await original.locator(":scope > summary").click();
  await click(
    monster,
    initiative,
    resolve,
    "O1",
    monster,
    initiative,
    resolve,
    monster,
    initiative,
    resolve,
    "Divine Grace I",
  );
  await hero.click();
  await expect(hero).toContainText("已选 → 7");
  await expect(page.getByRole("region", { name: "英雄站位" })).toBeVisible();
  await expect(page.getByRole("region", { name: "怪物站位" })).toBeHidden();
  await expect(button(attack)).toBeEnabled();
  await click(
    attack,
    /^3 · Brigand Bloodletter 可选/,
    attack,
    initiative,
    resolve,
    monster,
    initiative,
    resolve,
    /^3 · Brigand Bloodletter 可选/,
    attack,
    "预览移动至 O3",
    /^(确认移动|移至 \w+ 并结束回合)$/,
  );
  await click(/^使用补给 ·/);
  await expect(dock.getByLabel("补给接收英雄")).toHaveCount(0);
  await expect(dock.getByRole("button", { name: "使用补给（不耗行动）" })).toContainText("全队");
  await click("使用补给（不耗行动）", "食物 × 1");
  await dock.getByLabel("补给接收英雄").selectOption("hero-0");
  await click("使用补给（不耗行动）", initiative, resolve);
  const plan = page.getByRole("region", { name: "怪物意图" });
  await expect(plan).toContainText(/Rain of Whips.*强盗、修女/);
  await expect(plan).toContainText("流血");
  await expect(plan).toBeInViewport({ ratio: 1 });
  await expect(dock.getByLabel("补给效果")).toHaveCount(0);
  const settle = await button(monster).boundingBox();
  await click(/^使用补给 ·/);
  await expect(dock.getByLabel("补给效果")).toBeEnabled();
  await expect(dock.getByLabel("补给效果")).toBeInViewport({ ratio: 1 });
  await expect(button(monster)).toBeInViewport({ ratio: 1 });
  expect(await button(monster).boundingBox()).toEqual(settle);
  await click(/^收起补给 ·/);
  await shot("rain");
  await click("为修女选择补给");
  await expect(dock.getByLabel("补给接收英雄")).toHaveValue("hero-3");
  expect(await button(monster).boundingBox()).toEqual(settle);
  await click(/^收起补给 ·/);
  await click(monster, initiative, resolve);
  await expect(plan).toContainText("可能进入死门");
  await click(monster, initiative);
  await expect(dock).toContainText("再受伤须掷死门骰");
  await expect(button(resolve)).toBeInViewport({ ratio: 1 });
  await expect(dock.getByRole("tab", { name: "技能" })).toHaveCount(0);
  await click(/^使用补给 ·/);
  await expect(dock.getByLabel("补给效果")).toBeInViewport({ ratio: 1 });
  await expect(button(resolve)).toBeInViewport({ ratio: 1 });
  await expect(dock.getByRole("button", { name: "使用补给（不耗行动）" })).toBeInViewport({
    ratio: 1,
  });
  await click(/^收起补给 ·/);
  await shot("death");
  await click("保存进度", resolve);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1") ?? "null")?.commands.length,
      ),
    )
    .toBe(77);
  await click(/^3 · Brigand Bloodletter 可选/, attack);
  await expect(button("Stunning Blow I")).toHaveAttribute("aria-pressed", "true");
  await click(
    /^1 · Bone Defender 可选/,
    attack,
    initiative,
    resolve,
    /^1 · Bone Defender 可选/,
    attack,
    "预览移动至 O5",
    /^(确认移动|移至 \w+ 并结束回合)$/,
    initiative,
    resolve,
    "Divine Grace I",
  );
  await hero.click();
  await click(attack);
  await tab("移动");
  await click("前往 O5", /^(确认移动|移至 \w+ 并结束回合)$/, initiative, resolve);
  await tab("战利品");
  await click(
    "拾取同区宝箱",
    "掷 d10，获得双倍金币",
    /^2 · Bone Arbalist 可选/,
    attack,
    initiative,
    resolve,
  );
  await tab("移动");
  await click("前往 O1", "确认移动");
  await tab("技能");
  await click(/^2 · Bone Arbalist 可选/);
  await expect(dock).toContainText("未取宝箱");
  await click(attack);
  await expect(page.getByLabel("本场收支")).toContainText("脱离死门");
  await expect(page.getByRole("region", { name: "本场收支" })).toContainText("脱离死门");
  await click("回看战场", "查看战果");
  await shot("win");
  const rows = page.getByRole("region", { name: "本场收支" }).getByRole("row");
  await expect(rows.nth(1)).toContainText("恶女");
  await expect(rows.nth(2)).toContainText(/十字军.*3\/17/);
  await click("战役概览 · 战后小结");
  await expect(page.locator(".recap-values")).toContainText("金币净变化 +14");
  await click("关闭", "返回地牢地图", "侦察", "全员同意");
  await expect(hero).toContainText("压力 3/10");
  await click("柴火休息", "全员同意休息，共同分配");
  const camp = page.getByLabel("营火分配");
  page.once("dialog", (dialog) => dialog.dismiss());
  await click("恶女分配1点治疗");
  await expect(camp).toContainText("0/8");
  await click("十字军分配1点治疗", "十字军撤回1点治疗");
  await expect(camp).toContainText("0/8");
  await click("十字军分配8点治疗");
  await expect(button("确认恢复并弃柴火")).toBeInViewport({ ratio: 1 });
  await shot("camp");
  await click("确认恢复并弃柴火");
  await expect(hero).toContainText("11/17");
  await click("离开地牢");
  await page.getByRole("radio", { name: /自动核对收益/ }).check();
  await expect(button("取消离开")).toBeVisible();
  await click("全员同意离开");
  const exchange = button("兑换剩余补给并完成回村");
  await expect(page.getByLabel("当前队伍与经验")).toContainText("待发经验");
  await expect(page.locator(".exchange-preview")).toContainText("44 → 46");
  await expect(exchange).toBeInViewport({ ratio: 1 });
  const beforeUse = await exchange.boundingBox();
  await page.getByText("先使用补给", { exact: true }).click();
  expect((await exchange.boundingBox())!.y).toBeCloseTo(beforeUse!.y, 0);
  await exchange.click();
  await expect(button("抽村庄事件")).toBeInViewport({ ratio: 1 });
  await click("抽村庄事件", "开始首日看守人");
  const detail = page.getByText("今日剩余 4 人行动 · 队列与照料", { exact: true });
  await expect(detail).toBeVisible();
  await expect(hero).toContainText("下一位");
  const smithBefore = await button("铁匠 I 可访问").boundingBox();
  await detail.click();
  await expect(page.getByLabel("需要照料的英雄")).toBeVisible();
  expect(await button("铁匠 I 可访问").boundingBox()).toEqual(smithBefore);
  await detail.click();
  await expect(button("跳过今日剩余 4 人")).toBeHidden();
  await expect(button("铁匠 I 可访问")).toBeInViewport({ ratio: 1 });
  await shot("town");
  return { click, button, shot, tab, initiative, resolve, attack, monster };
}
test("标准模式首战、营火、快捷保存和回村连贯操作", async ({ page }, info) => {
  const { click, button } = await playToTown(page, info);
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(button("关闭详情")).toBeInViewport();
    if (width === 1280) await click("铁匠 I 可访问");
    const forge = page.getByRole("region", { name: "铁匠服务" });
    await forge.locator(".forge-options button").first().click({ trial: true });
    await forge.locator(".campaign-primary").click({ trial: true });
    if (width === 1280) await page.screenshot({ path: info.outputPath("town-detail.jpg") });
  }
  await click("返回英雄行动", "关闭详情");
  await page.setViewportSize({ width: 1366, height: 768 });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("今日剩余 4 人行动 · 队列与照料", { exact: true }).click();
  await click("跳过今日剩余 4 人");
  await expect(button("开始第 2 天看守人")).toBeVisible();
  for (const n of [2, 3, 4]) {
    await click("开始第 " + n + " 天看守人");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByText("今日剩余 4 人行动 · 队列与照料", { exact: true }).click();
    await click("跳过今日剩余 4 人");
  }
  await click("抽取下一任务", "Scout Ahead I");
  await expect(page.locator(".quest-kept")).toContainText("保留 Scout Ahead I");
  await expect(page.getByRole("region", { name: "任务存档" })).toContainText(
    /恢复草稿 · 第 \d+ 步$/,
  );
  await page.reload();
  await expect(button(/^继续上次/)).toContainText("待选下一任务");
  await click(/^继续上次/);
  await expect(page.getByTestId("quest-pair")).toBeVisible({ timeout: 45000 });
  await expect(button("确认出征")).toBeDisabled();
  await expect(button("Scout Ahead I")).toHaveAttribute("aria-pressed", "false");
  await click("Scout Ahead I", "确认出征", "掷开局补给骰");
  await expect(page.getByTestId("expedition-prep-center")).toContainText("含当前还剩");
});

test("游商两条去向、探索流血和第二战饰品试算", async ({ page }, info) => {
  const { click, button, shot, tab, initiative, resolve, attack, monster } = await playToTown(
    page,
    info,
  );
  test.setTimeout(280000);
  const guns = /^Clean Guns/,
    chant = /^Chant/,
    smith = /^铁匠 I：Wicked Hack/;
  await click(
    "铁匠 I 可访问",
    smith,
    "疗养院 I 可访问",
    "疗养院 I：治疗 5（1 金）",
    guns,
    chant,
    "开始第 2 天看守人",
    "铁匠 I 可访问",
  );
  await expect(button(smith)).toContainText("等级不变");
  page.once("dialog", (d) => d.dismiss());
  await click(smith);
  await expect(button("跳过恶女今天的行动")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await click(smith, "游商马车 I 可访问", /^访问游商/, /^购买 Critical Stone/);
  await shot("store");
  const drop = /^弃掉新饰品/;
  page.once("dialog", (d) => d.dismiss());
  await click(drop);
  await click("存档管理");
  await click("存档位", "写入 1");
  await expect(button("读取 1")).toBeEnabled();
  await expect(page.locator(".slot-context").filter({ hasText: "已付款" }).first()).toContainText(
    "待分配 Critical Stone",
  );
  await click("关闭");
  page.once("dialog", (d) => d.accept());
  await click(drop, "日志");
  await expect(page.getByRole("region", { name: "日志抽屉" })).toContainText("未退款");
  await click(
    "关闭",
    "存档管理",
    "存档位",
    "读取 1",
    "确认读取 1",
    "强盗 装备 Critical Stone",
    "日志",
  );
  await expect(page.getByRole("region", { name: "日志抽屉" })).toContainText(
    "强盗 装备 Critical Stone",
  );
  await click("关闭", guns, chant);
  for (const day of [3, 4])
    await click(
      "开始第 " + day + " 天看守人",
      "跳过恶女今天的行动",
      "跳过十字军今天的行动",
      guns,
      chant,
    );
  const rogue = page.getByTestId("tabletop-hero-row-hero-2");
  await rogue.click();
  await expect(page.getByTestId("tabletop-detail")).toContainText("增益 8 堆");
  await shot("stacks");
  await click("关闭详情");
  await click(
    "抽取下一任务",
    "Wipe ‘Em Out I",
    "确认出征",
    "掷开局补给骰",
    "工具（铲子）",
    "食物",
    "确认前往 F",
    "掷探索骰并开始结算",
  );
  const take = /^承受危险/,
    trap = /^接受陷阱攻击/;
  await click(
    "恶女第 1 颗 · 黑暗",
    take,
    take,
    "十字军第 1 颗 · 陷阱",
    trap,
    /^用 1 份食物/,
    "强盗第 1 颗 · 空白",
    /^用 1 份工具/,
    "修女第 1 颗 · 奇物",
    /^用 1 份火把/,
    "结算当前奇物",
  );
  await expect(page.locator(".market-choice")).toContainText("闪避");
  await page.setViewportSize({ width: 1093, height: 614 });
  await expect(page.locator(".gear-owner")).toHaveCount(4);
  const old = page.locator(".gear-held button").first();
  await old.click();
  await expect(page.getByRole("region", { name: "处置旧饰品" })).toContainText(
    "强盗 · Critical Stone",
  );
  await old.click();
  await expect(button(/装备 Speed Stone$/)).toHaveCount(3);
  for (const equip of await button(/装备 Speed Stone$/).all())
    await expect(equip).toBeInViewport({ ratio: 1 });
  await expect(button(/^弃掉新饰品/)).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1366, height: 768 });
  await click("十字军 装备 Speed Stone", take, "选择下一段探索");
  await page.keyboard.press("Escape");
  await expect(button("侦察")).toBeEnabled();
  await click(
    "选择下一段探索",
    "预览路线至 G",
    "确认前往 G",
    "掷探索骰并开始结算",
    take,
    take,
    "十字军第 1 颗 · 黑暗",
    take,
    take,
    "强盗第 1 颗 · 奇物",
    /^直接抽奇物/,
    "结算当前奇物",
    "修女 装备 Archer’s Ring",
  );
  await expect(rogue.locator('[data-ticks="1×3"]')).toHaveCount(1);
  await shot("bleed");
  await click("存档管理");
  await click("存档位", "写入 2");
  await expect(
    page.locator(".slot-context").filter({ hasText: "强盗流血1×3" }).first(),
  ).toContainText("Critical Stone");
  await click("关闭");
  await expect(page.getByLabel("上一步探索结果")).toContainText("Hard Skinned");
  await page.locator(".exploration-tool summary").filter({ hasText: "使用补给" }).click();
  await click("绷带：为强盗移除所有流血");
  await expect(rogue.locator('[data-ticks="1×3"]')).toHaveCount(0);
  await click(trap, /^一起结算本人的/, "查看房间 G", "结算陷阱房");
  await shot("room");
  for (const h of ["恶女", "十字军", "强盗", "修女"])
    await click(h + (h === "恶女" ? " 1 伤口 + 0 压力" : " 0 伤口 + 1 压力"));
  await click(
    "侦察",
    "全员同意",
    "选择下一段探索",
    "预览路线至 D",
    "确认前往 D",
    "掷探索骰并开始结算",
    "恶女第 1 颗 · 空白",
    take,
    "强盗第 1 颗 · 空白",
    take,
    "抽房间牌并匹配战斗板块",
    "抽取怪物并记录部署",
    "直接开战",
  );
  await expect(rogue.locator('[data-ticks="1×3"]')).toHaveCount(0);
  await page.getByRole("checkbox", { name: "快速战斗" }).check();
  await click(initiative, resolve, monster);
  await shot("defence");
  const plan = page.getByRole("region", { name: "怪物意图" });
  await expect(plan).toBeVisible();
  await expect(button("不使用饰品，继续")).toHaveCSS("background-image", "none");
  await click("完整名单");
  await expect(plan).toBeHidden();
  await expect(page.locator(".rank-monster .unit-pick").nth(3)).toBeInViewport({ ratio: 1 });
  await click("查看意图");
  await expect(plan).toBeVisible();
  await click("完整名单");
  await click("不使用饰品，继续", initiative, resolve);
  await expect(button("查看意图")).toHaveCount(0);
  await expect(page.getByText(/仅有空区可选/)).toBeVisible();
  await tab("移动");
  const cut = /^2 · Brigand Cutthroat 可选/,
    snake = /^3 · Pliskin 可选/;
  await click("前往 O5", "确认移动");
  await tab("技能");
  await click(
    cut,
    attack,
    initiative,
    resolve,
    monster,
    initiative,
    resolve,
    cut,
    snake,
    attack,
    "原地移动 · 结束回合",
    "不使用饰品，继续",
    initiative,
    resolve,
    snake,
    "试算明细",
  );
  const detail = page.getByRole("dialog", { name: "试算明细" });
  await expect(detail).toContainText("含暴击 90%");
  await expect(detail).toContainText("自身增益 +8");
  await shot("breakdown");
  await click("关闭", attack);
  await expect(page.getByRole("region", { name: "饰品结算预览" })).toContainText(
    "本次命中和数值不变",
  );
  await shot("choice");
  await click("存档管理");
  await click("存档位", "写入 3");
  await expect(page.locator(".slot-context").filter({ hasText: "骰面 2" }).first()).toContainText(
    "待选攻击饰品",
  );
  await click("关闭");
  await click("结算技能，不再使用饰品");
  await expect(page.getByLabel("上一步结算")).toContainText("暴击 · 伤害 9");
});
