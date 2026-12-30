import { readCoveRoomAction } from "../../../src/cove/rooms/command";
import { nextBattleRoll } from "../../../src/shared/battle/battle-roll";
import { describe, expect, it } from "vitest";
import {
  coveOrdinaryRoomEffects,
  coveStygianReviewedEffects,
} from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveStygianRoomsSchema } from "../../../../data/src/cove/rooms/stygian-rooms";
import coveStygian from "../../../../data/normalized/extension/cove/stygian_rooms.json";
import { applyCoveRoomEffectToAreas } from "../../../src/cove/rooms/room-battle-areas";
import { readActiveCoveRoomEffect } from "../../../src/cove/rooms/room-active-effect";
import { applyCoveCircleOfProtectionOnBattleStart } from "../../../src/cove/rooms/cove-01-eldritch-augmentation-battle";
import { beginHeroTurnCoveDeepPool } from "../../../src/cove/rooms/cove-02-flooded-room-battle";
import { completeTurnStart } from "../../../src/shared/dungeon/encounter";
import { createBattleState, type BattleSetup } from "../../../src/shared/battle/battle";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import { applyCoveSharpStones } from "../../../src/cove/rooms/cove-06-lairs-in-tunnels-sharp-stones-battle";
import { endTurnCoveTwinIdols } from "../../../src/cove/rooms/cove-05-twin-idols-battle";
import {
  coveEffectiveHeroSpeed,
  coveEffectiveMonsterSpeed,
  coveSeaWatersAccuracyPenalty,
} from "../../../src/cove/rooms/room-speed";
import { coveRoomEffectActive } from "../../../src/cove/rooms/room-active-effect";
import {
  endRoundCoveSeaRites,
  ritePushHeroTowardStart,
} from "../../../src/cove/rooms/cove-08-sea-rites-battle";
import { applyCoveEchoMirror } from "../../../src/cove/rooms/cove-09-temple-of-the-deep-one-battle";
import { useProvision } from "../../../src/shared/core/provision-use";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import statsFile from "../../../../data/normalized/corebox/hero_stat.json";
import resolveFile from "../../../../data/normalized/corebox/virtue_affliction.json";
import { normalizedHeroStatFileSchema } from "../../../../data/src/core/heroes/hero-stat";
import type { ResolveCard } from "../../../src/shared/core/pressure";
import { coreQuestSources } from "../../helpers/core-quest";

const crusaderStat = normalizedHeroStatFileSchema
  .parse(statsFile)
  .cards.find((c) => c.name === "CRUSADER" && c.level === 1 && c.face === "front")!;

const baseAreas = (ids: string[]) =>
  ids.map((id) => ({
    id,
    capacity: 4,
    elevation: "normal" as const,
    adjacent: ids.filter((x) => x !== id),
  }));

function coveDungeon(roomId: string, mode: "radiant" | "stygian" = "radiant"): DungeonState {
  return {
    phase: "inBattle",
    contentPacks: ["core", "cove"],
    mode,
    stygianRoomRules: mode === "stygian" ? "full" : undefined,
    heroes: [],
    roomCards: { active: { roomId: "r", cardId: roomId, blockedReason: "" } },
    explorationSetup: { dungeonLevel: 3, light: 5, provisions: [] },
  } as unknown as DungeonState;
}

function battleState(
  roomId: string,
  areas: NonNullable<BattleSetup["areas"]>,
  mode: "radiant" | "stygian" = "radiant",
): GameState {
  const heroArea = areas.find((a) => a.id === "C")?.id ?? areas[0]!.id;
  const monsterArea = areas.find((a) => a.id === "B")?.id ?? areas[0]!.id;
  const created = createBattleState(11, {
    coveMechanics: true,
    areas,
    skills: [],
    heroStats: [
      {
        id: crusaderStat.id,
        name: crusaderStat.name,
        life: crusaderStat.life,
        speed: 2,
        attributesVerified: true,
        level: 1,
      },
    ],
    entities: [
      {
        id: "h0",
        side: "hero",
        hero: "CRUSADER",
        heroStatId: crusaderStat.id,
        heroLevel: 1,
        life: crusaderStat.life,
        wounds: 0,
        stress: 0,
        areaId: heroArea,
        stance: "aggressive",
        skillIds: [],
        dodge: crusaderStat.dodge,
        guard: false,
        dead: false,
        bleed: [],
        blight: [],
      },
      {
        id: "m0",
        side: "monster",
        hero: null,
        areaId: monsterArea,
        stance: "aggressive",
        stanceSlots: 1,
        monsterCardId: "m",
        life: 10,
        wounds: 0,
        dodge: 0,
        skillIds: [],
        guard: false,
        dead: false,
        bleed: [],
        blight: [],
      },
    ],
    light: 5,
    resolveCards: resolveFile.cards as ResolveCard[],
    monsters: [
      {
        id: "m",
        life: 10,
        resistances: [],
        immunities: [],
        verification: { unverified: false },
        skills: [],
        stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
      },
    ],
  });
  return {
    ...created,
    dungeon: coveDungeon(roomId, mode),
    battle: {
      ...created.battle!,
      encounter: {
        round: 1,
        deck: ["hero"],
        actedIds: [],
        turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
      },
    },
  };
}

describe.each([1, 2, 3, 4, 5, 6, 7, 8, 9] as const)("Cove 房间 %i 区域标记", (page) => {
  const ordinary = coveOrdinaryRoomEffects[page]!;
  const stygian = coveStygianReviewedEffects[page]!;
  const roomId = `room:cove:${String(page).padStart(2, "0")}`;
  const areaIds = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
  it("普通房投影 special area 标记", () => {
    const tagged = applyCoveRoomEffectToAreas(baseAreas(areaIds), ordinary);
    expect(tagged.some((a) => a.coveCircleOfProtection || a.coveDeepPool || a.coveEcho)).toBe(
      page <= 2 || page === 9,
    );
  });
  it("Stygian 替换效果覆盖", () => {
    const d = coveDungeon(roomId, "stygian");
    expect(readActiveCoveRoomEffect(d)?.kind).toBe(stygian.kind);
    expect(coveStygianRoomsSchema.parse(coveStygian).cards[page - 1]!.reviewedEffect).toEqual(
      stygian,
    );
  });
});

describe("Cove 房间行动", () => {
  it("按当前房间、难度和补给显示操作与禁用原因", () => {
    const areas = baseAreas(["B", "C"]);
    const stash = readCoveRoomAction(battleState("room:cove:03", areas));
    expect(stash?.command).toEqual({ type: "coveStashSearch", actorId: "h0" });
    const unearth = battleState(
      "room:cove:04",
      applyCoveRoomEffectToAreas(areas, coveOrdinaryRoomEffects[4]!),
    );
    const action = readCoveRoomAction(unearth)!;
    expect(action.command.type).toBe("coveUnearth");
    expect(action.disabledReason).toContain("铲子");
    expect(applyCommand(unearth, action.command).events).toContainEqual(
      expect.objectContaining({ type: "commandRefused", message: action.disabledReason }),
    );
    expect(readCoveRoomAction(battleState("room:cove:05", areas))).toBeUndefined();
    expect(readCoveRoomAction(battleState("room:cove:05", areas, "stygian"))).toMatchObject({
      command: { type: "coveBlessedIdol" },
      areas: ["B"],
    });
  });

  it.each([
    ["room:cove:06", "C", "coveHideout"],
    ["room:cove:07", "D", "coveOldStorageSearch"],
  ] as const)("%s 最后一行动取得第 17 颗补给，弃置后继续结束回合", (room, area, command) => {
    const base = battleState(room, baseAreas([area, "B"]));
    const battle = base.battle!;
    const turn = battle.encounter!.turn;
    if (turn.type !== "hero") throw Error("expected hero");
    let seed = 1;
    while (nextBattleRoll(seed, battle.rngCursor) < 4 || nextBattleRoll(seed, battle.rngCursor) > 8)
      seed++;
    const state: GameState = {
      ...base,
      seed,
      inventoryOverflow: true,
      battle: {
        ...battle,
        provisions: Array.from({ length: 16 }, (_, i) => ({
          id: "item" + i,
          face: "food" as const,
        })),
        encounter: { ...battle.encounter!, turn: { ...turn, actions: 1 } },
      },
    };
    const action = readCoveRoomAction(state)!;
    expect(action.command.type).toBe(command);
    expect(action.disabledReason).toBeUndefined();
    const first = applyCommand(state, action.command);
    expect(first.pendingChoice?.options.map((o) => o.id)).toContain("tool");
    const second = applyCommand(first.state, {
      type: "resolveChoice",
      choiceId: first.pendingChoice!.id,
      optionId: "tool",
    });
    expect(second.state.battle!.provisions).toHaveLength(17);
    expect(second.pendingChoice?.options).toHaveLength(17);
    expect(second.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 0 });
    const done = applyCommand(second.state, {
      type: "resolveChoice",
      choiceId: second.pendingChoice!.id,
      optionId: "item0",
    });
    expect(done.state.battle!.provisions).toHaveLength(16);
    expect(done.state.battle!.provisions!.at(-1)?.face).toBe("tool");
    expect(done.state.battle!.encounter!.turn.type).toBe("awaitingInitiative");
    expect(done.state.inventoryOverflowHold).toBeUndefined();
  });
});

describe("Cove 房间运行时差异", () => {
  it("1 号 Circle of Protection：星区怪物赋予全体 Protection", () => {
    const areas = applyCoveRoomEffectToAreas(
      baseAreas(["A", "B", "C"]),
      coveOrdinaryRoomEffects[1]!,
    );
    const state = battleState("room:cove:01", areas);
    const synced = applyCoveCircleOfProtectionOnBattleStart(state).state;
    expect(synced.battle!.entities.find((e) => e.id === "m0")!.protection).toBe(true);
  });
  it("2 号 Deep Pool：区内英雄 1 行动；Stygian 额外压力", () => {
    const areas = applyCoveRoomEffectToAreas(
      baseAreas(["A", "B", "C", "E", "I", "J"]),
      coveOrdinaryRoomEffects[2]!,
    );
    const ordinary = battleState("room:cove:02", areas);
    const pool = beginHeroTurnCoveDeepPool({ state: ordinary, events: [] }, "h0")!;
    expect(pool.state.battle!.encounter!.turn).toMatchObject({ actions: 1 });
    const stygianAreas = applyCoveRoomEffectToAreas(
      baseAreas(["A", "B", "C"]),
      coveStygianReviewedEffects[2]!,
    );
    const stygian = battleState("room:cove:02", stygianAreas, "stygian");
    const deep = beginHeroTurnCoveDeepPool({ state: stygian, events: [] }, "h0")!;
    expect(deep.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBeGreaterThan(0);
  });
  it("5 号 Stygian Running Water：heroSpd 为 0（非 -0）", () => {
    expect(coveStygianReviewedEffects[5]).toMatchObject({ heroSpd: 0, monsterSpd: 2 });
    expect(coveOrdinaryRoomEffects[5]).toMatchObject({ heroSpd: -2, monsterSpd: 1 });
  });
  it("6 号 Sharp Stones：伤害/流血/凋零拆分", () => {
    expect(coveOrdinaryRoomEffects[6]).toMatchObject({
      sharpDamage: 3,
      sharpBleedDuration: 1,
      sharpBlightDuration: 1,
    });
    expect(coveStygianReviewedEffects[6]).toMatchObject({
      sharpDamage: "perDungeonLevel",
      sharpBleedDuration: 2,
      sharpBlightDuration: 1,
    });
    const areas = applyCoveRoomEffectToAreas(
      baseAreas(["B", "C", "E"]),
      coveOrdinaryRoomEffects[6]!,
    );
    expect(areas.find((a) => a.id === "E")?.coveSharpStones).toBe(true);
  });
  it("8 号 Stygian Sea Rites：治疗按地牢等级、-1 Acc", () => {
    expect(coveStygianReviewedEffects[8]).toMatchObject({
      riteHeal: "perDungeonLevel",
      seaAccPenalty: -1,
    });
  });
  it("completeTurnStart 接入 Deep Pool（回归链）", () => {
    const areas = applyCoveRoomEffectToAreas(
      baseAreas(["A", "B", "C"]),
      coveOrdinaryRoomEffects[2]!,
    );
    const state = battleState("room:cove:02", areas);
    const done = completeTurnStart({ state, events: [] }, "h0");
    expect(done.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 1 });
  });
  it("3 号 Stash：2 行动 +10 金；Stygian +2×DL 伤口", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["B", "C"]), coveOrdinaryRoomEffects[3]!);
    let state = battleState("room:cove:03", areas);
    state = {
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((e) =>
          e.id === "h0" ? { ...e, areaId: "C" } : { ...e, dead: true },
        ),
        loot: { ...state.battle!.loot!, gold: 0 },
      },
    };
    const ordinary = applyCommand(state, { type: "coveStashSearch", actorId: "h0" });
    expect(ordinary.state.battle!.loot!.gold).toBe(10);
    expect(ordinary.state.battle!.coveStashUsed).toBe(true);
    expect(ordinary.state.battle!.encounter!.turn.type).toBe("awaitingInitiative");
    const stygianAreas = applyCoveRoomEffectToAreas(
      baseAreas(["B", "C"]),
      coveStygianReviewedEffects[3]!,
    );
    state = {
      ...battleState("room:cove:03", stygianAreas, "stygian"),
      battle: {
        ...battleState("room:cove:03", stygianAreas, "stygian").battle!,
        entities: battleState("room:cove:03", stygianAreas, "stygian").battle!.entities.map((e) =>
          e.id === "h0" ? { ...e, areaId: "C", wounds: 0 } : { ...e, dead: true },
        ),
        loot: { ...battleState("room:cove:03", stygianAreas, "stygian").battle!.loot!, gold: 0 },
        encounter: {
          round: 1,
          deck: ["hero"],
          actedIds: [],
          turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
        },
      },
    };
    const stygian = applyCommand(state, { type: "coveStashSearch", actorId: "h0" });
    expect(stygian.state.battle!.entities.find((e) => e.id === "h0")!.wounds).toBe(6);
  });
  it("5 号 Running Water：Stygian 英雄有效速度为 0", () => {
    const areaIds = ["A", "B", "C", "H", "I"];
    const areas = applyCoveRoomEffectToAreas(baseAreas(areaIds), coveStygianReviewedEffects[5]!);
    let state = battleState("room:cove:05", areas, "stygian");
    state = {
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((e) => (e.id === "h0" ? { ...e, areaId: "H" } : e)),
      },
    };
    const hero = state.battle!.entities.find((e) => e.id === "h0")!;
    expect(coveEffectiveHeroSpeed(state, hero, 4)).toBe(0);
    const ordinaryAreas = applyCoveRoomEffectToAreas(
      baseAreas(areaIds),
      coveOrdinaryRoomEffects[5]!,
    );
    state = battleState("room:cove:05", ordinaryAreas);
    state = {
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((e) => (e.id === "h0" ? { ...e, areaId: "H" } : e)),
      },
    };
    expect(coveEffectiveHeroSpeed(state, hero, 4)).toBe(2);
  });
  it("6 号 Sharp Stones：进区触发；Stygian 伤害按 DL", () => {
    const stygianAreas = applyCoveRoomEffectToAreas(
      baseAreas(["C", "E"]),
      coveStygianReviewedEffects[6]!,
    );
    let stygian = battleState("room:cove:06", stygianAreas, "stygian");
    stygian = {
      ...stygian,
      battle: {
        ...stygian.battle!,
        entities: stygian.battle!.entities.map((e) =>
          e.id === "h0" ? { ...e, areaId: "E", wounds: 0 } : e,
        ),
      },
    };
    expect(coveRoomEffectActive(stygian, "lairsInTunnels")).toBe(true);
    expect(applyCoveSharpStones(stygian, "h0")).not.toBeNull();
    expect(stygianAreas.find((a) => a.id === "E")?.coveSharpStones).toBe(true);
  });
  it("6 号 Sharp Stones：Cove 怪物免疫，通用怪物用怪物生命结算", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["C", "E"]), coveOrdinaryRoomEffects[6]!);
    const state = battleState("room:cove:06", areas);
    const onStones = (monsterCardId: string): GameState => ({
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((entity) =>
          entity.id === "m0" ? { ...entity, areaId: "E", monsterCardId } : entity,
        ),
      },
    });
    expect(applyCoveSharpStones(onStones("monster_large:cove:p002"), "m0")).toBeNull();
    const common = applyCoveSharpStones(onStones("m"), "m0")!;
    expect(common.events.some((event) => event.type === "commandRefused")).toBe(false);
    expect(common.state.battle?.entities.find((entry) => entry.id === "m0")).toMatchObject({
      wounds: 3,
      dead: false,
    });
    expect(common.state.battle?.rngCursor).toBe(state.battle?.rngCursor);
  });
  it("9 号 Echo：房间效果治疗入口 applyCoveEchoMirror", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["A", "D"]), coveOrdinaryRoomEffects[9]!);
    let state = battleState("room:cove:09", areas);
    state = {
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((e) =>
          e.id === "h0"
            ? { ...e, areaId: "D", wounds: 4 }
            : e.id === "m0"
              ? { ...e, wounds: 6 }
              : e,
        ),
      },
    };
    const mirrored = applyCoveEchoMirror(state, "h0", { healWounds: 2 });
    expect(mirrored.battle!.entities.find((e) => e.id === "m0")!.wounds).toBe(4);
  });

  it("9 号 Echo：补给治疗同样镜像怪物并触发 Stygian 压力", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["A", "D"]), coveStygianReviewedEffects[9]!);
    let state = battleState("room:cove:09", areas, "stygian");
    state = {
      ...state,
      battle: {
        ...state.battle!,
        provisions: [{ id: "prov:food:1", face: "food" as const }],
        entities: state.battle!.entities.map((e) =>
          e.id === "h0"
            ? { ...e, areaId: "D", wounds: 5, stress: 0, life: 32 }
            : e.id === "m0"
              ? { ...e, wounds: 4, areaId: "A" }
              : e,
        ),
      },
    };
    const used = useProvision(state, {
      type: "useProvision",
      provisionId: "prov:food:1",
      targetId: "h0",
      effect: "heal",
    });
    expect(used.events.some((e) => e.type === "commandRefused")).toBe(false);
    const hero = used.state.battle!.entities.find((e) => e.id === "h0")!;
    expect(hero.wounds).toBeLessThan(5);
    expect(used.state.battle!.entities.find((e) => e.id === "m0")!.wounds).toBeLessThan(4);
    expect(hero.stress).toBeGreaterThan(0);
  });

  it("9 号 Echo：区域激活与 Stygian mirrorStress 数据", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["A", "D"]), coveStygianReviewedEffects[9]!);
    const state = battleState("room:cove:09", areas, "stygian");
    expect(areas.find((a) => a.id === "D")?.coveEcho).toBe(true);
    expect(coveStygianReviewedEffects[9]).toMatchObject({ mirrorStress: 1 });
    expect(coveRoomEffectActive(state, "echo")).toBe(true);
    expect(coveOrdinaryRoomEffects[9]).toMatchObject({ mirrorStress: 0 });
  });
  it("8 号 Sea Rites：仪式区怪物治疗；英雄朝起始 Pull", () => {
    const areas = applyCoveRoomEffectToAreas(
      baseAreas(["A", "B", "D", "E", "F"]),
      coveOrdinaryRoomEffects[8]!,
    );
    let state = battleState("room:cove:08", areas);
    const h0 = state.battle!.entities.find((e) => e.id === "h0")!;
    const m0 = state.battle!.entities.find((e) => e.id === "m0")!;
    state = {
      ...state,
      battle: {
        ...state.battle!,
        coveHeroStartAreas: { h0: "A" },
        entities: [
          { ...h0, areaId: "B" },
          { ...m0, id: "m-rite", areaId: "F", wounds: 0 },
          { ...m0, id: "m-heal", areaId: "F", wounds: 6 },
        ],
      },
    };
    const round = endRoundCoveSeaRites({ state, events: [] });
    expect(round.state.battle!.entities.find((e) => e.id === "m-heal")!.wounds).toBe(2);
    expect(round.state.battle!.entities.find((e) => e.id === "h0")!.areaId).toBe("A");
  });

  it("8 号 Push：满员邻接截断只走 1 步", () => {
    const areas = [
      { id: "A", capacity: 1, elevation: "normal" as const, adjacent: ["B"] },
      { id: "B", capacity: 2, elevation: "normal" as const, adjacent: ["A", "C"] },
      { id: "C", capacity: 2, elevation: "normal" as const, adjacent: ["B"] },
    ];
    const heroC = {
      id: "hC",
      side: "hero" as const,
      hero: "CRUSADER",
      heroStatId: crusaderStat.id,
      heroLevel: 1,
      life: crusaderStat.life,
      wounds: 0,
      stress: 0,
      areaId: "C",
      stance: "aggressive" as const,
      skillIds: [],
      dodge: crusaderStat.dodge,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
    const blocker = {
      id: "mBlock",
      side: "monster" as const,
      hero: null,
      areaId: "A",
      stance: "aggressive" as const,
      stanceSlots: 1 as const,
      monsterCardId: "m",
      life: 5,
      wounds: 0,
      dodge: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
    let state = battleState("room:cove:08", areas);
    state = { ...state, battle: { ...state.battle!, entities: [heroC, blocker] } };
    const pushed = ritePushHeroTowardStart(state, heroC, "A", 2);
    expect(pushed.areaSteps).toBe(1);
    expect(pushed.state.battle!.entities.find((e) => e.id === "hC")!.areaId).toBe("B");
  });

  it("8 号 Push：两条等距合法路径随机落点且同一种子可复现", () => {
    const areas = [
      { id: "A", capacity: 4, elevation: "normal" as const, adjacent: ["B", "C"] },
      { id: "B", capacity: 4, elevation: "normal" as const, adjacent: ["A", "D"] },
      { id: "C", capacity: 4, elevation: "normal" as const, adjacent: ["A", "D"] },
      { id: "D", capacity: 4, elevation: "normal" as const, adjacent: ["B", "C"] },
    ];
    const heroAtD = {
      id: "hFork",
      side: "hero" as const,
      hero: "CRUSADER",
      heroStatId: crusaderStat.id,
      heroLevel: 1,
      life: crusaderStat.life,
      wounds: 0,
      stress: 0,
      areaId: "D",
      stance: "aggressive" as const,
      skillIds: [],
      dodge: crusaderStat.dodge,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
    const run = (seed: number) => {
      let state = battleState("room:cove:08", areas);
      state = { ...state, seed, battle: { ...state.battle!, entities: [heroAtD] } };
      return ritePushHeroTowardStart(state, heroAtD, "A", 1).state.battle!.entities.find(
        (e) => e.id === "hFork",
      )!.areaId;
    };
    const first = run(42);
    const second = run(42);
    expect(["B", "C"]).toContain(first);
    expect(second).toBe(first);
    const otherSeed = run(99);
    expect(["B", "C"]).toContain(otherSeed);
  });

  it("8 号 Push：无法移动时原地且可仍有姿态位移", () => {
    const areas = [
      { id: "A", capacity: 1, elevation: "normal" as const, adjacent: ["B"] },
      { id: "B", capacity: 1, elevation: "normal" as const, adjacent: ["A"] },
    ];
    const hero = {
      id: "hX",
      side: "hero" as const,
      hero: "CRUSADER",
      heroStatId: crusaderStat.id,
      heroLevel: 1,
      life: crusaderStat.life,
      wounds: 0,
      stress: 0,
      areaId: "B",
      stance: "support" as const,
      skillIds: [],
      dodge: crusaderStat.dodge,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
    const blocker = { ...hero, id: "hY", areaId: "A" as const, stance: "aggressive" as const };
    let state = battleState("room:cove:08", areas);
    state = { ...state, battle: { ...state.battle!, entities: [hero, blocker] } };
    const pushed = ritePushHeroTowardStart(state, hero, "A", 2);
    expect(pushed.areaSteps).toBe(0);
    expect(pushed.state.battle!.entities.find((e) => e.id === "hX")!.areaId).toBe("B");
    expect(pushed.stanceSteps).toBeGreaterThanOrEqual(0);
  });

  it("5 号 Twin Idols（Stygian）：Cursed Idol 回合末仍触发负面怪癖，Blessed Idol 不自动触发", () => {
    const effect = coveStygianReviewedEffects[5]!;
    if (effect.kind !== "twinIdols") throw new Error("expected twinIdols");
    const areas = applyCoveRoomEffectToAreas(
      baseAreas([
        ...new Set([
          "A",
          effect.blessedIdolAreaId,
          effect.cursedIdolAreaId,
          ...effect.runningWaterAreaIds,
        ]),
      ]),
      effect,
    );
    const base = battleState("room:cove:05", areas, "stygian");
    const onCursed = {
      ...base,
      battle: {
        ...base.battle!,
        conditions: coreQuestSources.catalog.conditions!,
        entities: base.battle!.entities.map((e) =>
          e.id === "h0" ? { ...e, areaId: effect.cursedIdolAreaId } : e,
        ),
      },
    };
    const cursedResult = endTurnCoveTwinIdols(onCursed, "h0", []);
    expect(cursedResult).not.toBeNull();
    expect(
      cursedResult!.events.some(
        (e) => e.type === "passiveTriggered" && e.trigger === "coveCursedIdol",
      ),
    ).toBe(true);

    const onBlessed = {
      ...base,
      battle: {
        ...base.battle!,
        entities: base.battle!.entities.map((e) =>
          e.id === "h0" ? { ...e, areaId: effect.blessedIdolAreaId } : e,
        ),
      },
    };
    expect(endTurnCoveTwinIdols(onBlessed, "h0", [])).toBeNull();
  });

  it("5 号 Running Water：未显式附带 location 字段的 Cove 怪物按 ID 前缀仍获速度加成；8 号无 coveMechanics 时无命中惩罚", () => {
    const effect5 = coveOrdinaryRoomEffects[5]!;
    if (effect5.kind !== "twinIdols") throw new Error("expected twinIdols");
    const waterArea = effect5.runningWaterAreaIds[0]!;
    const areas5 = applyCoveRoomEffectToAreas(baseAreas(["A", waterArea]), effect5);
    const state5 = battleState("room:cove:05", areas5);
    const coveMonster = {
      ...state5.battle!.entities.find((e) => e.id === "m0")!,
      areaId: waterArea,
      monsterCardId: "monster_medium:cove:p007",
    };
    expect(coveEffectiveMonsterSpeed(state5, coveMonster, 2)).toBe(2 + effect5.monsterSpd);

    const effect8 = coveStygianReviewedEffects[8]!;
    if (effect8.kind !== "seaRites") throw new Error("expected seaRites");
    const seaArea = effect8.seaWatersAreaIds[0]!;
    const areas8 = applyCoveRoomEffectToAreas(baseAreas(["A", seaArea]), effect8);
    const state8 = battleState("room:cove:08", areas8, "stygian");
    const heroInSea = { ...state8.battle!.entities.find((e) => e.id === "h0")!, areaId: seaArea };
    expect(coveSeaWatersAccuracyPenalty(state8, heroInSea)).toBe(-1);
    const { coveMechanics: _cove, ...battleWithoutCove } = state8.battle!;
    void _cove;
    expect(coveSeaWatersAccuracyPenalty({ ...state8, battle: battleWithoutCove }, heroInSea)).toBe(
      0,
    );
  });
});
