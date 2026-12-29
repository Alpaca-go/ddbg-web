import { expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import type { GameState } from "../../../../packages/engine/src/shared/core/command";
import type { BattleArea } from "../../../../packages/engine/src/shared/battle/battle";
import type { QuestStart } from "../../../../packages/data/src/shared/quest-save";
import { ssrTest } from "../helpers/ssr-test";

const test = ssrTest(import.meta.url);

const scenarios = [
  {
    questId: "quest:cove:p001",
    seed: 2,
    button: "取水样（2 行动）",
    marker: "coveSampleAreaA",
    command: "gatherCoveWaterSample",
  },
  {
    questId: "quest:cove:p005",
    seed: 2,
    button: "净化异界印记（弃置 1 枚药水）",
    marker: "coveRedStar",
    command: "purifyCoveEldritchSign",
  },
  {
    questId: "quest:cove:p014",
    seed: 2,
    button: "搜寻沉船（1 行动）",
    marker: "coveSearchArea",
    command: "coveShipwreckSearch",
  },
  {
    questId: "quest:cove:p015",
    seed: 2,
    button: "净化污染饰品（1 行动）",
    marker: "coveRedStar",
    command: "cleanseCoveTaintedTrinket",
  },
] as const satisfies readonly {
  questId: QuestStart["questId"];
  seed: number;
  button: string;
  marker: keyof BattleArea;
  command: string;
}[];

async function verifySpecialActions(page: Page, cases: readonly (typeof scenarios)[number][]) {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
  const saves = new Map<string, unknown>();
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
    const { readCoveSampleAction } = await load(
      `${engine}/src/cove/quests/p001-test-the-waters-sample.ts`,
    );
    const { readCovePurifySignAction } = await load(
      `${engine}/src/cove/quests/p005-purify-the-eldritch-signs-purify.ts`,
    );
    const { readCoveShipwreckSearchAction } = await load(
      `${engine}/src/cove/quests/p014-the-shipwrecks.ts`,
    );
    const { readCoveCleanseTaintedTrinketAction } = await load(
      `${engine}/src/cove/quests/p015-tainted-trinkets.ts`,
    );
    const readActions = {
      gatherCoveWaterSample: readCoveSampleAction,
      purifyCoveEldritchSign: readCovePurifySignAction,
      coveShipwreckSearch: readCoveShipwreckSearchAction,
      cleanseCoveTaintedTrinket: readCoveCleanseTaintedTrinketAction,
    };
    const { heroMovePathLimit } = await load(`${engine}/src/shared/battle/battle-hero-movement.ts`);
    const { applyCommand } = (await load(
      `${engine}/src/shared/core/command.ts`,
    )) as typeof import("../../../../packages/engine/src/shared/core/command");
    for (const scenario of cases) {
      const readAction = readActions[scenario.command];
      const start: QuestStart = {
        seed: scenario.seed,
        questId: scenario.questId,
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
      let before: GameState | undefined;
      const run = naturalQuest(start.seed, scenario.questId, true, taskSources, 4, {
        continueFrom: initial,
        ...(scenario.command === "cleanseCoveTaintedTrinket"
          ? { survival: true, emergencyHeal: true, radiantScouting: true, restThreshold: Infinity }
          : {}),
        heroAction(game) {
          const battle = game.battle;
          const turn = battle?.encounter?.turn;
          if (!battle || turn?.type !== "hero" || !readAction(game)) return undefined;
          const hero = battle.entities.find((entity) => entity.id === turn.actorId)!;
          const paths = new Map<string, string[]>([[hero.areaId, []]]);
          for (const [areaId, path] of paths) {
            const area = battle.areas.find((candidate) => candidate.id === areaId)!;
            if (area[scenario.marker] && path.length > 0) {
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
          if (readAction(game)?.disabledReason === null) {
            before = game;
            throw new Error("到达 SPECIAL 操作停点");
          }
        },
      });
      expect(
        before,
        `${scenario.questId}: ${run.stopReason ?? "未到目标房英雄回合"}`,
      ).toBeDefined();
      saves.set(scenario.questId, createQuestSave(start, run.commands, before!, taskSources));
    }
  } finally {
    await server.close();
  }

  for (const scenario of cases)
    await test.step(scenario.button, async () => {
      await page.goto("/");
      await page.evaluate(async (data) => {
        const path = "/src/dungeon-sandbox/save/quest-save-storage.ts";
        const { writeLocalQuestSave } = await import(/* @vite-ignore */ path);
        await writeLocalQuestSave(JSON.stringify(data));
      }, saves.get(scenario.questId));
      const loadButton = page.getByRole("button", { name: "读取本机存档", exact: true });
      await loadButton.click();
      await page.getByRole("tab", { name: "房间与任务", exact: true }).click();
      const action = page.getByRole("button", { name: scenario.button, exact: true });
      await expect(action).toBeEnabled();
      const readOutcome = () =>
        page.evaluate(async (type) => {
          const path = "/src/dungeon-sandbox/store.ts";
          const { useDungeonStore } = await import(/* @vite-ignore */ path);
          const { game, commands } = useDungeonStore.getState();
          return {
            samples: game.dungeon?.coveSampleWoundCount ?? 0,
            purifications: game.dungeon?.coveEldritchPurifiedCount ?? 0,
            potions: game.battle?.provisions?.filter((p: { face: string }) => p.face === "potion")
              .length,
            idols: game.dungeon?.coveShipwreckIdolCount ?? 0,
            gold: game.dungeon?.gold,
            cleansed: game.dungeon?.coveCleansedTrinketCount ?? 0,
            tainted: game.dungeon?.trinkets?.held.filter(
              (card: { tainted?: boolean }) => card.tainted,
            ).length,
            cursor: game.battle?.rngCursor,
            turn: game.battle?.encounter?.turn,
            commands: commands.filter((command: { type: string }) => command.type === type).length,
          };
        }, scenario.command);
      const before = await readOutcome();
      await action.click();
      await expect.poll(async () => (await readOutcome()).commands).toBe(1);
      const after = await readOutcome();
      if (scenario.command === "gatherCoveWaterSample") {
        expect(after.samples).toBe(before.samples + 1);
      } else if (scenario.command === "purifyCoveEldritchSign") {
        expect(after.purifications).toBe(before.purifications + 1);
        expect(after.potions).toBe(before.potions! - 1);
        expect(after.turn).toEqual(before.turn);
        await expect(action).toBeDisabled();
      } else if (scenario.command === "coveShipwreckSearch") {
        expect(after.cursor).toBeGreaterThan(before.cursor!);
        expect(after.turn).not.toEqual(before.turn);
      } else {
        expect(after.cleansed).toBe(before.cleansed + 1);
        expect(after.tainted).toBe(before.tainted! - 1);
        expect(after.turn).not.toEqual(before.turn);
      }
      await page.getByRole("button", { name: "保存进度", exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: "已保存" })).toBeVisible();
      await page.reload();
      await loadButton.click();
      await expect.poll(readOutcome).toEqual(after);
    });
}

test("Cove I 级任务取样与净化，刷新读档后保留一次操作", async ({ page }) => {
  await verifySpecialActions(page, [scenarios[0], scenarios[1]]);
});

test("Cove III 级任务搜寻沉船与净化饰品，刷新读档后保留一次操作", async ({ page }) => {
  await verifySpecialActions(page, [scenarios[2], scenarios[3]]);
});
