import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { chooseManualInitiative, reachFirstBattle } from "../helpers/first-battle";

test("继续操作保留点击时快捷档，过期读取和跨页写入不覆盖当前进度", async ({ page }) => {
  // 拦住一次真实的 Worker 请求，避免依赖 CPU 速度和任意等待时间。
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message: unknown) {
      if (document.body.hasAttribute("data-hold-replay")) {
        document.body.removeAttribute("data-hold-replay");
        window.addEventListener("continue-replay", () => post.call(this, message, {}), {
          once: true,
        });
      } else post.call(this, message, {});
    };
  });
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const hold = () => page.evaluate(() => document.body.setAttribute("data-hold-replay", ""));
  const release = () => page.evaluate(() => window.dispatchEvent(new Event("continue-replay")));
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await reachFirstBattle(page);
  await chooseManualInitiative(page);
  await click("保存进度");
  await expect(status).toContainText("已保存到本机快捷档");
  const count = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1")!).commands.length as number,
    );
  const before = await count();
  const firstQuick = await page.evaluate(() => localStorage.getItem("ddbg.core-quest.save.v1")!);
  await click("进入房间战斗");
  await page.getByRole("button", { name: "开始战斗", exact: true }).waitFor();
  await hold();
  await click("保存进度");
  await expect(status).toContainText("正在处理存档");
  await expect(page.locator("body")).not.toHaveAttribute("data-hold-replay", "");
  await click("开始战斗");
  await release();
  await expect(status).toContainText("本机快捷档 · 第 " + (before + 1) + " 步后有未保存操作");
  expect(await count()).toBe(before + 1);
  await hold();
  await click("存档管理");
  await click("读取快捷档");
  await expect(page.locator("body")).not.toHaveAttribute("data-hold-replay", "");
  await click("抽取先攻");
  await release();
  await expect(status).toContainText("读取期间进度已变化");
  await click("保存进度");
  await expect(status).toContainText("已保存到本机快捷档 · 第 " + (before + 3) + " 步");
  expect(await count()).toBe(before + 3);

  // 同源另一页在校验期间另存自己的进度，先发起的请求不能覆盖它。
  const other = await page.context().newPage();
  await other.goto("/");
  await hold();
  await click("保存进度");
  await expect(page.locator("body")).not.toHaveAttribute("data-hold-replay", "");
  await other.evaluate((raw) => localStorage.setItem("ddbg.core-quest.save.v1", raw), firstQuick);
  await release();
  await expect(status).toContainText("保存期间快捷档已变化");
  expect(await count()).toBe(before);
  await other.close();
});

// 同一页面可能先 modulepreload，失败后再动态 import。按玩家重载时机恢复网络。
async function interruptUntilReload(page: Page, name: string) {
  let offline = true;
  let failed = 0;
  let recovered = 0;
  await page.route(new RegExp(`/assets/${name}-[\\w-]+\\.js$`), (route) => {
    if (offline) {
      failed++;
      return route.abort("failed");
    }
    recovered++;
    return route.continue();
  });
  return {
    reconnect() {
      expect(failed).toBeGreaterThan(0);
      offline = false;
    },
    recovered: () => recovered,
  };
}

test("战役加载中断可带编队重载，地牢加载中断仍可保存和读取", async ({ page }) => {
  const campaign = await interruptUntilReload(page, "campaign");
  page.setDefaultTimeout(15_000);
  const dungeon = await interruptUntilReload(page, "dungeon-sandbox");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await page.getByTestId("embark-mode-radiant").click();
  await page.getByTestId("content-pack-weald").check();
  await page.getByTestId("embark-hero-next-1").click();
  await page.getByTestId("embark-skill-activity-btn-1").click();
  const party = page.getByTestId("embark-party-grid");
  const roster = await party.innerText();
  await click("前往出征准备");
  await expect(page.getByRole("button", { name: "保留编队并重新加载" })).toBeVisible();
  campaign.reconnect();
  await click("保留编队并重新加载");
  await expect(page.getByTestId("embark-mode-radiant")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("content-pack-weald")).toBeChecked();
  await expect(party).toHaveText(roster, { useInnerText: true });
  await click("前往出征准备");
  await click("抽取首趟任务");
  await page.locator("button[data-quest]").first().click();
  expect(campaign.recovered()).toBeGreaterThan(0);
  await click("进入地牢");
  await expect(page.getByRole("alert")).toContainText("地牢版图暂时无法显示");
  await click("保存进度");
  await expect(page.getByRole("status")).toContainText("已保存到本机快捷档 · 第 0 步");
  dungeon.reconnect();
  await page.reload();
  await click("存档管理");
  await click("读取快捷档");
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeEnabled();
  await expect(page.getByTestId("campaign-active-packs")).toContainText("Weald");
  expect(dungeon.recovered()).toBeGreaterThan(0);
});

test("首战脚本失败时可离线导出，重新导入后战斗和命令完整", async ({ page }) => {
  const battle = await interruptUntilReload(page, "battle-view");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await reachFirstBattle(page);
  await chooseManualInitiative(page);
  await click("进入房间战斗");
  await expect(page.getByRole("alert")).toContainText("战斗版图暂时无法显示");
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  const file = page.waitForEvent("download");
  await click("导出存档文件");
  const buffer = await readFile(await (await file).path());
  const exported = JSON.parse(buffer.toString("utf8"));
  expect(exported.snapshot.battle).toBeTruthy();
  expect(exported.commands.length).toBeGreaterThan(1);
  await expect(page.getByRole("region", { name: "任务存档" }).getByRole("status")).toContainText(
    "已发起存档文件下载",
  );
  await page.context().setOffline(false);
  battle.reconnect();
  await page.reload();
  await page.getByLabel("导入存档文件", { exact: true }).setInputFiles({
    name: "battle.json",
    mimeType: "application/json",
    buffer,
  });
  await expect(page.getByRole("button", { name: "开始战斗", exact: true })).toBeVisible();
  expect(battle.recovered()).toBeGreaterThan(0);
  await click("保存进度");
  await expect(page.getByRole("region", { name: "任务存档" }).getByRole("status")).toContainText(
    "已保存到本机快捷档",
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("ddbg.core-quest.save.v1")!),
  );
  expect(saved).toEqual(exported);
  await click("开始战斗");
  await expect(page.getByRole("button", { name: "抽取先攻", exact: true })).toBeEnabled();
});

test("读取快捷档时先打开存档位，版图就绪后仍保留名称和写入操作", async ({ page }) => {
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await page.goto("/?seed=15");
  for (const name of ["前往出征准备", "抽取首趟任务", "进入地牢", "抽取迫近威胁", "保存进度"]) {
    await click(name);
    if (name === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  await expect(status).toContainText("已保存到本机快捷档");
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/assets\/dungeon-sandbox-[\w-]+\.js$/, async (route) => {
    await gate;
    await route.continue();
  });
  const dialog = page.getByRole("dialog", { name: "本机存档位" });
  await page.reload();
  await click("存档管理");
  await click("读取快捷档");
  try {
    await expect(status).toContainText("已读取本机快捷档");
    await click("存档管理");
    await click("存档位");
    await dialog.getByLabel("战役名称").fill("守卫战前");
  } finally {
    release();
  }
  await expect(page.getByText("版图已就绪，完成存档操作后继续。")).toBeVisible();
  await expect(dialog.getByLabel("战役名称")).toHaveValue("守卫战前");
  await click("写入 1");
  await expect(dialog.getByText("守卫战前", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(page.getByRole("button", { name: "掷开局补给骰" })).toBeEnabled();
  await expect(status).toContainText("已保存到存档位 1 · 第 1 步");
});

test("压缩档可续玩，版图载入后文件菜单保持打开，损坏的文件不改变进度", async ({ page }) => {
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  const input = page.getByLabel("导入存档文件", { exact: true });
  await page.goto("/?seed=15");
  for (const name of ["前往出征准备", "抽取首趟任务", "进入地牢", "抽取迫近威胁", "保存进度"]) {
    await click(name);
    if (name === "抽取首趟任务") await page.locator("button[data-quest]").first().click();
  }
  await expect(status).toContainText("已保存到本机快捷档");
  const quick = await page.evaluate(() => localStorage.getItem("ddbg.core-quest.save.v1")!);
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  const download = page.waitForEvent("download");
  await click("导出压缩档 .gz");
  const file = await download;
  const buffer = await readFile(await file.path());
  expect(gunzipSync(buffer).toString("utf8")).toBe(quick);
  expect(file.suggestedFilename()).toMatch(/\.json\.gz$/);
  const imported = { name: file.suggestedFilename(), mimeType: "application/gzip", buffer };
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/assets\/dungeon-sandbox-[\w-]+\.js$/, async (route) => {
    await gate;
    await route.continue();
  });
  await page.reload();
  await input.setInputFiles(imported);
  try {
    await expect(status).toContainText("已读取存档文件");
    await page.getByRole("button", { name: "存档管理", exact: true }).click();
    await expect(page.getByText("正在加载地牢版图…")).toBeVisible();
  } finally {
    release();
  }
  // 先验证版图交接保留菜单。点击菜单外的游戏操作会收起，再次打开后验证损坏导入。
  const exportFile = page.getByRole("button", { name: "导出存档文件", exact: true });
  await expect(page.getByTestId("tabletop-view")).toBeVisible();
  await expect(exportFile).toBeVisible();
  await expect(page.getByRole("button", { name: "存档管理", exact: true })).toBeFocused();
  await click("掷开局补给骰");
  await expect(exportFile).toBeHidden();
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  await expect(exportFile).toBeVisible();
  await input.setInputFiles({ ...imported, buffer: buffer.subarray(0, -5) });
  await expect(status).toContainText("压缩存档不完整");
  await expect(page.getByTestId("dungeon-pending-choice")).toBeVisible();
  await click("保存进度");
  await expect(status).toContainText("已保存到本机快捷档 · 第 2 步");
});
