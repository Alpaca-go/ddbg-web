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

export async function saveQuestAndWait(page: Page) {
  const saveButton = page.getByRole("button", { name: "保存进度", exact: true });
  await saveButton.click();
  await expect(saveButton).toBeEnabled();
  await expect(page.getByRole("status").filter({ hasText: "已保存到本机" })).toBeVisible();
}

// 首次读取还需加载战役和回放 Worker。先确认严格回放完成，再断言场景内容。
export async function loadQuestAndWait(page: Page) {
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  const status = page.getByRole("region", { name: "任务存档" }).getByRole("status");
  await expect(status).toContainText("已读取本机快捷档", { timeout: 20000 });
}
