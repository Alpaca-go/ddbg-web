import { expect, test, type Locator } from "@playwright/test";

test("四人探索到首次攻击，目标、卡面、键盘焦点与读档记录一致", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?seed=15");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const click = async (...names: string[]) => {
    for (const name of names) await button(name).click();
  };
  const viewport = (control: Locator) => expect(control).toBeInViewport({ ratio: 1 });
  const step = page.getByTestId("tabletop-flow-step");
  const panel = page.locator(".tt-formal-exploration__actions");
  const save = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const log = page.getByRole("region", { name: "日志抽屉" });
  await click("分配同屏玩家", "4 人", "确认分配", "Radiant");
  await viewport(button("前往出征准备"));
  await click("前往出征准备");
  const settings = page.getByRole("region", { name: "本次战役设置" });
  await expect(settings).toContainText("起始 20 金", { timeout: 30000 });
  await expect(settings).toContainText("支援修女");
  await click(
    "抽取首趟任务",
    "进入地牢",
    "抽取迫近威胁",
    "掷开局补给骰",
    "火把",
    "药水",
    "药水",
    "工具（铲子）",
    "食物",
  );
  await click(
    "选择下一段探索",
    "选择路线至 G",
    "掷探索骰并开始结算",
    "十字军第 1 颗 · 黑暗",
    "降低光照 光照 5 → 4",
    "恶女第 1 颗 · 黑暗",
    "降低光照 光照 4 → 3",
    "强盗第 1 颗 · 饥饿",
    "用 1 份食物 抵消危险 · 余 1 份",
  );
  await expect(step).toContainText("玩家 4 · 修女");
  await expect(button("食物：为十字军治疗 1")).toBeVisible();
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
  await click("修女第 1 颗 · 奇物", "用 1 份火把 保护后抽牌 · 余 0 份");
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
  await click("投掷奇物房守卫骰", "抽房间牌并匹配战斗板块");
  const effect = page.locator(".room-danger").filter({ hasText: "Healing Waters" });
  await expect(effect).toContainText(/G 区.*英雄结束回合治疗 3/);
  await viewport(effect);
  await expect(page.getByTestId("dungeon-monsters")).toHaveCount(0);
  await viewport(button("抽取怪物并记录部署"));
  await click("抽取怪物并记录部署");
  await viewport(effect);
  await viewport(button("进入房间战斗"));
  await click("进入房间战斗", "开始战斗", "抽取先攻", "结算回合开始效果", "怪物选招与选目标");
  const dock = page.locator(".tt-battle-actions__body");
  await viewport(button("怪物移动到射程"));
  const reference = page.getByText("查看怪物原卡与技能", { exact: true });
  await viewport(reference);
  expect(await dock.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: /查看补给 ·/ }).click();
  await expect(dock.getByRole("group", { name: /免费补给/ })).toHaveAttribute("disabled", "");
  await expect(button("免费使用补给")).toBeDisabled();
  await page.getByRole("button", { name: /收起补给 ·/ }).click();
  await expect(dock.getByRole("group", { name: /免费补给/ })).toHaveCount(0);
  await reference.click();
  await expect(dock.getByTestId("skill-card-text")).toContainText("Bump in the Night");
  await reference.click();
  await click("怪物移动到射程", "抽取先攻");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("结算回合开始效果");
  const preview = page.locator(".skill-print-preview");
  await expect(preview).toHaveCount(0);
  const close = button("关闭详情");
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
  const rabble = button("1 · Bone Rabble · 区域 F");
  await rabble.click();
  const use = button("使用技能");
  await expect(use).toBeEnabled();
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
  for (const [width, height] of [
    [1093, 614],
    [1366, 768],
    [1920, 1080],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await viewport(button("十字军 · 区域 I"));
    await viewport(rabble);
    await viewport(use);
    await viewport(page.locator(".target-forecast"));
    expect(
      await page.locator(".area-grid").evaluate((e) => e.scrollHeight - e.clientHeight),
    ).toBeLessThanOrEqual(1);
    if (width === 1093) {
      await click("存档管理");
      await viewport(button("保存进度"));
      await page.keyboard.press("Escape");
      await expect(button("存档管理")).toBeFocused();
      await expect(use).toBeEnabled();
    }
  }
  await click("使用技能");
  const hit = /十字军.*Zealous Accusation.*d10 8.*Bone Rabble.*生命 6 → 1/;
  await expect(page.locator(".tactical-board")).toContainText(hit);
  await click("日志");
  const search = log.getByRole("searchbox");
  await search.fill("NaN");
  await expect(log).toContainText("0 条记录");
  await search.fill("Bone Rabble");
  await expect(log).toContainText("3 条记录");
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
});
