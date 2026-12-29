import { expect, it, vi } from "vitest";
const { catalog } = vi.hoisted(() => ({
  catalog: async (id: string) => {
    const { battleDataPlugin } = await import("../../battle-data-plugin");
    const load = battleDataPlugin().load as (id: string) => string;
    return JSON.parse(load(`\0virtual:${id}`).slice("export const battleData = ".length, -1));
  },
}));
vi.mock("virtual:battle-data", async () => ({ battleData: await catalog("battle-data") }));
vi.mock("virtual:quest-battle-data", async () => ({
  battleData: await catalog("quest-battle-data"),
}));
vi.mock("virtual:quest-battle-data-v1", async () => ({
  battleData: await catalog("quest-battle-data-v1"),
}));
vi.mock("virtual:quest-battle-data-v2", async () => ({
  battleData: await catalog("quest-battle-data-v2"),
}));

import {
  applyCommand,
  createCampaignQuest,
  createCompactQuestSave,
  createQuestSave,
  drawInitialQuestOffers,
  loadQuestSave,
  type Command,
  type GameState,
} from "@ddbg/engine";
import type { BasicQuestId } from "../../../../packages/data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../packages/data/src/shared/quest-save";
import {
  naturalParty,
  naturalQuest,
} from "../../../../packages/engine/tests/helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE } from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-seed-scan";
import { resolveBattleRoomTileId } from "../battle/resolve-battle-room-tile-id";
import { taskSources } from "./task-sources";
import { campaignCommand } from "./campaign-command";

const packs = ["core", "cove"] as const;
const drawMode = "hamlet-quest-draw:cove-two";
const questOrder = [
  "quest:p019",
  "quest:cove:p003",
  "quest:cove:p002",
  "quest:cove:p004",
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p007",
  "quest:cove:p006",
  "quest:cove:p010",
] as const;

function pickQuest(offers: readonly string[]) {
  return questOrder.find((id) => offers.includes(id)) ?? (offers[0]! as BasicQuestId);
}

it(
  "Web 正式 taskSources 跑通 Cove Act I→II（击败 Drowned Crew I、部署 Siren II 与严格读档）",
  () => replayCampaign("siren"),
  60_000,
);

it(
  "海湾第一幕开局至 Deep Horrors II：击杀补抽的 Uca Major，第四轮撤退后读档并回村",
  () => replayCampaign("deepHorrors"),
  60_000,
);

function replayCampaign(branch: "siren" | "deepHorrors") {
  const seed = 98;
  const start: QuestStart = {
    seed,
    questId: pickQuest(drawInitialQuestOffers(seed, packs, drawMode).offers),
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    initialQuestDrawMode: drawMode,
    bossEdgeRooms: true,
    stygianRoomRules: "full",
  };
  let game = createCampaignQuest(
    seed,
    start.questId,
    start.mode,
    start.party,
    taskSources,
    packs,
    drawMode,
  );
  const opened = game;
  const commands: Command[] = [];
  const hamlet = WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE;
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    commands.push(command);
    game = result.state;
  };
  const reload = (state: GameState, log: readonly Command[]) => {
    const save = createQuestSave(start, log, state, taskSources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
    expect(restored.game).toEqual(state);
    expect(restored.commands).toEqual(log);
    return restored.game;
  };
  const embark = () => {
    game = normalizeSkillSlots(game, commands);
    step({ type: "offerNextQuest" });
    const pending = game.dungeon!.pending!;
    if (pending.id.startsWith("hamlet-quest-draw:"))
      step({ type: "resolveChoice", choiceId: pending.id, optionId: drawMode });
    const offer = game.dungeon!.pending!;
    step({
      type: "resolveChoice",
      choiceId: offer.id,
      optionId: pickQuest(offer.options.map((option) => option.id)),
      bossEdgeRooms: true,
    });
  };

  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    chainCrowding: true,
  });
  expect(game.dungeon?.activeBossThreatScriptId).toBe("boss:cove:drowned-crew:1");

  for (const level of [1, 2]) {
    for (let trip = 1; trip <= 3; trip++) {
      const quest = game.dungeon!.questDistribution!.questId as BasicQuestId;
      if (branch === "deepHorrors" && level === 2 && trip === 2) {
        expect(quest).toBe("quest:cove:p008");
        return verifyDeepHorrorsReturn(start, opened, commands);
      }
      const finalTrip = level === 2 && trip === 3;
      let deployment: { state: GameState; commands: number } | undefined;
      let tripCommands = 0;
      const run = naturalQuest(seed, quest, true, taskSources, 4, {
        continueFrom: game,
        survival: true,
        emergencyHeal: true,
        handleDeaths: true,
        preferStagecoachRevival: true,
        radiantScouting: true,
        restThreshold: 5,
        // 默认策略在当前目录下会抽到 Shambler II。固定一项公开行动，
        // 保持此用例覆盖真实 Siren II 部署和两种存档的严格回放。
        heroAction(state) {
          const encounter = state.battle?.encounter;
          const turn = encounter?.turn;
          if (
            level === 1 &&
            trip === 3 &&
            encounter?.round === 2 &&
            turn?.type === "hero" &&
            turn.actorId === "hero-3" &&
            turn.actions === 2 &&
            state.battle?.entities.some((e) => e.id === "boss:drowned-crew:1" && !e.dead)
          ) {
            return { type: "changeStance", actorId: turn.actorId, direction: "backward" };
          }
          return useCombatProvisions(state);
        },
        coveShanties: "stance-tie",
        allTrinkets: true,
        ...(trip < 3 ? { exitAfterBattles: 1 } : {}),
        ...(finalTrip
          ? {
              observe(state: GameState, command: Command) {
                tripCommands++;
                if (command.type === "deploySiren") deployment = { state, commands: tripCommands };
              },
            }
          : {}),
      });
      if (finalTrip) {
        expect(deployment, run.stopReason ?? undefined).toBeDefined();
        const log = [...commands, ...run.commands.slice(0, deployment!.commands)];
        const restored = reload(deployment!.state, log);
        const compact = createCompactQuestSave(start, log, deployment!.state, taskSources);
        const resumed = loadQuestSave(JSON.parse(JSON.stringify(compact)), taskSources);
        expect(resumed.commands).toEqual(log);
        expect(resumed.game).toEqual(restored);
        expect(restored.dungeon).toMatchObject({
          campaignLevel: 2,
          activeBossThreatScriptId: "boss:cove:siren:2",
          defeatedCoveBossIdentities: ["drownedCrew"],
        });
        expect(restored.battle?.entities).toContainEqual(
          expect.objectContaining({ id: "boss:siren:2", dead: false }),
        );
        expect(resolveBattleRoomTileId(restored, restored.battle?.roomName)).toBe(
          "room_tile:cove:10",
        );
        return;
      }
      expect(run.stopReason).toBeNull();
      commands.push(...run.commands);
      game = prepareHamlet(run.state, commands, hamlet);
      if (trip < 3) embark();
    }
    expect(game.dungeon?.bossQuestVictory).toBe(true);
    step({ type: "advanceRuinsAct" });
    game = reload(game, commands);
    expect(game.dungeon?.campaignLevel).toBe(2);
    game = prepareHamletDay(game, commands, hamlet);
    embark();
  }
  throw new Error("未进入预期的第二幕任务");
}

/** 从同一次正式抽选分出另一条路线。每一步都由引擎执行，不改房间、牌堆或战斗实体。 */
function verifyDeepHorrorsReturn(
  start: QuestStart,
  initial: GameState,
  prefix: readonly Command[],
) {
  let game = initial;
  const commands: Command[] = [];
  const step = (decision: Command) => {
    const command = campaignCommand(game, decision);
    const result = applyCommand(game, command);
    const refused = result.events.find((e) => e.type === "commandRefused");
    if (refused) throw new Error(`第${commands.length + 1}步 ${command.type}：${refused.message}`);
    commands.push(command);
    game = result.state;
  };
  // 公共测试策略给出玩家决定，从第一步起使用与页面相同的战役命令选项。
  for (const c of prefix) step(c);
  const choose = (optionId: string) => {
    const choice = game.dungeon!.pending!;
    expect(
      choice.options.some((o) => o.id === optionId),
      choice.id,
    ).toBe(true);
    step({ type: "resolveChoice", choiceId: choice.id, optionId });
  };

  step({ type: "rollDungeonProvisions" });
  for (const face of ["bandage", "potion", "tool", "torch", "bandage", "tool"]) choose(face);
  step({ type: "beginDungeonExploration" });
  choose("G");
  step({ type: "rollDungeonExploration" });
  choose("hero-0:1");
  choose("suffer");
  choose("hero-3:1");
  choose("reroll");
  choose("hero-3:1");
  choose("use:dungeon-starting-provision:ranged:1");
  step({ type: "resolveDungeonCurio" });
  choose("hero-2:1");
  choose("draw");
  step({ type: "resolveDungeonCurio" });
  choose("hero-1:1");
  choose("accept");
  step({ type: "resolveDungeonRoom" });
  step({ type: "setDungeonStances", heroIds: ["hero-0", "hero-1", "hero-2", "hero-3"] });

  // 海湾 08 号房。先穿过海水，再集中攻击从地点牌堆补抽的那只。
  const actions: Record<string, string[]> = {
    "hero-0": ["H", "G", "Holy Lance", "Smite", "Smite", "Zealous Accusation"],
    "hero-1": ["H", "E", "H", "Iron Swan", "E", "Iron Swan"],
    "hero-2": ["J", "Pistol Shot", "H", "Pistol Shot", "E", "Pistol Shot"],
    "hero-3": ["J", "forward", "G", "Judgement"],
  };
  const forced = "quest-exception:cove:uca-major:0";
  const drawn = "monster-deck:cove:p018";
  let retreat: GameState | undefined;
  const run = naturalQuest(start.seed, "quest:cove:p008", true, taskSources, 4, {
    continueFrom: game,
    survival: true,
    emergencyHeal: true,
    handleDeaths: true,
    preferStagecoachRevival: true,
    radiantScouting: true,
    restThreshold: 5,
    coveShanties: "stance-tie",
    allTrinkets: true,
    exitAfterBattles: 1,
    heroAction(state) {
      const battle = state.battle!;
      const turn = battle.encounter!.turn;
      if (turn.type !== "hero") throw new Error("非英雄回合");
      const actorId = turn.actorId;
      const action = actions[actorId]?.shift();
      if (!action) return useCombatProvisions(state);
      if (action === "forward") return { type: "changeStance", actorId, direction: "forward" };
      if (action.length === 1) return { type: "moveHero", actorId, path: [action] };
      const actor = battle.entities.find((e) => e.id === actorId)!;
      const skill = battle.skills.find(
        (s) => "name" in s && s.name === action && actor.skillIds.includes(s.id),
      );
      if (!skill) throw new Error("缺少已装备技能 " + action);
      return { type: "playHeroSkill", actorId, skillId: skill.id, targetId: drawn, face: "front" };
    },
    observe(state, command) {
      if (command.type === "startDungeonBattle") {
        expect(state.dungeon!.roomCards!.active!.cardId).toBe("room:cove:08");
        expect(
          state
            .battle!.entities.filter((e) => e.side === "monster")
            .map((e) => [e.id, e.monsterCardId, e.dead]),
        ).toEqual([
          [forced, "monster_large:cove:p001", false],
          [drawn, "monster_large:cove:p001", false],
        ]);
      }
      if (state.battle?.encounter?.turn.type === "finished") {
        retreat = state;
      }
    },
  });
  expect(run.stopReason).toBeNull();
  expect(retreat?.battle?.encounter).toMatchObject({
    round: 4,
    turn: { type: "finished", outcome: "retreat" },
  });
  expect(retreat!.battle!.entities.find((e) => e.id === drawn)?.dead).toBe(true);
  expect(retreat!.battle!.entities.find((e) => e.id === forced)?.dead).toBe(false);
  const stop = run.commands.findIndex((c) => c.type === "finishDungeonBattle");
  expect(stop).toBeGreaterThan(0);
  for (const c of run.commands.slice(0, stop)) step(c);
  expect(game).toEqual(retreat);
  const save = createCompactQuestSave(start, commands, game, taskSources);
  game = loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources).game;
  expect(game).toEqual(retreat);
  for (const c of run.commands.slice(stop)) step(c);
  expect(game).toEqual(run.state);
  const d = game.dungeon!;
  expect(d.questSummary).toMatchObject({
    clearedRoomIds: [],
    ucaMajorKills: 1,
    xpPerHero: 1,
    stagecoachXp: 1,
    awarded: false,
  });
  step({ type: "beginReturnToHamlet" });
  step({ type: "finishReturnToHamlet" });
  expect(game.dungeon!.phase).toBe("inHamlet");
  expect(game.dungeon!.questSummary?.awarded).toBe(true);
  expect(game.dungeon!.heroes.map((h) => h.xp)).toEqual(d.heroes.map((h) => (h.xp ?? 0) + 1));
  expect(game.dungeon!.stagecoachXp).toBe((d.stagecoachXp ?? 0) + 1);
  const returned = createQuestSave(start, commands, game, taskSources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(returned)), taskSources).game).toEqual(game);
}
