import { chooseManualInitiative } from "../helpers/first-battle";
import { loadQuestAndWait, saveQuestAndWait, waitForQuestFile } from "../helpers/local-quest-save";
import { expect, test, type Locator } from "@playwright/test";

test("核心战役可用两名荒野英雄，驯犬大师 I 的旧奇物停点读回后只结算一次", async ({ page }) => {
  page.setDefaultTimeout(20000);
  await page.goto("/?seed=15");
  const click = async (...names: string[]) => {
    for (const name of names) await page.getByRole("button", { name, exact: true }).click();
  };
  for (const [from, to] of [
    ["十字军", "破盾者"],
    ["修女", "驯犬大师"],
  ] as const) {
    await click("查看或更换" + from);
    await page.getByRole("dialog").getByText(to, { exact: true }).click();
    await click("选用" + to);
  }
  await click(
    "Radiant",
    "前往出征准备",
    "抽取首趟任务",
    "Scout Ahead I",
    "进入地牢",
    "抽取迫近威胁",
  );
  await click("掷开局补给骰", "火把", "药水", "药水", "工具（铲子）", "食物");
  await click("查看唯一路线风险", "预览路线至 G", "确认前往 G", "掷探索骰并开始结算");
  await click("降低光照 光照 5 → 4", "降低光照 光照 4 → 3", "用 1 份食物 抵消危险 · 余 1 份");
  await page.locator('[data-hazard-action="draw"]').click();
  await expect(page.getByTestId("tabletop-flow-step")).toContainText("结算驯犬大师的奇物");
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1")!));
  await saveQuestAndWait(page);
  const old = await read();
  expect(old.snapshot.dungeon.curio.active).toMatchObject({
    cardId: "curio:p019",
    protected: false,
  });
  const drawn = old.commands.length;
  // 旧版预检未通过时仅追加日志，v2 规则快照与抽牌后相同。
  const retry = {
    type: "resolveDungeonCurio",
    inventoryOverflow: true,
    allTrinkets: true,
    chainCrowding: true,
  };
  old.commands.push(retry, retry);
  await page.reload();
  await page.getByLabel("导入存档文件", { exact: true }).setInputFiles({
    name: "curio-retry.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await waitForQuestFile(page, drawn);
  await click("结算当前奇物");
  await expect(page.getByTestId("tabletop-flow-step")).toContainText("投掷奇物房守卫骰");
  await saveQuestAndWait(page);
  const after = await read();
  expect(after.commands).toHaveLength(drawn + 1);
  expect(after.snapshot.dungeon.curio).toMatchObject({ active: null, discard: ["curio:p019"] });
  expect(after.snapshot.dungeon.gold).toBe(old.snapshot.dungeon.gold + 10);
  expect(after.snapshot.dungeon.heroes[3].statusStacks).toContainEqual({
    kind: "bleed",
    amount: 1,
    remaining: 3,
  });
  await page.reload();
  await loadQuestAndWait(page);
  await expect(page.getByTestId("tabletop-flow-step")).toContainText("投掷奇物房守卫骰");
});

test("四人探索到首次攻击，目标、卡面、键盘焦点与读档记录一致", async ({ page }, info) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(15000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?seed=15");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const click = async (...names: string[]) => {
    for (const name of names) await button(name).click();
  };
  const viewport = (control: Locator) => expect(control).toBeInViewport({ ratio: 1 });
  const screens = [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ] as const;
  const reachable = async (...controls: Locator[]) => {
    for (const [width, height] of screens) {
      await page.setViewportSize({ width, height });
      for (const control of controls) {
        await viewport(control);
        expect(
          await control.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          }),
          `${width}×${height} ${control}`,
        ).toBe(true);
      }
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  };
  const step = page.getByTestId("tabletop-flow-step");
  const panel = page.locator(".tt-formal-exploration__actions");
  const save = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const log = page.getByRole("region", { name: "日志抽屉" });
  await click("分配同屏玩家", "4 人", "确认分配", "Radiant");
  await viewport(button("前往出征准备"));
  await click("前往出征准备");
  const settings = page.getByRole("region", { name: "本次战役设置" });
  await expect(settings).toContainText("起始 20 金", { timeout: 30000 });
  await expect(settings).toContainText("当前姿态可用");
  const vestal = page
    .getByTestId("tabletop-party")
    .locator(".tt-hero-row")
    .filter({ hasText: "修女" });
  await expect(vestal).toContainText("支援");
  await expect(settings).not.toContainText("修女");
  await click("抽取首趟任务");
  await expect(page.getByTestId("quest-pair").locator(".quest-brief dl")).toHaveCount(2);
  await expect(page.getByTestId("quest-pair")).toContainText("上限");
  await click("Scout Ahead I");
  await page.getByText("查看出征设置与技能", { exact: true }).click();
  await page.getByText("高级选项 · 战役种子", { exact: true }).click();
  await reachable(button("返回建队"), button("进入地牢"));
  await page.screenshot({ path: info.outputPath("expedition-settings.jpg") });
  await click(
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "火把",
    "药水",
    "药水",
    "工具（铲子）",
    "食物",
  );
  const heroRow = page.getByTestId("tabletop-hero-row-hero-0");
  await heroRow.click();
  const sheet = page.getByTestId("tabletop-detail-hero");
  await expect(sheet.getByText("当前闪避 1（基础 0 · 光照 +1）")).toBeVisible();
  const growth = sheet.getByRole("table", { name: "属性卡升级对比" });
  await expect(growth.getByRole("columnheader", { name: "印刷基础值" })).toBeVisible();
  await expect(growth.getByRole("row", { name: "闪避 0 1" })).toBeVisible();
  await reachable(button("确认前往 G"), button("离开地牢"), button("关闭详情"));
  await page.screenshot({ path: info.outputPath("map-detail.jpg") });
  await page.keyboard.press("Escape");
  await expect(heroRow).toBeFocused();
  await click("查看唯一路线风险", "预览路线至 G");
  await heroRow.click();
  await reachable(button("确认前往 G"), button("关闭详情"));
  await click("关闭详情");
  await click(
    "确认前往 G",
    "掷探索骰并开始结算",
    "降低光照 光照 5 → 4",
    "降低光照 光照 4 → 3",
    "用 1 份食物 抵消危险 · 余 1 份",
  );
  await expect(step).toContainText("玩家 4 · 修女");
  await page.locator(".exploration-tool summary").filter({ hasText: "使用补给" }).click();
  await expect(button("食物：为修女治疗 1")).toBeVisible();
  await page.getByRole("combobox", { name: "探索补给接收英雄" }).selectOption({ label: "恶女" });
  await expect(button("食物：为恶女治疗 1")).toBeVisible();
  await expect(button("药水：为恶女减压 1")).toBeVisible();
  let reason = "";
  page.once("dialog", async (dialog) => {
    reason = dialog.message();
    await dialog.dismiss();
  });
  await click("食物：为恶女治疗 1");
  expect(reason).toContain("恶女");
  await expect(button("食物：为恶女治疗 1")).toBeEnabled();
  await click("用 1 份火把 保护后抽牌 · 余 0 份");
  await expect(step).toContainText("结算修女的奇物");
  await expect(page.getByRole("heading", { name: "奇物 · Display Cabinet" })).toBeFocused();
  await viewport(button("结算当前奇物"));
  expect(await panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await click("放大查看奇物卡 Display Cabinet");
  await expect(page.getByRole("dialog", { name: /奇物.*Display Cabinet/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("放大查看奇物卡 Display Cabinet")).toBeFocused();
  await click("结算当前奇物");
  await expect(step).toContainText("投掷奇物房守卫骰");
  const outcome = page.getByLabel("上一步探索结果");
  await expect(outcome).toContainText(/修女 · Display Cabinet.*金币 20 → 30/);
  await expect(outcome).toContainText("火把抵消 3 项");
  await expect(button("投掷奇物房守卫骰")).toHaveClass(/map-primary/);
  await click("投掷奇物房守卫骰");
  await expect(outcome).toContainText("守卫骰 3 · 遭遇守卫");
  await click("日志");
  await log.getByRole("searchbox").fill("饥饿");
  await expect(log).toContainText("强盗 · 消耗 1 份食物抵消饥饿");
  await log.getByRole("searchbox").fill("Hunger");
  await expect(log).toContainText("强盗 · 消耗 1 份食物抵消饥饿");
  await log.getByRole("searchbox").fill("火把");
  await expect(log).toContainText("修女 · 消耗 1 份火把防护");
  await page.keyboard.press("Escape");
  await click("抽房间牌并匹配战斗板块");
  const effect = page.locator(".room-danger").filter({ hasText: "Healing Waters" });
  await expect(effect).toContainText(/G 区.*英雄结束回合治疗 3/);
  await viewport(effect);
  await expect(page.getByTestId("dungeon-monsters")).toHaveCount(0);
  await viewport(button("抽取怪物并记录部署"));
  await click("抽取怪物并记录部署");
  await viewport(effect);
  await viewport(button("查看战场部署"));
  await expect(button("查看战场部署")).toHaveText("查看战场部署");
  await chooseManualInitiative(page);
  await click("查看战场部署");
  await expect(page.locator("#battle-action-panel")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button("开始战斗")).toBeFocused();
  await click("开始战斗", "抽取先攻", "结算回合开始效果", "怪物选招与选目标");
  const dock = page.locator(".tt-battle-actions__body");
  await viewport(button("怪物移动到射程"));
  const reference = page.getByText("查看怪物原卡与技能", { exact: true });
  await viewport(reference);
  expect(await dock.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: /查看补给 ·/ }).click();
  await expect(dock.getByRole("group", { name: /补给 · 不耗行动/ })).toHaveAttribute(
    "disabled",
    "",
  );
  await expect(button("使用补给（不耗行动）")).toBeDisabled();
  await page.getByRole("button", { name: /收起补给 ·/ }).click();
  await expect(dock.getByRole("group", { name: /补给 · 不耗行动/ })).toHaveCount(0);
  await reference.click();
  await expect(dock.getByTestId("skill-card-text")).toContainText("Bump in the Night");
  await reference.click();
  await click("怪物移动到射程", "抽取先攻");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("结算回合开始效果");
  const preview = page.locator(".skill-print-preview");
  await expect(preview).toHaveCount(0);
  const close = button("关闭详情");
  await expect(button("查看 CRUSADER 详情")).toBeHidden();
  await click("显示我方");
  for (const opener of [
    page.getByTestId("tabletop-hero-row-hero-0"),
    button("查看 CRUSADER 详情"),
  ]) {
    await opener.press("Enter");
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    expect(
      await page.getByTestId("tabletop-detail").evaluate((e) => e.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    expect(
      await opener.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
        );
      }),
    ).toBe(true);
  }
  await click("收起我方");
  const movement = page.getByRole("tab", { name: "移动", exact: true });
  await movement.click();
  const stay = button("原地移动（花1行动）");
  await expect(stay).toHaveAttribute("data-intent", "danger");
  await click("前往 F");
  await expect(button("确认移动")).toHaveAttribute("data-intent", "primary");
  const enemies = page.getByRole("region", { name: "怪物站位" }).locator(".unit-pick");
  await expect(enemies).toHaveCount(4);
  await reachable(enemies.first(), enemies.last(), button("确认移动"));
  await page.screenshot({ path: info.outputPath("move-and-roster.jpg") });
  await page.getByRole("tab", { name: "技能", exact: true }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  const rabble = button("1 · Bone Rabble · 区域 F");
  await expect(dock.getByLabel("空放技能至空区域", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("group", { name: "棋盘区域与棋子" }).locator("button[tabindex='0']"),
  ).toHaveCount(1);
  await expect(
    page.getByRole("group", { name: "角色与详情" }).locator("button[tabindex='0']"),
  ).toHaveCount(1);
  await rabble.press("ArrowLeft");
  await expect(page.getByTestId("area-F")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(rabble).toBeFocused();
  await page.keyboard.press("Enter");
  const use = button("攻击 1 个目标");
  await reachable(enemies.last(), use);
  await expect(use).toBeEnabled();
  await expect(dock).toContainText("本区无其他可选目标");
  await page.keyboard.press("Tab");
  await expect(use).toBeFocused();
  await button("Smite I").hover();
  if (await preview.count()) {
    await expect(preview).toBeVisible();
    await viewport(preview);
    const pawn = await rabble.boundingBox();
    const card = await preview.boundingBox();
    expect(card!.x).toBeGreaterThan(pawn!.x + pawn!.width);
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await expect(use).toBeEnabled();
    // 图片目录存在但单张原卡不可读时，不留下空白覆盖层。
    const artPath = /\/print-card-art\//;
    let requested = false;
    await page.route(artPath, async (route) => {
      requested = true;
      await route.fulfill({ status: 404, body: "" });
    });
    await button("Stunning Blow I").hover();
    await expect.poll(() => requested).toBe(true);
    await expect(preview).toHaveCount(0);
    await page.unroute(artPath);
    await expect(use).toBeEnabled();
  }
  await page.mouse.move(1, 1);
  await click("试算明细");
  const full = page.getByRole("dialog", { name: "试算明细" });
  await expect(full).toContainText(/Bone Rabble.*普通命中.*暴击/);
  await page.keyboard.press("Escape");
  await expect(button("试算明细")).toBeFocused();
  await expect(use).toBeEnabled();
  for (const [width, height] of [
    [1024, 640],
    [1093, 614],
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await viewport(button("十字军 · 区域 I"));
    await viewport(rabble);
    await viewport(use);
    await viewport(dock.locator(".target-forecast"));
    await expect(rabble).toBeInViewport({ ratio: 1 });
    expect((await rabble.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    // 不仅检查按钮尺寸，还检查右下角 J 区的棋子没有被放大控件盖住。
    const obscured = await page
      .getByRole("group", { name: "棋盘区域与棋子" })
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons
          .filter((b) => {
            const r = b.getBoundingClientRect();
            return (
              r.width < 24 ||
              r.height < 24 ||
              [0.2, 0.5, 0.8].some((dx) =>
                [0.2, 0.5, 0.8].some(
                  (dy) =>
                    !b.contains(
                      document.elementFromPoint(r.left + r.width * dx, r.top + r.height * dy),
                    ),
                ),
              )
            );
          })
          .map((b) => b.getAttribute("aria-label")),
      );
    expect(obscured, `棋盘遮挡 ${width}×${height}`).toEqual([]);
    await expect(
      page.getByRole("group", { name: "角色与详情" }).locator("button[tabindex='0']"),
    ).toBeVisible();
    expect(
      await page.locator(".area-grid").evaluate((e) => e.scrollHeight - e.clientHeight),
    ).toBeLessThanOrEqual(1);
    if (width === 1093) {
      await viewport(button("保存进度"));
      await click("存档管理");
      await viewport(button("读取快捷档"));
      await viewport(button("存档位"));
      await page.keyboard.press("Escape");
      await expect(button("存档管理")).toBeFocused();
      await expect(use).toBeEnabled();
    }
  }
  await click("攻击 1 个目标");
  const hit = /十字军.*Zealous Accusation.*d10 8.*Bone Rabble.*生命 6 → 1/;
  await expect(page.locator(".tactical-board")).toContainText(hit);
  await click("日志");
  const search = log.getByRole("searchbox");
  await search.fill("NaN");
  await expect(log).toContainText("0 条记录");
  await search.fill("Bone Rabble");
  await expect(log).toContainText(/Bone Rabble · 先攻确定/);
  await expect(log).toContainText("5 条记录");
  await expect(log).toContainText("Bone Rabble · 选用 Bump in the Night");
  await expect(log).toContainText("Bone Rabble · D → F");
  await expect(log).toContainText(/Bone Rabble · 回合结束/);
  await expect(log).toContainText(hit);
  await search.fill("zealous");
  await expect(log).toContainText("1 条记录");
  await page.keyboard.press("Escape");
  await click("战役概览");
  await expect(page.getByRole("dialog", { name: "战役概览" })).toContainText(hit);
  await page.keyboard.press("Escape");
  await expect(save).toContainText("第 31 步");
  await page.reload();
  await page.setViewportSize({ width: 1093, height: 614 });
  await click("Stygian");
  await page.getByRole("checkbox", { name: "荒野 Weald" }).check();
  await viewport(button("前往出征准备"));
  await page.getByRole("button", { name: /继续上次.*战斗.*第 31 步/ }).click();
  await expect(save).toContainText("第 31 步", { timeout: 30000 });
  await click("日志");
  await search.fill("Zealous");
  await expect(log).toContainText(hit);
  await page.keyboard.press("Escape");
  await viewport(button("原地移动 · 结束回合"));
  await click("预览换姿态 · 恶女");
  await expect(dock).toContainText("与恶女交换 · 结束回合");
  const exchange = page.getByRole("region", { name: "交换双方的技能变化" });
  await expect(exchange).toContainText("十字军 · I 区 · 进攻 → 防御");
  await expect(exchange).toContainText("恶女 · J 区 · 防御 → 进攻");
  await expect(exchange).toContainText(/恶女 · J 区.*新增/);
  await expect(button("向前换姿态")).toBeDisabled();
  await expect(save).toContainText("第 31 步");
  await click("向后换姿态");
  await expect(page.getByLabel("上一步结算")).toContainText(
    "十字军 · 进攻 → 防御 · 恶女 → 进攻 · 区域不变",
  );
  await expect(page.getByTestId("turn-status")).toHaveText("等待抽取先攻");
});
