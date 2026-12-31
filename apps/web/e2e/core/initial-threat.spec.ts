import { expect, test } from "@playwright/test";
test("new campaign threat is logged, saved, restored and followed by provisions", async ({
  page,
}) => {
  await page.goto("/?seed=1");
  await page.getByTestId("embark-mode-radiant").click();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await page.locator("button[data-quest]").first().click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  const roll = page.getByRole("button", { name: "掷开局补给骰", exact: true });
  await expect(roll).toBeDisabled();
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  const shown = await page.getByTestId("initial-threat-result").innerText();
  await expect(roll).toBeEnabled();
  const saveStarted = Date.now();
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "已保存到本机" })).toBeVisible();
  console.info(`初始威胁网页保存（点击到完成提示，含存储）：${Date.now() - saveStarted} ms`);
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1")!));
  const saved = await read();
  expect(saved.commands.map((c: { type: string }) => c.type)).toEqual(["establishImminentThreat"]);
  expect(saved.snapshot.dungeon.discardedQuests).toHaveLength(1);
  expect(saved.snapshot.dungeon.discardedQuests).not.toContain(
    saved.snapshot.dungeon.questDistribution.questId,
  );
  expect(saved.snapshot.dungeon.imminentThreatDescriptionCardId).toMatch(/^boss_ability:p/);
  await page.reload();
  const loadStarted = Date.now();
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  await page.getByRole("button", { name: "读取快捷档", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toHaveText(shown, { useInnerText: true });
  console.info(`初始威胁网页加载（点击到结果显示）：${Date.now() - loadStarted} ms`);
  await expect(page.getByRole("button", { name: "抽取迫近威胁", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("第 1 步后有未保存操作");
  const supplies = page.getByTestId("dungeon-pending-choice");
  await expect(supplies.getByRole("button")).toHaveCount(5);
  await expect(roll).toHaveCount(0);
  const before = await supplies.innerText();
  const log = page.getByRole("button", { name: "日志", exact: true });
  await log.click();
  const lines = page.getByRole("region", { name: "日志抽屉" }).locator("li");
  const expectedLines = await lines.allTextContents();
  expect(expectedLines.length).toBeGreaterThan(1);
  await log.click();
  const confirm = page.waitForEvent("dialog");
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  const clickLoad = page.getByRole("button", { name: "读取快捷档", exact: true }).click();
  const warning = await confirm;
  await warning.dismiss();
  await clickLoad;
  expect(warning.message()).toContain("未保存");
  await expect(page.getByText("已取消读取，保留当前进度。")).toBeVisible();
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  const importWarning = page.waitForEvent("dialog");
  const upload = page.getByLabel("导入存档文件", { exact: true }).setInputFiles({
    name: "before-provisions.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(saved)),
  });
  const replace = await importWarning;
  await replace.dismiss();
  await upload;
  expect(replace.message()).toContain("未保存");
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("已保存到本机快捷档 · 第 2 步");
  const provisions = await read();
  expect(provisions.commands.map((c: { type: string }) => c.type)).toEqual([
    "establishImminentThreat",
    "rollDungeonProvisions",
  ]);
  expect(provisions.snapshot.dungeon.imminentThreatDescriptionCardId).toBe(
    saved.snapshot.dungeon.imminentThreatDescriptionCardId,
  );
  await page.reload();
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  await page.getByRole("button", { name: "读取快捷档", exact: true }).click();
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("已读取本机快捷档 · 第 2 步");
  await log.click();
  await expect(lines).toHaveText(expectedLines);
  await log.click();
  await expect(supplies).toHaveText(before, { useInnerText: true });
  await page.getByRole("button", { name: /读档摘要/ }).click();
  const overview = page.getByRole("dialog", { name: "战役概览" });
  await expect(overview).toContainText("自选补给骰面");
  await expect(overview).toContainText("已结算 0 / 2");
  await expect(overview.locator(".act-path li div")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(overview).not.toBeVisible();
  const pick = supplies.getByRole("button", { name: "药水", exact: true });
  const count = Number((await pick.locator("b").last().innerText()).replace(/\D/g, ""));
  await pick.press("Enter");
  await expect(pick).toContainText("× " + (count + 1));
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("第 3 步");
  expect((await read()).commands.at(-1)).toMatchObject({
    type: "resolveChoice",
    optionId: "potion",
  });
});

test("开局补给无图时仍能逐面分配，按总数显示并保留空位", async ({ page }) => {
  await page.route("**/ddbg-art.json", (route) => route.fulfill({ json: {} }));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?seed=15");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  for (const name of ["前往出征准备", "抽取首趟任务", "进入地牢", "抽取迫近威胁", "掷开局补给骰"]) {
    await click(name);
    if (name === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  const tray = page.getByRole("region", { name: "开局补给" });
  await expect(tray).toBeFocused();
  await expect(tray).toContainText("恶女");
  await expect(tray.locator('.supply-meter [data-fill="full"]')).toHaveCount(5);
  await expect(tray.locator('.supply-meter [data-fill="pending"]')).toHaveCount(3);
  await expect(tray.locator(".provision-symbol img")).toHaveCount(0);
  for (const item of await tray.getByRole("button").all())
    await expect(item).toBeInViewport({ ratio: 1 });
  for (const name of ["食物", "食物", "火把"]) await click(name);
  await expect(page.getByTestId("tabletop-provision-count")).toContainText("8/16");
  const actions = page.getByRole("group", { name: "地图行动" });
  await expect(actions).toBeFocused();
  await page.locator(".exploration-tool summary").filter({ hasText: "使用补给" }).click();
  await expect(page.locator(".supply-use-row").filter({ hasText: "食物" })).toHaveCount(1);
  await expect(page.locator(".supply-use-row").filter({ hasText: "食物" })).toContainText("× 4");
  await expect(
    page.locator(".supply-use-row").filter({ hasText: "绷带" }).getByRole("button"),
  ).toHaveCount(2);
  await click("查看唯一路线风险");
  await click("预览路线至 G");
  await click("确认前往 G");
  await click("掷探索骰并开始结算");
  const dice = page.getByTestId("dungeon-rolls");
  await expect(dice.locator("li")).toHaveCount(4);
  await expect(dice.getByRole("button")).toHaveCount(2);
  await expect(dice).toContainText("待处理 8/8");
  await dice.getByRole("button", { name: /饥饿/ }).press("Enter");
  const hazard = page.getByTestId("dungeon-pending-choice");
  await expect(hazard).toBeFocused();
  await expect(hazard).toContainText("基础伤口 +2");
  const food = hazard.getByRole("button", { name: /用 1 份食物/ });
  await expect(food).toHaveCount(1);
  await expect(food).toContainText("余 3 份");
  await food.press("Enter");
  await expect(dice).toContainText("待处理 7/8");
  await expect(page.getByTestId("tabletop-provision-count")).toContainText("7/16");
});
