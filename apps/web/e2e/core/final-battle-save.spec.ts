import { chooseManualInitiative } from "../helpers/first-battle";
import { expect } from "@playwright/test";
import { loadQuestAndWait, saveQuestAndWait } from "../helpers/local-quest-save";
import { ssrTest } from "../helpers/ssr-test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const test = ssrTest(import.meta.url);

function createFixtureServer() {
  return createServer({
    configFile: fileURLToPath(new URL("../../vite.config.ts", import.meta.url)),
    configLoader: "runner",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true },
  });
}

test("自然最暗路线存档：真实停止点或最终战首形态可读取与重存", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const server = await createFixtureServer();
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
      // 固定路线打输时验证真实停点，不能换种子制造最终战胜利。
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
  const restoreBattle = async () => {
    await loadQuestAndWait(page);
    await expect(page.getByRole("region", { name: "区域板" })).toBeVisible();
  };
  await restoreBattle();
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
    await saveQuestAndWait(page);
    await page.reload();
    await restoreBattle();
    expect(await readStop()).toEqual(before);
    expect(errors).toEqual([]);
    return;
  }
  await expect(page.getByRole("button", { name: "开始战斗", exact: true })).toBeVisible();
  await chooseManualInitiative(page);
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
  await saveQuestAndWait(page);
  await page.reload();
  await restoreBattle();
  await expect(page.getByRole("button", { name: "开始战斗", exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("四包长档两次交接均替换回合轨，胜利后仍可搜索首幕战斗", async ({ page }) => {
  test.setTimeout(180_000);
  const server = await createFixtureServer();
  let saves: string[];
  try {
    const { finalBattleSaves } = await server.ssrLoadModule(
      fileURLToPath(
        new URL("../../tests/dungeon-sandbox/campaign/final-saves.ts", import.meta.url),
      ),
    );
    saves = finalBattleSaves();
  } finally {
    await server.close();
  }
  expect(saves).toHaveLength(4);
  await page.setViewportSize({ width: 1024, height: 640 });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const [index, save] of saves.entries()) {
    await page.goto("/");
    await page.getByLabel("导入存档文件", { exact: true }).setInputFiles({
      name: "final.json",
      mimeType: "application/json",
      buffer: Buffer.from(save),
    });
    const initiative = page.getByTestId("tabletop-initiative");
    await expect(initiative).toBeVisible({ timeout: 30_000 });
    await expect(initiative.getByLabel("回合轨")).toHaveCount(0);
    const dock = page.getByTestId("tabletop-action-dock");
    if (index === 0) {
      const ranks = page.getByRole("group", { name: "角色与详情" });
      const pieces = ranks.getByRole("button", { name: /查看 .*Absolute Nothingness 详情/ });
      await expect(pieces).toHaveCount(3);
      await expect(ranks).not.toContainText("999");
      await pieces.first().click();
      const detail = page.getByTestId("tabletop-detail-monster");
      await expect(detail).toContainText("占 1 格");
      await expect(detail).toContainText("没有先攻");
      await expect(detail).not.toContainText("999");
      await expect(detail.getByRole("button", { name: /放大/ })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(pieces.first()).toBeFocused();
    } else if (index < 3) {
      await expect(initiative).toContainText(`已击败 ${index} / 3 个形态`);
      const next = dock.getByRole("button", { name: "部署并迎战下一形态" });
      await expect(next).toBeInViewport({ ratio: 1 });
      await chooseManualInitiative(page);
      await next.click();
      await expect(button("抽取先攻")).toBeEnabled();
      await expect(initiative).toContainText("第 1 轮");
      await expect(initiative.getByLabel("回合轨")).toHaveCount(0);
    } else {
      await expect(dock.getByRole("button", { name: "确认最终战胜利" })).toBeInViewport({
        ratio: 1,
      });
      await button("确认最终战胜利").click();
    }
  }
  await expect(page.getByTestId("campaign-victory")).toContainText(/致胜一击.*Chop.*18 点伤害/);
  await button("战役日志").click();
  const log = page.getByRole("region", { name: "日志抽屉" });
  await log.getByRole("searchbox").fill("Brigand Pounder");
  await expect(log).toContainText("尚未搜索更早的记录");
  await button("加载整局记录").click();
  await expect(log).toContainText(/第 1 步 · 迫近威胁 · Brigand Pounder/, { timeout: 30_000 });
  await expect(button("返回近期记录")).toBeFocused();
  await button("返回近期记录").click();
  await expect(log).toContainText("尚未搜索更早的记录");
  await page.keyboard.press("Escape");
  await expect(button("战役日志")).toBeFocused();
  await expect(page.getByTestId("campaign-victory")).toContainText("第 3063 步");
});
