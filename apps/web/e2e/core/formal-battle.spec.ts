import { chooseManualInitiative, reachFirstBattle } from "../helpers/first-battle";
import { expect, test } from "@playwright/test";

test("S2/S3：正式同页战斗与右栏技能、分页和移动", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const capture = async (stage: string) => {
    for (const width of [1280, 1920]) {
      await page.setViewportSize({ width, height: width === 1280 ? 800 : 1080 });
      await page.screenshot({ path: testInfo.outputPath(`detail-${stage}-${width}.png`) });
    }
  };
  const duplicateKeys: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("same key")) duplicateKeys.push(message.text());
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await reachFirstBattle(page);
  await chooseManualInitiative(page);
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByTestId("formal-dungeon-exploration")).toBeVisible();
  await page
    .getByTestId("tabletop-formal-center")
    .locator(".tt-formal-center__scroll")
    .evaluate((node) => {
      node.scrollTop = 0;
    });
  await page.screenshot({ path: testInfo.outputPath("s2-before-battle-1280.png") });
  await click("保存进度");
  await expect(page.getByRole("status").filter({ hasText: "已保存到本机" })).toBeVisible();
  await click("查看战场部署");
  await expect(page).toHaveURL(/\/\?view=quest-sandbox$/);
  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-formal-flow", "1");
  await expect(page.getByRole("region", { name: "怪物站位" })).toBeVisible();
  await expect(page.locator(".unit-health").first()).toBeVisible();
  const saveStatus = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  // 自由选关不写正式战役的自动备份，进入战斗后仍须提示快捷档落后。
  await expect(saveStatus).toContainText(/本机快捷档 · 第 \d+ 步后有未保存操作/);
  const boardBox = await page.getByRole("region", { name: "区域板" }).boundingBox();
  const statusBox = await saveStatus.boundingBox();
  expect(statusBox!.y + statusBox!.height).toBeLessThanOrEqual(boardBox!.y);
  await click("显示我方");
  await expect(page.getByRole("region", { name: "英雄站位" })).toBeVisible();
  await click("收起我方");
  await expect(page.getByRole("region", { name: "区域板" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("entry.png") });
  await expect(page.getByTestId("tabletop-initiative")).toContainText("第 — / 4 轮");
  const track = page.getByRole("region", { name: "姿态轨" });
  await expect(track.getByRole("button")).toHaveCount(4);
  const board = page.locator(".tactical-overlay");
  const entry = await board.boundingBox();
  await click("收起站位名单");
  await expect(page.getByRole("region", { name: "怪物站位" })).toBeHidden();
  await click("展开站位名单");
  await expect(page.getByRole("region", { name: "怪物站位" })).toBeVisible();
  expect(entry!.width).toBeGreaterThan(570);
  expect((await page.getByTestId("tabletop-action-dock").boundingBox())!.x).toBeGreaterThan(
    entry!.x + entry!.width,
  );
  expect((await track.boundingBox())!.x).toBeLessThan(entry!.x);
  await track.getByRole("button").first().click();
  await expect(page.getByTestId("tabletop-detail")).toBeInViewport();
  await page.keyboard.press("Escape");
  await click("开始战斗");
  expect(await board.boundingBox()).toEqual(entry);
  const order = page.getByTestId("tabletop-initiative");
  await expect(order.getByRole("heading", { name: "战斗顺序" })).toBeVisible();
  const nextHero = order.locator('[data-side="hero"] .initiative-next');
  await expect(nextHero).toHaveText("十字军");
  await expect(order.locator('[data-side="monster"] .initiative-next')).toContainText(/\d+ · /);
  const remaining = page.getByTestId("formal-initiative-remaining");
  const before = Number((await remaining.innerText()).match(/\d+/)![0]);
  await page.keyboard.press("d");
  await expect(remaining).toContainText(`余牌 ${before} 张`);
  const overview = page.getByRole("button", { name: /战役概览/ });
  const quick = page.getByTestId("tabletop-initiative").getByRole("checkbox", { name: "快速战斗" });
  await expect(quick).not.toBeChecked();
  await overview.click();
  await page
    .getByRole("dialog")
    .getByRole("checkbox", { name: /快速战斗/ })
    .check();
  await page.getByRole("checkbox", { name: /战斗快捷键/ }).check();
  await page.keyboard.press("d");
  await page.keyboard.press("Escape");
  await expect(quick).toBeChecked();
  await expect(remaining).toContainText(`余牌 ${before} 张`);
  await page.keyboard.press("d");
  await expect(remaining).toContainText(`余牌 ${before - 1} 张`);
  await expect(nextHero).not.toHaveText("十字军");
  await expect(nextHero).toBeVisible();
  await expect(page.getByTestId("tabletop-turn-actor")).not.toContainText("等待抽取先攻");
  await expect(page.getByLabel("本轮已翻开先攻")).toHaveText("英");
  await expect(
    page.getByRole("list", { name: "回合轨" }).locator('[aria-current="step"]'),
  ).toHaveText("1");
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  await expect(page.getByTestId("tabletop-detail")).toBeInViewport();
  const detailBox = await page.getByTestId("tabletop-detail").boundingBox();
  const dockBox = await page.getByTestId("tabletop-action-dock").boundingBox();
  expect(detailBox!.y + detailBox!.height).toBeLessThanOrEqual(dockBox!.y);
  expect(detailBox!.x).toBeCloseTo(dockBox!.x, 0);
  const detail = page.getByTestId("tabletop-detail");
  await detail.getByRole("button", { name: "展开档案" }).click();
  const readingPanel = await detail.boundingBox();
  expect(readingPanel!.x + readingPanel!.width).toBeLessThanOrEqual(dockBox!.x);
  await expect(detail.getByRole("table", { name: "属性卡升级对比" })).toBeVisible();
  expect(await board.boundingBox()).toEqual(entry);
  await detail.getByRole("button", { name: "收起档案" }).click();
  expect(await detail.boundingBox()).toEqual(detailBox);
  await page.getByRole("button", { name: "关闭详情", exact: true }).click();
  await expect(page.getByRole("group", { name: "待选决策 · 十字军" })).toBeVisible();
  await quick.uncheck();
  await expect(page.getByRole("group", { name: "待选决策 · 十字军" })).toBeVisible();
  await page.keyboard.press("m");
  await page.keyboard.press("d");
  await expect(page.getByRole("group", { name: "待选决策 · 十字军" })).toBeVisible();
  await click("结算回合开始效果");
  await expect(page.getByTestId("turn-status")).toContainText(/剩余 .* 行动|怪物回合/);
  const dock = page.getByTestId("tabletop-action-dock");
  await expect(page.getByTestId("tabletop-draw-initiative")).toHaveCount(0);
  await expect(dock.getByRole("complementary", { name: "行动面板" })).toBeVisible();
  await expect(page.getByTestId("tabletop-formal-center").getByLabel("行动面板")).toHaveCount(0);
  const hand = dock.getByRole("group", { name: "手牌技能" });
  await expect(hand.getByRole("button")).toHaveCount(3);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(hand.getByRole("button").last()).toBeInViewport({ ratio: 0.98 });
  await expect(dock.getByText(/仅有空区可选/)).toBeInViewport({ ratio: 0.98 });
  await expect(dock.getByRole("button", { name: "使用技能", exact: true })).toHaveCount(0);
  await hand.getByRole("button", { name: "Zealous Accusation I", exact: true }).click();
  await expect(dock.getByRole("button", { name: "使用技能", exact: true })).toBeInViewport({
    ratio: 0.98,
  });
  expect(
    await page
      .locator(".tt-party .tt-hero-row")
      .evaluateAll((rows) =>
        rows.every(
          (row) =>
            row.scrollWidth <= row.clientWidth + 1 && row.scrollHeight <= row.clientHeight + 1,
        ),
      ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  const skillTab = dock.getByRole("tab", { name: "技能", exact: true });
  await skillTab.focus();
  await skillTab.press("ArrowRight");
  await expect(dock.getByRole("tab", { name: "移动", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await dock.getByRole("tab", { name: "移动", exact: true }).press("ArrowLeft");
  await expect(skillTab).toHaveAttribute("aria-selected", "true");
  await dock.getByRole("tab", { name: "移动", exact: true }).click();
  const nextArrow = page.locator(
    '.tactical-overlay [data-from="I9"][data-to="I6"][data-selected="false"]',
  );
  await expect(nextArrow.locator(".arrow-tip")).toBeVisible();
  await page.getByTestId("area-I6").hover();
  await expect(nextArrow).toHaveAttribute("data-near", "true");
  await page.getByTestId("area-I6").click();
  await expect(nextArrow).toHaveCount(0);
  await expect(page.locator(".move-readout .move-skill-preview")).toContainText("按当前姿态预估");
  await expect(page.getByTestId("area-occupant-hero-0")).toHaveAccessibleName(/区域 I9$/);
  await dock.getByRole("button", { name: "退一步" }).click();
  await expect(nextArrow).toHaveCount(1);
  await expect(page.locator(".move-skill-preview")).toHaveCount(0);
  await skillTab.click();
  const second = hand.getByRole("button").nth(1);
  await expect(second).toHaveAttribute("aria-keyshortcuts", "2");
  await expect(dock.getByRole("button", { name: "查看当前行动者" })).toBeVisible();
  await second.hover();
  if (
    (await second.locator(".skill-emblem").getAttribute("data-art")) === "icon" &&
    (await page.locator(".skill-print-preview").count())
  ) {
    await expect(page.locator(".skill-print-preview .card-face")).toBeInViewport({ ratio: 0.95 });
  }
  await page.mouse.move(1, 1);
  await page.keyboard.press("2");
  await expect(second).toHaveAttribute("aria-pressed", "true");
  const reference = page.getByTestId("tabletop-rules-btn");
  await reference.click();
  const rules = page.getByTestId("rules-reference-drawer");
  await rules.getByRole("button", { name: "新手指引" }).click();
  await expect(rules.getByTestId("phase-guide")).toContainText("当前阶段 · 战斗");
  await page.keyboard.press("1");
  const lookup = rules.getByRole("button", { name: "查看相关图标" });
  await lookup.focus();
  await page.keyboard.press("Tab");
  await expect(rules.getByRole("button", { name: "图标词典" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(lookup).toBeFocused();
  await lookup.click();
  await expect(rules.getByTestId("rules-reference-group-statuses")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(rules).toHaveCount(0);
  await expect(reference).toBeFocused();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("1");
  await expect(hand.getByRole("button").first()).toHaveAttribute("aria-pressed", "true");
  const zealous = hand.getByRole("button", { name: "Zealous Accusation I", exact: true });
  await zealous.click();
  await expect(page.locator("[data-edge]")).toHaveCount(0);
  await page.getByTestId("area-I1").focus();
  await expect(page.locator(".zone-readout")).toContainText("相邻 I3");
  await expect(page.getByTestId("area-occupant-hero-1")).toHaveAttribute("data-pick", "blocked");
  await page.getByTestId("area-I6").press("Enter");
  const chosenTarget = dock.getByLabel("空放技能至空区域", { exact: true });
  await expect(chosenTarget).toHaveValue("I6");
  await chosenTarget.focus();
  await page.keyboard.press("2");
  await expect(zealous).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  await page.keyboard.press("1");
  await expect(zealous).toHaveAttribute("aria-pressed", "true");
  const statuses = page.getByTestId("tabletop-detail-hero-status").locator("li");
  expect(
    await page
      .getByTestId("tabletop-hero-row-hero-0")
      .locator(".tt-condition-chip")
      .allTextContents(),
  ).toEqual(await statuses.allTextContents());
  await page.keyboard.press("Escape");
  await expect(chosenTarget).toHaveValue("I6");
  await page.keyboard.press("Escape");
  await expect(chosenTarget).toHaveValue("");
  for (const [tab, legend] of [
    ["移动", "移动 · 速度"],
    ["换姿态", "向后换姿态"],
    ["战利品", "拾取同区宝箱"],
    ["补给", "耗 1 药水 · 十字军 压力 −1（不耗行动）"],
  ]) {
    await dock.getByRole("tab", { name: tab!, exact: true }).click();
    await expect(dock.getByRole("tabpanel")).toContainText(legend!);
    await expect(hand).not.toBeVisible();
  }
  await dock.getByRole("tab", { name: "技能", exact: true }).click();
  await hand.getByRole("button", { name: "Smite I", exact: true }).click();
  await hand.getByRole("button", { name: "Zealous Accusation I", exact: true }).click();

  await dock.getByLabel("空放技能至空区域", { exact: true }).selectOption("I6");
  await dock.getByRole("button", { name: "向 I6 空放 · 消耗 1 行动", exact: true }).click();
  await expect(page.getByTestId("turn-status")).toContainText("剩余 1 行动");
  await expect(
    hand.getByRole("button", { name: "Zealous Accusation I", exact: true }),
  ).toBeDisabled();
  await expect(hand).toContainText("本回合已用");
  await expect(page.getByLabel("上一步结算")).toContainText("I6 空区");
  const tile = page.getByTestId("battle-room-tile-face");
  if (await tile.evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0)) {
    const zoom = page.getByRole("button", { name: /放大房间板块/ });
    const original = await board.boundingBox();
    await zoom.click();
    const enlarged = page.getByRole("dialog", { name: /房间板块/ });
    await expect(enlarged.locator("[data-edge]")).toHaveCount(0);
    await expect(enlarged.locator(".tactical-pieces button").first()).toBeVisible();
    await expect(enlarged.locator(".zoom-readout")).toBeVisible();
    const expanded = await board.boundingBox();
    expect(expanded!.width).toBeGreaterThan(original!.width);
    expect(expanded).toEqual(await enlarged.locator(".expanded-tile > img").boundingBox());
    await page.screenshot({ path: testInfo.outputPath("zoom.png") });
    await page.keyboard.press("Escape");
    await expect(zoom).toBeFocused();
  }
  for (const width of [1280, 1920]) {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 1080 });
    await page.locator(".tt-formal-center__scroll").evaluate((node) => {
      node.scrollTop = 0;
    });
    const overflow = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".tt-root, .tt-formal-center__scroll, .shell--formal-battle, .shell--formal-battle .workspace, .shell--formal-battle .area-grid, .tt-battle-actions__body",
        ),
      ].some((node) => node.scrollWidth > node.clientWidth + 1),
    );
    expect(overflow).toBe(false);
    const heroesFit = await page
      .getByTestId("tabletop-party")
      .evaluate((party) =>
        [...party.querySelectorAll("button")].every(
          (row) => row.getBoundingClientRect().bottom <= party.getBoundingClientRect().bottom,
        ),
      );
    expect(heroesFit).toBe(true);
    await expect(page.getByTestId("area-I10")).toBeInViewport({ ratio: 1 });
    await expect(
      dock.getByRole("button", { name: "原地移动 · 结束回合", exact: true }),
    ).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({ path: testInfo.outputPath(`s3-battle-${width}.png`) });
  }
  await dock.getByRole("button", { name: "预览移动至 I6" }).click();
  await expect(dock.getByRole("tab", { name: "移动" })).toHaveAttribute("aria-selected", "true");
  await expect(dock.getByRole("tabpanel")).toContainText("I9 → I6");
  const route = page.locator('.tactical-overlay [data-selected="true"]');
  await expect(route).toHaveCount(1);
  await expect(route).toHaveAttribute("data-edge", "I6-I9");
  await expect(route).toHaveAttribute("data-from", "I9");
  await expect(route).toHaveAttribute("data-to", "I6");
  await expect(route).toHaveAttribute("data-source", "hero-0");
  await expect(route).toHaveAttribute("data-action-arrow", "move");
  const tip = route.locator(".arrow-tip");
  await expect(tip).toBeVisible();
  await expect(route).toHaveAttribute("data-settled", "true");
  await page.screenshot({ path: testInfo.outputPath("move-preview.png") });
  const end = await tip.getAttribute("transform");
  await expect.poll(() => tip.getAttribute("transform"), { intervals: [50] }).not.toBe(end);
  await expect(route).toHaveAttribute("data-settled", "true");
  await expect(tip).toHaveAttribute("transform", end!);
  const pathText = await dock.getByRole("tabpanel").locator("p").first().innerText();
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  await page.keyboard.press("Escape");
  await expect(dock.getByRole("tabpanel").locator("p").first()).toHaveText(pathText);
  await dock.getByRole("button", { name: /^(确认移动|移至 \w+ 并结束回合)$/ }).click();
  await expect(page.getByTestId("area-occupant-hero-0")).toHaveAccessibleName(/区域 I6$/);
  await expect(route).toHaveCount(0);
  await expect(page.locator('[data-area="I6"]').getByTestId("area-occupant-hero-0")).toBeVisible();
  await expect(page.getByTestId("turn-status")).toHaveText("等待抽取先攻");
  await expect(hand).toHaveCount(0);
  await expect(dock.getByRole("button", { name: "抽取先攻", exact: true })).toBeVisible();
  expect(duplicateKeys).toEqual([]);
  // 按真实动作耗尽四轮；跨阶段只淘汰失效详情，保留仍在队伍中的英雄。
  await quick.check();
  let fastMonster = false;
  let pickedPawn = false;
  let sawLastRound = false;
  const resolveEstate = async () => {
    const estate = page.getByTestId("estate-decision");
    if (await estate.count()) {
      const candidate = estate.getByRole("button", { name: /^选择 / }).first();
      if (await candidate.count()) {
        await candidate.click();
        await estate.getByRole("button", { name: /^确认招募/ }).click();
      } else if (await estate.getByRole("button", { name: "确认初始技能" }).count()) {
        const confirm = estate.getByRole("button", { name: "确认初始技能" });
        for (let i = 0; i < 5 && !(await confirm.isEnabled()); i++)
          await estate
            .getByRole("button", { name: /^装备 /, pressed: false })
            .first()
            .click();
        await confirm.click();
      } else if (await estate.getByRole("group", { name: "确认遗物去向" }).count()) {
        await estate.getByRole("button", { name: /^确认弃置/ }).click();
      } else if (await estate.getByRole("button", { name: /^弃置死者饰品/ }).count()) {
        await estate.getByRole("button", { name: /^弃置死者饰品/ }).click();
      } else await estate.getByRole("button").first().click();

      return true;
    }
    return false;
  };
  const finishBattle = async () => {
    for (let step = 0; step < 240; step++) {
      // 先前的操作面板在整批战斗骰淡出前仍可见，不能把它当作下一次决定。
      await expect(dock).toHaveAttribute("aria-busy", "false");
      if (!sawLastRound && (await order.locator(".initiative-warning").isVisible())) {
        await expect(order).toContainText("最后一轮 · 未胜将撤退");
        await expect(order.locator('[aria-current="step"]')).toHaveText("4");
        await order.screenshot({ path: testInfo.outputPath("last-round.png") });
        sawLastRound = true;
      }
      if (
        !fastMonster &&
        (await page.locator(".quick-summary").filter({ hasText: "选招" }).count())
      )
        fastMonster = true;
      if (await page.getByRole("button", { name: "返回地牢地图", exact: true }).count()) break;
      if (await resolveEstate()) continue;
      const choice = page
        .locator("fieldset.choice button")
        .or(dock.getByRole("button", { name: "结算回合开始效果", exact: true }))
        .first();
      if (await choice.count()) {
        await choice.click();
        continue;
      }
      if (!pickedPawn && (await hand.isVisible())) {
        const ready = page.locator('.tactical-pieces [data-pick="ready"]').first();
        if (await ready.count()) {
          const pawn = page.getByTestId((await ready.getAttribute("data-testid"))!);
          await pawn.click();
          await expect(pawn).toHaveAttribute("data-pick", "chosen");
          await expect(
            dock.getByRole("button", {
              name: /^(攻击 \d+ 个目标|使用技能 · \d+ 个目标|对自己使用技能)$/,
            }),
          ).toBeEnabled();
          await expect(page.getByRole("region", { name: "目标试算" })).toContainText("含暴击");
          await expect(page.getByRole("region", { name: "目标试算" })).toContainText(/距离 \d+/);
          await page.screenshot({ path: testInfo.outputPath("skill-preview.png") });
          await page.keyboard.press("Escape");
          await expect(pawn).toHaveAttribute("data-pick", "ready");
          pickedPawn = true;
        }
      }
      const stance = dock.getByRole("tab", { name: "换姿态", exact: true });
      const canChangeStance = (await stance.isVisible()) && (await stance.isEnabled());
      if (canChangeStance) await stance.click();
      // Phase 6：怪物回合优先走「一键自动回合」（含选招/定位/目标）；需要落点选择时下一轮回合先点待选。
      const autoTurn = page
        .getByRole("button", { name: /^(怪物自动回合|自动完成怪物回合)$/ })
        .and(page.locator(":enabled"));
      if (await autoTurn.count()) {
        await autoTurn.first().click();
        continue;
      }
      const stanceActions = dock
        .getByRole("button", { name: /^(向前换姿态|向后换姿态)$/ })
        .and(page.locator(":enabled"));
      if (canChangeStance && (await stanceActions.count()) === 0) {
        await dock.getByRole("tab", { name: "移动", exact: true }).click();
        await dock
          .getByRole("button", { name: /^前往 / })
          .first()
          .click();
        await dock.getByRole("button", { name: /^(确认移动|移至 \w+ 并结束回合)$/ }).click();
        continue;
      }
      await page
        .getByRole("button", {
          name: /^(准备驿站替补|让\d名替补入队并继续|结算位移|抽取先攻|向前换姿态|向后换姿态|怪物选招与选目标|按 The Invokers 移动|怪物选招／执行自身技能|怪物移动到射程|结算怪物技能)$/,
        })
        .and(page.locator(":enabled"))
        .first()
        .click();
    }
  };
  const beforeRetreat = await board.boundingBox();
  await finishBattle();
  expect(sawLastRound).toBe(true);
  await expect(order.locator(".initiative-next, .initiative-warning")).toHaveCount(0);
  expect(await board.boundingBox()).toEqual(beforeRetreat);
  await expect(track).toBeInViewport({ ratio: 1 });
  expect(await board.boundingBox()).toEqual(
    await page.getByTestId("battle-room-tile-face").boundingBox(),
  );
  await page.screenshot({ path: testInfo.outputPath("retreat.png") });
  expect(fastMonster).toBe(true);
  await overview.click();
  const recap = page.getByRole("region", { name: "战后小结" });
  await expect(recap).toContainText("第 4 轮");
  await expect(recap).toContainText("撤退");
  await expect(recap.getByRole("listitem")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  await click("返回地牢地图");
  await expect(page.getByTestId("tabletop-detail-hero")).toBeVisible();
  await capture("battle-exit");
  await page.keyboard.press("Escape");
  page.once("dialog", (dialog) => dialog.accept());
  await click("存档管理");
  await click("读取快捷档");
  await expect(saveStatus).toContainText("已读取本机快捷档");
  await page.getByTestId("tabletop-current-room-card").click();
  await expect(page.getByTestId("tabletop-detail-room")).toBeVisible();
  await click("查看战场部署");
  await click("开始战斗");
  await finishBattle();
  await click("返回地牢地图");
  for (
    let step = 0;
    step < 30 &&
    !(await page
      .getByRole("button", { name: "离开地牢", exact: true })
      .and(page.locator(":enabled"))
      .count());
    step++
  ) {
    if (await resolveEstate()) continue;
    const choice = page.getByTestId("dungeon-pending-choice").getByRole("button");
    if (await choice.count()) await choice.first().click();
    else
      await page
        .getByRole("button", { name: /^(准备驿站替补|让\d名替补入队并继续)$/ })
        .and(page.locator(":enabled"))
        .first()
        .click();
  }
  await click("离开地牢");
  await click("全员同意离开");
  await capture("return");
  expect(await page.locator("body").innerText()).not.toMatch(/(?:hero|replacement)-\d+/);
  await expect.soft(page.getByTestId("tabletop-detail")).toHaveCount(0);
  await click("核对本次任务收益");
  if (await page.getByRole("button", { name: "开始回村结算" }).count()) await click("开始回村结算");
  await click("兑换剩余补给并完成回村");
  await overview.click();
  await expect(page.locator(".act-path li div")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await click("抽村庄事件");
  await expect(page.getByTestId("tabletop-view")).toHaveAttribute("data-phase", "hamlet");
  await capture("hamlet");
  expect(pickedPawn).toBe(true);
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await click("存档管理");
  await click("读取快捷档");
  await expect(saveStatus).toContainText("已读取本机快捷档");
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  await page.getByRole("button", { name: "关闭详情", exact: true }).click();
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
});
