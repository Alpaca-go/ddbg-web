import { establishInitialThreatIfShown } from "../helpers/initial-threat-setup";
import { expect, test } from "@playwright/test";

test("正式开局可选完整 Stygian 并以 0 金出征", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await page.getByTestId("embark-mode-stygian").click();
  await expect(page.getByTestId("embark-stygian-warning")).toContainText("17 张普通房间");
  await expect(page.getByTestId("embark-begin-btn")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await page.locator("button[data-quest]").first().click();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("tabletop-gold")).toHaveText("0");
});

test("首页：四人建队可开始任务，旧沙盒与桌面预览保留入口", async ({ page }) => {
  await page.goto("/");
  for (const [width, height] of [
    [1024, 768],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.getByTestId("embark-begin-btn")).toBeInViewport({ ratio: 1 });
    expect(await page.getByTestId("tabletop-gold").innerText()).toBe("—");
    await expect(page.getByTestId("tabletop-party")).toHaveCount(0);
    await expect(page.getByTestId("embark-party-grid")).toBeVisible();
    await expect(page.getByTestId("embark-party-roster")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    await expect(page.getByTestId("tabletop-action-dock")).toHaveCount(0);
  }
  await expect(page.getByTestId("tabletop-view")).toBeVisible();
  await expect(page.getByTestId("phase-crumb-questSetup")).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("heading", { name: "开局建队", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "调整技能与站位" }).click();
  const stance = page.getByRole("group", { name: "十字军换位" });
  await stance.getByRole("button", { name: /换到防御位/ }).press("Enter");
  await expect(page.getByTestId("embark-party-roster-portrait-0")).toHaveAccessibleName(
    "防御 · 十字军",
  );
  await stance.getByRole("button", { name: /换到进攻位/ }).click();
  await expect(page.getByTestId("embark-party-roster-portrait-0")).toHaveAccessibleName(
    "进攻 · 十字军",
  );
  for (let seat = 1; seat <= 4; seat++) {
    await expect(page.getByLabel(`席位 ${seat} 英雄`, { exact: true })).toBeVisible();
    await expect(page.getByTestId(`embark-hero-prev-${seat - 1}`)).toBeVisible();
    await expect(page.getByTestId(`embark-hero-next-${seat - 1}`)).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "打开战斗沙盒" })).toBeHidden();
  await page.getByText("练习与自由选关", { exact: true }).click();
  await page.getByRole("link", { name: "打开战斗沙盒" }).click();
  await expect(page).toHaveURL(/view=battle/);
  await expect(page.getByTestId("turn-status")).toHaveText("尚未开始", { timeout: 20000 });
  await page.goto("/");
  await expect(page.getByLabel("任务卡", { exact: true })).toHaveCount(0);
  // Radiant guarantees provision choices; the UI layout check must not depend on random Wild faces.
  await page.getByTestId("embark-mode-radiant").click();
  await page.getByRole("button", { name: "前往出征准备", exact: true }).click();
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
  for (const width of [1280, 1920]) {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 1080 });
    const layout = await page.getByTestId("tabletop-party").evaluate((party) => ({
      bottom: party.getBoundingClientRect().bottom,
      rows: [...party.querySelectorAll("button")].map((row) => row.getBoundingClientRect().bottom),
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    expect(layout.rows).toHaveLength(4);
    expect(layout.rows.every((bottom) => bottom <= layout.bottom)).toBe(true);
    expect(layout.overflow).toBe(false);
    await page.getByTestId("tabletop-hero-row-hero-0").click();
    await expect(page.getByTestId("tabletop-detail-hero")).toBeVisible();
    await expect(page.getByTestId("tabletop-detail")).toBeInViewport();
    await page.keyboard.press("Escape");
  }
  const hero = page.getByTestId("tabletop-hero-row-hero-0");
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
  await hero.click();
  await page.getByRole("button", { name: "关闭详情", exact: true }).click();
  await expect(hero).toBeFocused();
  await hero.click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("tabletop-detail")).toHaveCount(0);
  await expect(hero).toBeFocused();
  await page.getByRole("button", { name: "日志", exact: true }).click();
  await expect(page.getByRole("region", { name: "日志抽屉" })).toHaveText("暂无事件记录");
  await page.getByRole("button", { name: "日志", exact: true }).click();
  await expect(page.getByRole("heading", { name: "出征准备", exact: true })).toBeVisible();
  await expect(page.getByTestId("tabletop-party")).not.toContainText(/buff|protection|mark/);
  await expect(page.getByTestId("tabletop-gold")).toHaveText("—");
  await expect(page.getByTestId("tabletop-top-bar")).not.toContainText(/占位|8\/16|柴火 2/);
  await page.locator("button[data-quest]").first().click();
  const questName = await page.locator('button[data-quest][aria-pressed="true"]').innerText();
  await page.getByRole("button", { name: "进入地牢", exact: true }).click();
  await expect(page.getByTestId("tabletop-view")).toBeVisible();
  await expect(page.getByTestId("phase-crumb-expeditionPrep")).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByTestId("quest-card-readonly-name")).toHaveText(questName);
  await page.setViewportSize({ width: 1280, height: 800 });
  await establishInitialThreatIfShown(page);
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).click();
  const pending = page.getByTestId("dungeon-pending-choice");
  const heroChoice = pending.getByRole("heading", { name: /自选 1 颗|选择补给骰面/ });
  await expect(heroChoice).toBeVisible();
  const prompt = await heroChoice.innerText();
  const meter = pending.getByTestId("dungeon-provision-count");
  const count = await meter.innerText();
  await expect(pending.getByRole("button")).toHaveCount(5);
  const options = await pending.getByRole("button").allTextContents();
  await page.getByTestId("tabletop-hero-row-hero-0").click();
  for (const [width, height] of [
    [1280, 800],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    const pendingBox = await pending.boundingBox();
    const detail = page.getByTestId("tabletop-detail");
    const detailBox = await detail.boundingBox();
    expect(pendingBox!.x + pendingBox!.width).toBeLessThanOrEqual(detailBox!.x);
    expect(detailBox!.x + detailBox!.width).toBeLessThanOrEqual(width);
    await expect(pending).toBeInViewport();
    await expect(detail.getByRole("button", { name: "关闭详情", exact: true })).toBeInViewport();
    await detail.getByRole("button", { name: "技能与成长", exact: true }).click();
    expect(
      await detail
        .locator(".tt-detail__scroll")
        .evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBe(0);
  }
  await page.getByRole("button", { name: "关闭详情", exact: true }).click();
  await expect(heroChoice).toHaveText(prompt);
  await expect(meter).toHaveText(count);
  expect(await pending.getByRole("button").allTextContents()).toEqual(options);
  await page.goto("/?view=tabletop");
  await expect(page.getByTestId("tabletop-view")).toBeVisible();
});
