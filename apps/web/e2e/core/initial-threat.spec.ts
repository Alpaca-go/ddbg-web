import { expect, test } from "@playwright/test";
test("new campaign threat is logged, saved, restored and followed by provisions", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("embark-mode-radiant").click();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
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
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByTestId("initial-threat-result")).toHaveText(shown);
  console.info(`初始威胁网页加载（点击到结果显示）：${Date.now() - loadStarted} ms`);
  await expect(page.getByRole("button", { name: "抽取迫近威胁", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("第 1 步后有未保存操作");
  const log = page.getByRole("button", { name: "日志", exact: true });
  await log.click();
  const lines = page.getByRole("region", { name: "日志抽屉" }).locator("li");
  const expectedLines = await lines.allTextContents();
  expect(expectedLines.length).toBeGreaterThan(1);
  await log.click();
  const confirm = page.waitForEvent("dialog");
  const clickLoad = page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  const warning = await confirm;
  await warning.dismiss();
  await clickLoad;
  expect(warning.message()).toContain("未保存");
  await expect(page.getByText("已取消读取，保留当前进度。")).toBeVisible();
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await page.getByText("存档文件", { exact: true }).click();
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
  await page.getByText("存档文件", { exact: true }).click();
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
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("已读取本机快捷档 · 第 2 步");
  await log.click();
  await expect(lines).toHaveText(expectedLines);
});
