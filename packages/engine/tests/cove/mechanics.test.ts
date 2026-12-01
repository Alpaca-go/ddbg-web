import { describe, expect, it } from "vitest";
import statsFile from "../../../data/normalized/corebox/hero_stat.json";
import skillsFile from "../../../data/normalized/corebox/hero_skill.json";
import resolveFile from "../../../data/normalized/corebox/virtue_affliction.json";
import { normalizedHeroStatFileSchema } from "../../../data/src/core/heroes/hero-stat";
import {
  applyCommand,
  createBattleState,
  type BattleEntity,
  type BattleSetup,
  type HeroSkillCardView,
} from "../../src/index";
import type { GameState } from "../../src/shared/core/command";
import type { ResolveCard } from "../../src/shared/core/pressure";
import type { CoveRoomTileGeometry } from "../../../data/src/cove/tiles/room-tile-geometry";
import {
  COVE_GEOMETRY_VERIFIED_TILES,
  COVE_ROOM_TILE_GEOMETRIES,
  findCoveRoomTileGeometry,
} from "../../src/cove/rooms/room-tile-catalog";
import {
  coveRoomTileBattleAreas,
  coveZeroCapacityEndTurnRefusal,
} from "../../src/cove/mechanics";
import { wealdZeroCapacityEndTurnRefusal } from "../../src/weald/mechanics";

const crusaderStat = normalizedHeroStatFileSchema
  .parse(statsFile)
  .cards.find((c) => c.name === "CRUSADER" && c.level === 1 && c.face === "front")!;
const skillCards = (skillsFile as { cards: HeroSkillCardView[] }).cards;
const smite = skillCards.find((c) => c.id === "hero_skill:core:h01:p001")!;

const tileEleven = COVE_GEOMETRY_VERIFIED_TILES.find((t) => t.number === 11)!;
const tileFiveVerified = COVE_ROOM_TILE_GEOMETRIES.find((t) => t.number === 5)!;
const tileSevenUnverified = COVE_ROOM_TILE_GEOMETRIES.find((t) => t.number === 7)!;

/** 测试夹具：已核实、含 A/D 零容量的简化 Cove 板块（不依赖生产 tile 05 未核状态）。 */
const fixtureZeroCapacityTile: CoveRoomTileGeometry = {
  ...tileEleven,
  id: "room_tile:cove:fixture",
  rawId: "dungeon_tile:cove:fixture",
  roomId: "room:cove:fixture",
  number: 99,
  name: "Fixture Zero Capacity",
  zeroCapacityAreas: ["Z"],
  areas: [
    { id: "L", capacity: 2, elevation: "normal" },
    { id: "Z", capacity: 0, elevation: "normal", zeroCapacity: true },
    { id: "R", capacity: 2, elevation: "normal" },
  ],
  edges: [
    { from: "L", to: "Z", cornerOnly: false, blocked: false },
    { from: "Z", to: "R", cornerOnly: false, blocked: false },
  ],
  deployment: {
    ...tileEleven.deployment,
    heroes: { aggressive: "L", defensive: "R", ranged: "R", support: "L" },
    monsters: { aggressive: "R", defensive: "L", ranged: "L", support: "R" },
    lootAreas: [],
  },
  printedSpecialAreas: [],
  wallNotes: [],
  unresolvedMarkers: [],
};

function dungeonStub(packs: readonly string[]): GameState["dungeon"] {
  return {
    phase: "inBattle",
    contentPacks: [...packs],
    heroes: [],
  } as unknown as GameState["dungeon"];
}

function battleBase(options: {
  readonly coveMechanics: boolean;
  readonly tile: CoveRoomTileGeometry;
  readonly heroArea?: string;
  readonly monsterArea?: string;
}): GameState {
  const areas = coveRoomTileBattleAreas(options.tile, { coveMechanics: options.coveMechanics });
  const hero: BattleEntity = {
    id: "h0",
    side: "hero",
    hero: "CRUSADER",
    heroStatId: crusaderStat.id,
    heroLevel: 1,
    life: crusaderStat.life,
    wounds: 0,
    stress: 0,
    areaId: options.heroArea ?? "L",
    stance: "aggressive",
    skillIds: [smite.id],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    dodge: crusaderStat.dodge,
  };
  const monster: BattleEntity = {
    id: "m0",
    side: "monster",
    hero: null,
    areaId: options.monsterArea ?? "R",
    stance: "aggressive",
    stanceSlots: 1,
    monsterCardId: "fixture-soldier",
    life: 10,
    wounds: 0,
    dodge: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const setup: BattleSetup = {
    areas,
    skills: [smite],
    light: 5,
    resolveCards: resolveFile.cards as ResolveCard[],
    ...(options.coveMechanics ? { coveMechanics: true as const } : {}),
    heroStats: [
      {
        id: crusaderStat.id,
        name: crusaderStat.name,
        life: crusaderStat.life,
        speed: 2,
        attributesVerified: true as const,
        level: 1,
      },
    ],
    entities: [hero, monster],
    monsters: [
      {
        id: "fixture-soldier",
        life: 10,
        verification: { unverified: false },
        skills: [],
        stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
      },
    ],
  };
  return {
    ...createBattleState(42, setup),
    dungeon: dungeonStub(options.coveMechanics ? ["core", "cove"] : ["core"]),
  } as GameState;
}

function heroTurn(state: GameState, actions = 2): GameState {
  return {
    ...state,
    battle: {
      ...state.battle!,
      encounter: {
        round: 1,
        deck: ["hero"],
        actedIds: [],
        turn: { type: "hero", actorId: "h0", actions, usedSkillIds: [], mustMove: false },
      },
    },
  };
}

function monsterTurn(state: GameState): GameState {
  return {
    ...state,
    battle: {
      ...state.battle!,
      encounter: {
        round: 1,
        deck: ["monster"],
        actedIds: [],
        turn: { type: "monster", actorId: "m0" },
      },
    },
  };
}

describe("Cove 零容量区域", () => {
  it("生产 tile 07 未签 geometryVerified 时拒绝投影", () => {
    expect(tileSevenUnverified.geometryVerified).toBe(false);
    expect(() => coveRoomTileBattleAreas(tileSevenUnverified, { coveMechanics: true })).toThrow(
      /尚未核实/,
    );
  });

  it("生产 tile 05 已签几何时投影零容量 A、D", () => {
    expect(tileFiveVerified.geometryVerified).toBe(true);
    expect(tileFiveVerified.zeroCapacityAreas).toEqual(["A", "D"]);
    const areas = coveRoomTileBattleAreas(tileFiveVerified, { coveMechanics: true });
    expect(areas.filter((a) => a.zeroCapacity).map((a) => a.id).sort()).toEqual(["A", "D"]);
  });

  it("tile 11 投影不含零容量标记", () => {
    const on = coveRoomTileBattleAreas(tileEleven, { coveMechanics: true });
    expect(on.every((a) => a.zeroCapacity !== true)).toBe(true);
    expect(findCoveRoomTileGeometry("room_tile:cove:11")?.zeroCapacityAreas).toEqual([]);
  });

  it("零容量标记仅在启用 coveMechanics 时投影", () => {
    const on = coveRoomTileBattleAreas(fixtureZeroCapacityTile, { coveMechanics: true });
    const off = coveRoomTileBattleAreas(fixtureZeroCapacityTile, { coveMechanics: false });
    expect(on.find((a) => a.id === "Z")?.zeroCapacity).toBe(true);
    expect(off.find((a) => a.id === "Z")?.zeroCapacity).toBeUndefined();
  });

  it("英雄可穿过零容量区；在该区结束回合非法", () => {
    const through = applyCommand(heroTurn(battleBase({ coveMechanics: true, tile: fixtureZeroCapacityTile })), {
      type: "moveHero",
      actorId: "h0",
      path: ["Z", "R"],
    });
    expect(through.events.find((e) => e.type === "commandRefused")).toBeUndefined();
    expect(through.state.battle!.entities.find((e) => e.id === "h0")!.areaId).toBe("R");

    const onZero = heroTurn(
      battleBase({ coveMechanics: true, tile: fixtureZeroCapacityTile, heroArea: "Z" }),
      1,
    );
    const endOnZero = applyCommand(onZero, {
      type: "changeStance",
      actorId: "h0",
      direction: "backward",
    });
    expect(endOnZero.state).toBe(onZero);
    expect(endOnZero.events.at(-1)).toMatchObject({ type: "commandRefused" });
  });

  it("怪物在零容量区结束回合非法", () => {
    const onZero = monsterTurn(
      battleBase({ coveMechanics: true, tile: fixtureZeroCapacityTile, monsterArea: "Z" }),
    );
    const end = applyCommand(onZero, { type: "finishMonsterTurn", actorId: "m0" });
    expect(end.state).toBe(onZero);
    expect(end.events.at(-1)).toMatchObject({ type: "commandRefused" });
  });

  it("未启用 Cove 包或机制旗标时不拒绝", () => {
    const packed = heroTurn(
      battleBase({ coveMechanics: true, tile: fixtureZeroCapacityTile, heroArea: "Z" }),
      1,
    );
    const coreOnly = { ...packed, dungeon: dungeonStub(["core"]) } as GameState;
    expect(coveZeroCapacityEndTurnRefusal(coreOnly, "h0")).toBeNull();
    const { coveMechanics: _omit, ...battleRest } = packed.battle!;
    void _omit;
    const offMechanics = { ...packed, battle: battleRest } as GameState;
    expect(coveZeroCapacityEndTurnRefusal(offMechanics, "h0")).toBeNull();
    expect(coveZeroCapacityEndTurnRefusal(packed, "h0")).toContain("零容量");
  });

  it("与 Weald 零容量旗标互不污染", () => {
    const onZero = heroTurn(
      battleBase({ coveMechanics: true, tile: fixtureZeroCapacityTile, heroArea: "Z" }),
      1,
    );
    const wealdFlagOnly = {
      ...onZero,
      dungeon: dungeonStub(["core", "weald"]),
      battle: {
        ...onZero.battle!,
        coveMechanics: undefined,
        wealdMechanics: true as const,
      },
    } as GameState;
    expect(coveZeroCapacityEndTurnRefusal(wealdFlagOnly, "h0")).toBeNull();
    expect(wealdZeroCapacityEndTurnRefusal(wealdFlagOnly, "h0")).toContain("零容量");

    const coveFlagOnly = { ...onZero, dungeon: dungeonStub(["core", "cove"]) } as GameState;
    expect(wealdZeroCapacityEndTurnRefusal(coveFlagOnly, "h0")).toBeNull();
    expect(coveZeroCapacityEndTurnRefusal(coveFlagOnly, "h0")).toContain("零容量");
  });
});