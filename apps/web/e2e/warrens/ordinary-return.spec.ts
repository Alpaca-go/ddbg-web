import { expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import type { Command, GameState } from "../../../../packages/engine/src/shared/core/command";
import type { QuestStart } from "../../../../packages/data/src/shared/quest-save";
import {
  loadQuestAndWait,
  readSavedDungeon,
  saveQuestAndWait,
  seedLocalQuestSave,
} from "../helpers/local-quest-save";
import { ssrTest } from "../helpers/ssr-test";

const test = ssrTest(import.meta.url);
const storePath = "/src/dungeon-sandbox/store.ts";

test("村庄抽选 Warrens 普通任务，清理巢穴并回村重载 XP", async ({ page }) => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
  try {
    const load = (path: string) =>
      server.ssrLoadModule(fileURLToPath(new URL(path, import.meta.url)));
    const { taskSources } = await load("../../src/dungeon-sandbox/task-sources.ts");
    const engine = "../../../../packages/engine";
    const { naturalParty, naturalQuest } = (await load(
      `${engine}/tests/helpers/natural-quest.ts`,
    )) as typeof import("../../../../packages/engine/tests/helpers/natural-quest");
    const { createCampaignQuest } = await load(`${engine}/src/shared/hamlet/campaign-entry.ts`);
    const { createCompactQuestSave } = await load(`${engine}/src/shared/quest/quest-save.ts`);
    const { applyCommand } = (await load(
      `${engine}/src/shared/core/command.ts`,
    )) as typeof import("../../../../packages/engine/src/shared/core/command");
    const { prepareHamlet } = await load(
      `${engine}/tests/helpers/weald-face-the-threat-natural-prefix.ts`,
    );
    const start: QuestStart = {
      seed: 3,
      questId: "quest:p001",
      mode: "radiant",
      contentPacks: ["core", "warrens"],
      party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      bossEdgeRooms: true,
      stygianRoomRules: "full",
    };
    const initial = createCampaignQuest(
      start.seed,
      start.questId,
      start.mode,
      start.party,
      taskSources,
      start.contentPacks,
    );
    const threat: Command = { type: "establishImminentThreat" };
    const first = naturalQuest(start.seed, start.questId, false, taskSources, 4, {
      continueFrom: applyCommand(initial, threat).state,
    });
    const log = [threat, ...first.commands];
    const village = prepareHamlet(first.state, log, { handleDeaths: true, skillFallback: true });
    const before = createCompactQuestSave(start, log, village, taskSources);
    await page.goto("/?seed=1");
    await seedLocalQuestSave(page, before);
    await loadQuestAndWait(page);
    await page.getByTestId("offer-next-quest").click();
    await page.getByRole("button", { name: "Warrens：从 Warrens 任务堆抽 2 张" }).click();
    const quest = page.getByRole("button", { name: "Disarm Them", exact: true });
    await expect(quest).toBeVisible();
    await quest.click();
    await page.getByRole("button", { name: "确认出征", exact: true }).click();

    const embarked: GameState = await page.evaluate(async (path) => {
      const { useDungeonStore } = await import(/* @vite-ignore */ path);
      return useDungeonStore.getState().game;
    }, storePath);
    expect(embarked.dungeon?.questDistribution?.questId).toBe("quest:warrens:p005");
    expect(embarked.dungeon?.monsterPool?.location).toBe("warrens");

    // 用同一份公开命令驱动长战斗，浏览器仍通过自己的 store 校验并记录每条命令。
    const run = naturalQuest(start.seed, "quest:warrens:p005", true, taskSources, 4, {
      continueFrom: embarked,
      survival: true,
      emergencyHeal: true,
      handleDeaths: true,
      radiantScouting: true,
      allTrinkets: true,
      bossEdgeRooms: true,
    });
    expect(run.stopReason).toBeNull();
    const exit = run.commands.findIndex((command) => command.type === "leaveDungeon");
    expect(exit).toBeGreaterThan(0);
    const refused = await page.evaluate(
      async ({ path, commands }) => {
        const { useDungeonStore } = await import(/* @vite-ignore */ path);
        for (const command of commands) {
          useDungeonStore.getState().dispatch(command);
          const error = useDungeonStore
            .getState()
            .events.find((event: { type: string }) => event.type === "commandRefused");
          if (error) return `${command.type}: ${error.message}`;
        }
        return null;
      },
      { path: storePath, commands: run.commands.slice(0, exit) },
    );
    expect(refused).toBeNull();

    await page.getByRole("button", { name: "离开地牢", exact: true }).click();
    await page.getByRole("button", { name: "全员同意离开", exact: true }).click();
    await page.getByRole("button", { name: "核对本次任务收益" }).click();
    const begin = page.getByRole("button", { name: "开始回村结算", exact: true });
    if (await begin.count()) await begin.click();
    await page.getByRole("button", { name: "兑换剩余补给并完成回村" }).click();
    await expect(page.getByTestId("dungeon-quest-summary")).toContainText("已发 1 XP");
    await saveQuestAndWait(page);
    const saved = await readSavedDungeon(page);
    expect(saved.questSummary).toMatchObject({
      questId: "quest:warrens:p005",
      xpPerHero: 1,
      awarded: true,
    });
    await page.reload();
    await loadQuestAndWait(page);
    await expect(page.getByTestId("dungeon-quest-summary")).toContainText("已发 1 XP");
  } finally {
    await server.close();
  }
});
