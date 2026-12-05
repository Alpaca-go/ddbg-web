import { expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import type { GameState } from "../../../../packages/engine/src/shared/core/command";
import type { QuestStart } from "../../../../packages/data/src/shared/quest-save";
import { ssrTest } from "../core/ssr-test";

const test = ssrTest(import.meta.url);

test("Cove 目标房取水样，刷新读档后保留一次结算", async ({ page }) => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
  let save: unknown;
  try {
    const load = (path: string) =>
      server.ssrLoadModule(fileURLToPath(new URL(path, import.meta.url)));
    const { taskSources } = await load("../../src/dungeon-sandbox/task-sources.ts");
    const engine = "../../../../packages/engine";
    const { naturalParty, naturalQuest } = (await load(
      `${engine}/tests/helpers/natural-quest.ts`,
    )) as typeof import("../../../../packages/engine/tests/helpers/natural-quest");
    const { createCoreDungeonQuest } = await load(
      `${engine}/src/shared/dungeon/dungeon-quest-entry.ts`,
    );
    const { createQuestSave } = await load(`${engine}/src/shared/quest/quest-save.ts`);
    const { readCoveSampleAction } = await load(`${engine}/src/cove/quests/water-sample.ts`);
    const { heroMovePathLimit } = await load(`${engine}/src/shared/battle/battle-hero-movement.ts`);
    const { applyCommand } = (await load(
      `${engine}/src/shared/core/command.ts`,
    )) as typeof import("../../../../packages/engine/src/shared/core/command");
    const start: QuestStart = {
      seed: 2,
      questId: "quest:cove:p001",
      mode: "radiant",
      contentPacks: ["core", "cove"],
      party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      bossEdgeRooms: true,
      stygianRoomRules: "full",
      skillLightBeforeCrit: true,
    };
    const initial = createCoreDungeonQuest(
      start.seed,
      start.questId,
      start.mode,
      start.party,
      taskSources,
      true,
      "full",
      start.contentPacks,
    );
    let before: { game: GameState; commandCount: number } | undefined;
    let commandCount = 0;
    const run = naturalQuest(start.seed, "quest:cove:p001", true, taskSources, 4, {
      continueFrom: initial,
      heroAction(game) {
        const battle = game.battle;
        const turn = battle?.encounter?.turn;
        if (!battle || turn?.type !== "hero" || !readCoveSampleAction(game)) return undefined;
        const hero = battle.entities.find((entity) => entity.id === turn.actorId)!;
        const paths = new Map<string, string[]>([[hero.areaId, []]]);
        for (const [areaId, path] of paths) {
          const area = battle.areas.find((candidate) => candidate.id === areaId)!;
          if (area.coveSampleAreaA && path.length > 0) {
            const move = { type: "moveHero", actorId: hero.id, path } as const;
            if (!applyCommand(game, move).events.some((event) => event.type === "commandRefused"))
              return move;
          }
          if (path.length >= heroMovePathLimit(game, hero.id)) continue;
          for (const adjacent of area.adjacent)
            if (!paths.has(adjacent)) paths.set(adjacent, [...path, adjacent]);
        }
        return undefined;
      },
      observe(game) {
        commandCount++;
        if (readCoveSampleAction(game)?.disabledReason === null) {
          before = { game, commandCount };
          throw new Error("到达取水样停点");
        }
      },
    });
    expect(before, run.stopReason ?? undefined).toBeDefined();
    save = createQuestSave(
      start,
      run.commands.slice(0, before!.commandCount),
      before!.game,
      taskSources,
    );
  } finally {
    await server.close();
  }

  await page.goto("/");
  await page.evaluate(async (data) => {
    const path = "/src/dungeon-sandbox/quest-save-storage.ts";
    const { writeLocalQuestSave } = await import(/* @vite-ignore */ path);
    await writeLocalQuestSave(JSON.stringify(data));
  }, save);
  const loadButton = page.getByRole("button", { name: "读取本机存档", exact: true });
  await loadButton.click();
  await page.getByRole("tab", { name: "战利品", exact: true }).click();
  const sample = page.getByRole("button", { name: "取水样（2 行动）", exact: true });
  await expect(sample).toBeEnabled();
  await sample.click();

  const readSample = () =>
    page.evaluate(async () => {
      const path = "/src/dungeon-sandbox/store.ts";
      const { useDungeonStore } = await import(/* @vite-ignore */ path);
      const { game, commands } = useDungeonStore.getState();
      return {
        samples: game.dungeon?.coveSampleWoundCount,
        commands: commands.filter(
          (command: { type: string }) => command.type === "gatherCoveWaterSample",
        ).length,
      };
    });
  await expect.poll(readSample).toEqual({ samples: 1, commands: 1 });
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "已保存" })).toBeVisible();
  await page.reload();
  await loadButton.click();
  await expect.poll(readSample).toEqual({ samples: 1, commands: 1 });
});
