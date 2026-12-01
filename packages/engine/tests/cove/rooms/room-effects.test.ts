import { describe, expect, it } from "vitest";
import {
  coveOrdinaryRoomEffects,
  coveStygianReviewedEffects,
} from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveStygianRoomsSchema } from "../../../../data/src/cove/rooms/stygian-rooms";
import coveStygian from "../../../../data/normalized/extension/cove/stygian_rooms.json";
import { applyCoveRoomEffectToAreas } from "../../../src/cove/rooms/room-battle-areas";
import { readActiveCoveRoomEffect } from "../../../src/cove/rooms/room-active-effect";
import { applyCoveCircleOfProtectionOnBattleStart } from "../../../src/cove/rooms/battle-circle-of-protection";
import { beginHeroTurnCoveDeepPool } from "../../../src/cove/rooms/battle-deep-pool";
import { completeTurnStart } from "../../../src/shared/dungeon/encounter";
import { createBattleState, type BattleSetup } from "../../../src/shared/battle/battle";
import type { GameState } from "../../../src/shared/core/command";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import statsFile from "../../../../data/normalized/corebox/hero_stat.json";
import resolveFile from "../../../../data/normalized/corebox/virtue_affliction.json";
import { normalizedHeroStatFileSchema } from "../../../../data/src/core/heroes/hero-stat";
import type { ResolveCard } from "../../../src/shared/core/pressure";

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

function coveDungeon(
  roomId: string,
  mode: "radiant" | "stygian" = "radiant",
): DungeonState {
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
        areaId: "C",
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
        areaId: "B",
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

describe("Cove 房间运行时差异", () => {
  it("1 号 Circle of Protection：星区怪物赋予全体 Protection", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["A", "B", "C"]), coveOrdinaryRoomEffects[1]!);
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
    const pool = beginHeroTurnCoveDeepPool(
      { state: ordinary, events: [] },
      "h0",
    )!;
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
    const areas = applyCoveRoomEffectToAreas(baseAreas(["B", "C", "E"]), coveOrdinaryRoomEffects[6]!);
    expect(areas.find((a) => a.id === "E")?.coveSharpStones).toBe(true);
  });
  it("8 号 Stygian Sea Rites：治疗按地牢等级、-1 Acc", () => {
    expect(coveStygianReviewedEffects[8]).toMatchObject({
      riteHeal: "perDungeonLevel",
      seaAccPenalty: -1,
    });
  });
  it("completeTurnStart 接入 Deep Pool（回归链）", () => {
    const areas = applyCoveRoomEffectToAreas(baseAreas(["A", "B", "C"]), coveOrdinaryRoomEffects[2]!);
    const state = battleState("room:cove:02", areas);
    const done = completeTurnStart({ state, events: [] }, "h0");
    expect(done.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 1 });
  });
});