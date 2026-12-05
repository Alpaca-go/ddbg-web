import { expect } from "@playwright/test";
import { ssrTest } from "../helpers/ssr-test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const test = ssrTest(import.meta.url);

test("自然最暗路线存档：真实停止点或最终战首形态可读取与重存", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const server = await createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
  let save: unknown;
  let defeated = false;
  try {
    const load = (relative: string) =>
      server.ssrLoadModule(fileURLToPath(new URL(relative, import.meta.url)));
    const { taskSources } = await load("../../src/dungeon-sandbox/task-sources.ts");
    const { naturalFinalBattle } = await load(
      "../../../../packages/engine/tests/helpers/natural-final-battle.ts",
    );
    const { naturalParty } = await load(
      "../../../../packages/engine/tests/helpers/natural-quest.ts",
    );
    const { createQuestSave } = await load(
      "../../../../packages/engine/src/shared/quest/quest-save.ts",
    );
    let deployed: unknown;
    let count = 0,
      prefix = 0;
    const observedCommands: { type: string }[] = [];
    let observed: unknown;
    let run;
    try {
      run = naturalFinalBattle(3279, taskSources, {
        through: "deployed",
        observe(state: unknown, command: { type: string }) {
          observed = state;
          observedCommands.push(command);
          count++;
          if (command.type === "deployFinalBattleForm") {
            deployed = state;
            prefix = count;
          }
        },
      });
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "battle halted: heroesDefeated")
        throw error;
      // R-190 / R-218：固定路线打输时验证真实停点，不能换种子制造最终战胜利。
      defeated = true;
      save = createQuestSave(
        {
          seed: 3279,
          questId: "quest:p018",
          mode: "radiant",
          party: naturalParty,
          bossEdgeRooms: true,
        },
        observedCommands,
        observed,
        taskSources,
      );
    }
    if (!defeated) {
      expect(deployed).toBeDefined();
      save = createQuestSave(
        {
          seed: 3279,
          questId: "quest:p018",
          mode: "radiant",
          party: naturalParty,
          bossEdgeRooms: true,
        },
        run.commands.slice(0, prefix),
        deployed,
        taskSources,
      );
    }
  } finally {
    await server.close();
  }
  await page.goto("/");
  await page.evaluate(async (save) => {
    const path = "/src/dungeon-sandbox/save/quest-save-storage.ts";
    const { writeLocalQuestSave } = await import(/* @vite-ignore */ path);
    await writeLocalQuestSave(JSON.stringify(save));
  }, save);
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByRole("region", { name: "区域板" })).toBeVisible();
  if (defeated) {
    const readStop = () =>
      page.evaluate(async () => {
        const path = "/src/dungeon-sandbox/store.ts";
        const { useDungeonStore } = await import(/* @vite-ignore */ path);
        const { game, commands } = useDungeonStore.getState();
        return {
          turn: game.battle.encounter.turn,
          commands: commands.length,
          seed: game.seed,
          cursor: game.battle.rngCursor,
        };
      });
    const before = await readStop();
    expect(before.turn).toMatchObject({ type: "halted", reason: "heroesDefeated" });
    await page.getByRole("button", { name: "保存进度", exact: true }).click();
    await expect(page.getByText("已保存到本机，可刷新后读取继续。", { exact: true })).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
    await expect(page.getByRole("region", { name: "区域板" })).toBeVisible();
    expect(await readStop()).toEqual(before);
    expect(errors).toEqual([]);
    return;
  }
  await expect(page.getByRole("button", { name: "开始战斗", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "开始战斗", exact: true }).click();
  const result = await page.evaluate(async () => {
    const path = "/src/dungeon-sandbox/store.ts";
    const { useDungeonStore } = await import(/* @vite-ignore */ path);
    const { game, commands, events } = useDungeonStore.getState();
    return {
      turn: game.battle.encounter.turn.type,
      deckSize: game.battle.encounter.deck.length,
      last: commands.at(-1).type,
      refused: events.filter((e: { type: string }) => e.type === "commandRefused"),
    };
  });
  expect(result).toEqual({
    turn: "awaitingInitiative",
    deckSize: 8,
    last: "startBattle",
    refused: [],
  });
  await page.getByRole("button", { name: "保存进度", exact: true }).click();
  await expect(page.getByText("已保存到本机，可刷新后读取继续。", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "读取本机存档", exact: true }).click();
  await expect(page.getByRole("region", { name: "区域板" })).toBeVisible();
  await expect(page.getByRole("button", { name: "开始战斗", exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
