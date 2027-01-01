import { establishInitialThreatIfShown } from "./initial-threat-setup";
import { expect, type Page } from "@playwright/test";

export async function reachFirstBattle(page: Page) {
  // 固定任务和初始随机游标，用同一场战斗核对版图。
  await page.goto("/?view=quest-sandbox");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.getByTestId("embark-mode-radiant").click();
  await click("前往出征准备");
  await expect(page.getByLabel("战役随机种子", { exact: true })).toHaveValue("1", {
    timeout: 20_000,
  });
  await click("进入地牢");
  await establishInitialThreatIfShown(page);
  await click("掷开局补给骰");
  const choice = page.getByTestId("dungeon-pending-choice");
  for (let step = 0; step < 100; step++) {
    // 等整批骰子揭晓后再判断有哪些可用动作，避免把等待中的桌面当成流程停点。
    await expect(page.getByTestId("dice-tray")).toBeHidden({ timeout: 15000 });
    if (await page.getByRole("button", { name: "查看战场部署", exact: true }).count()) break;
    if (await choice.count()) {
      const confirm = choice.getByRole("button", { name: /^确认前往 / });
      const dice = page.getByTestId("dungeon-rolls").getByRole("button");
      const equip = choice.getByRole("button", { name: /^.+ 装备 / });
      if (await confirm.count()) await confirm.click();
      else if (await dice.count()) await dice.first().click();
      else if (await equip.count()) await equip.first().click();
      else await choice.getByRole("button").first().click();
      continue;
    }
    let advanced = false;
    for (const name of [
      "选择下一段探索",
      "查看唯一路线风险",
      "掷探索骰并开始结算",
      "抽房间牌并匹配战斗板块",
      "抽取怪物并记录部署",
      "结算当前奇物",
      "投掷奇物房守卫骰",
      "确认奇物房守卫（无需掷骰）",
      "结算暗房",
      "结算陷阱房",
    ]) {
      const button = page.getByRole("button", { name, exact: true });
      if ((await button.count()) && (await button.isEnabled())) {
        await button.click();
        advanced = true;
        break;
      }
    }
    if (!advanced) throw new Error(await page.getByTestId("tabletop-formal-center").innerText());
  }
  await expect(page.getByRole("button", { name: "查看战场部署", exact: true })).toBeVisible();
}

/** 这些用例逐张核对手动抽牌和即时结算，显式切回桌游模式。 */
export async function chooseManualInitiative(page: Page) {
  await page.getByRole("button", { name: /^战役概览/ }).click();
  const modal = page.getByRole("dialog", { name: "战役概览" });
  const toggle = modal.getByRole("checkbox", { name: "自动顺序与回合确认" });
  await toggle.uncheck();
  await expect(toggle).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
}
