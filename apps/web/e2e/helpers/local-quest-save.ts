import { expect, type Page } from "@playwright/test";
import type { QuestSave } from "../../../../packages/data/src/shared/quest-save";
import type { DungeonState } from "../../../../packages/engine/src/shared/dungeon/dungeon";

export async function seedLocalQuestSave(page: Page, save: QuestSave) {
  await page.evaluate(async (json) => {
    const path = "/src/dungeon-sandbox/save/quest-save-storage.ts";
    const { writeLocalQuestSave } = await import(/* @vite-ignore */ path);
    await writeLocalQuestSave(json);
  }, JSON.stringify(save));
}

export async function readSavedDungeon(page: Page): Promise<DungeonState> {
  return page.evaluate(async () => {
    const path = "/src/dungeon-sandbox/save/quest-save-storage.ts";
    const { decodeLocalQuestSave, questSaveKey } = await import(/* @vite-ignore */ path);
    const raw = localStorage.getItem(questSaveKey);
    if (!raw) throw new Error("本机还没有任务存档");
    return JSON.parse(await decodeLocalQuestSave(raw)).snapshot.dungeon;
  });
}

function questStatus(page: Page) {
  return page.getByRole("region", { name: "任务存档" }).getByRole("status");
}

export async function waitForQuestFile(page: Page, step: number) {
  await expect(questStatus(page)).toContainText(`已读取存档文件 · 第 ${step} 步`, {
    timeout: 60_000,
  });
}

export async function saveQuestAndWait(page: Page) {
  const saveButton = page.getByRole("button", { name: "保存进度", exact: true });
  await saveButton.click();
  // 回村后首次保存也可能需要启动回放 Worker。以明确的快捷档写入完成提示为准。
  await expect(questStatus(page)).toContainText("已保存到本机快捷档", { timeout: 20_000 });
  await expect(saveButton).toBeEnabled();
}

// 首次读取还需加载战役和回放 Worker。先确认严格回放完成，再断言场景内容。
export async function loadQuestAndWait(page: Page) {
  await page.getByRole("button", { name: "存档管理", exact: true }).click();
  await expect(page.getByRole("button", { name: "读取快捷档", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "读取快捷档", exact: true }).click();
  await expect(questStatus(page)).toContainText("已读取本机快捷档", { timeout: 20_000 });
}
