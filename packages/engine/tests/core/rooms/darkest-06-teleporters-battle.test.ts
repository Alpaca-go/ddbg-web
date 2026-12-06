import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { approvedTeleporters as tile } from "../../../../data/src/core/tiles/darkest-06-teleporters-room-tile.build";
import rooms from "../../../../data/normalized/corebox/room.json";
import catalog from "../../../../data/normalized/corebox/room_tile_geometry.json";
import { selectRoomTile } from "../../../../data/src/core/tiles/room-tile-selection";
import { applyCommand, createBattleState } from "../../../src/index";
import type { BattleArea, BattleEntity, GameState, MonsterCardView } from "../../../src/index";
import { distance } from "../../../src/shared/battle/battle";
import { applyBattleShuffles } from "../../../src/shared/battle/battle-shuffle";
import { moveMonsterToRange } from "../../../src/shared/battle/battle-monster-movement";
import { roomTileBattleAreas } from "../../../src/shared/battle/battle-monster-movement";
import { readRoomTile } from "../../../src/shared/core/room-tile-selection";
import { withTeleporterAdjacency } from "../../../src/core/rooms/darkest-06-teleporters-battle";
import { coreQuestSources } from "../../helpers/core-quest";

const heroStat = coreQuestSources.catalog.heroStats.find(
  (s) => s.name === "HELLION" && s.attributesVerified,
)!;
const allMediumMonsters = JSON.parse(
  readFileSync(
    new URL("../../../../data/normalized/corebox/monster_medium.json", import.meta.url),
    "utf8",
  ),
).cards as MonsterCardView[];
const soldier = allMediumMonsters.find((card) => card.id === "monster_medium:p001")!;
const defender = allMediumMonsters.find((card) => card.id === "monster_medium:p010")!;
const areas = () => roomTileBattleAreas(tile);

function heroTurn(state: GameState, actorId: string, actions = 2): GameState {
  return {
    ...state,
    battle: {
      ...state.battle!,
      encounter: {
        ...state.battle!.encounter!,
        turn: { type: "hero", actorId, actions, usedSkillIds: [], mustMove: false },
      },
    },
  };
}

function battleAt(heroArea: string, monsterArea: string, seed = 7): GameState {
  const battleAreas = areas();
  const hero: BattleEntity = {
    id: "h0",
    side: "hero",
    hero: heroStat.name,
    heroStatId: heroStat.id,
    heroLevel: heroStat.level,
    life: heroStat.life,
    skillIds: [],
    areaId: heroArea,
    stance: "ranged",
    wounds: 0,
    stress: 0,
    dodge: heroStat.dodge,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const monster: BattleEntity = {
    id: "m0",
    side: "monster",
    hero: null,
    skillIds: [],
    areaId: monsterArea,
    stance: "aggressive",
    stanceSlots: 1,
    monsterCardId: soldier.id,
    life: soldier.life,
    wounds: 0,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const state = applyCommand(
    createBattleState(seed, {
      heroStats: [heroStat],
      monsters: [soldier],
      areas: battleAreas,
      skills: [],
      light: 5,
      entities: [hero, monster],
    }),
    { type: "startBattle" },
  ).state;
  return heroTurn(state, "h0");
}

it("R-159：参战闸门、橙星投影与 readRoomTile", () => {
  expect(tile.usable).toBe(true);
  expect(tile.specialRegions.every((r) => r.runtimeReady)).toBe(true);
  const projected = areas();
  expect(projected.filter((a) => a.teleporter).map((a) => a.id)).toEqual(["A", "C", "F", "H"]);
  expect([...projected.find((a) => a.id === "A")!.adjacent].sort()).toEqual(["C", "D", "F", "H"]);
  expect(projected.find((a) => a.id === "B")!.adjacent).toEqual(["C"]);
  expect(projected.find((a) => a.id === "E")!.adjacent).toEqual(["H"]);
  expect(roomTileBattleAreas({ ...tile, usable: false }).some((a) => a.teleporter)).toBe(false);
  expect(
    selectRoomTile(
      rooms.cards.find((c) => c.id === "room:darkest:06"),
      catalog,
    ),
  ).toMatchObject({ status: "matched" });
  expect(readRoomTile(rooms.cards.find((c) => c.id === "room:darkest:06")).status).toBe("matched");
});

it("橙星虚拟邻接不污染非本房与无橙星区", () => {
  const plain: BattleArea[] = [
    { id: "x", capacity: 4, elevation: "normal", adjacent: ["y"] },
    { id: "y", capacity: 4, elevation: "normal", adjacent: ["x"] },
  ];
  expect(withTeleporterAdjacency(plain)).toEqual(plain);
  const mixed: BattleArea[] = [
    { id: "A", capacity: 4, elevation: "normal", adjacent: ["D"], teleporter: true },
    { id: "C", capacity: 4, elevation: "normal", adjacent: ["B"], teleporter: true },
    { id: "B", capacity: 4, elevation: "normal", adjacent: ["C"] },
    { id: "D", capacity: 4, elevation: "normal", adjacent: ["A"] },
  ];
  expect([...withTeleporterAdjacency(mixed).find((a) => a.id === "A")!.adjacent].sort()).toEqual([
    "C",
    "D",
  ]);
});

it("跨橙星移动成立；非橙星不能借传送跨孤岛", () => {
  const battleAreas = areas();
  expect(distance(battleAreas, "B", "H")).toBe(2);
  expect(distance(battleAreas, "B", "E")).toBe(3);
  expect(distance(battleAreas, "G", "A")).toBe(2);
  const moved = applyCommand(battleAt("B", "H"), {
    type: "moveHero",
    actorId: "h0",
    path: ["C", "H"],
  });
  expect(moved.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(moved.state.battle!.entities.find((e) => e.id === "h0")!.areaId).toBe("H");
  const blocked = applyCommand(battleAt("B", "E"), {
    type: "moveHero",
    actorId: "h0",
    path: ["E"],
  });
  expect(blocked.events.some((e) => e.type === "commandRefused")).toBe(true);
});

it("英雄穿过橙星区逐步压力 +1；非橙星路径不触发", () => {
  const through = applyCommand(battleAt("G", "A"), {
    type: "moveHero",
    actorId: "h0",
    path: ["F", "A"],
  });
  expect(through.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(through.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(2);
  expect(
    through.events.filter(
      (e) => e.type === "areaStressResolved" && e.message.includes("Teleporters"),
    ),
  ).toHaveLength(2);
  const physical = applyCommand(battleAt("B", "C"), {
    type: "moveHero",
    actorId: "h0",
    path: ["C"],
  });
  expect(physical.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(1);
  const replay = applyCommand(battleAt("G", "A"), {
    type: "moveHero",
    actorId: "h0",
    path: ["F", "A"],
  });
  expect(replay.state.battle!.rngCursor).toBe(through.state.battle!.rngCursor);
  expect(replay.events.filter((e) => e.type === "areaStressResolved")).toEqual(
    through.events.filter((e) => e.type === "areaStressResolved"),
  );
});

it("橙星虚拟邻接使跨岛攻击距离可达", () => {
  const battleAreas = areas();
  expect(distance(battleAreas, "D", "H")).toBe(2);
  expect(distance(battleAreas, "B", "F")).toBe(2);
});

it("R-286：离开橙星区不触发压力；多次经过橙星区每次分别 +1 压力", () => {
  // 1) 从橙星区 C 离开到非橙星区 B → 0 压力
  const leaving = applyCommand(battleAt("C", "A"), {
    type: "moveHero",
    actorId: "h0",
    path: ["B"],
  });
  expect(leaving.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(leaving.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(0);

  // 2) 单次移动多次经过橙星区（B → C → F → C，速度给 3）→ 触发 3 次（+3 压力）
  const fastState = battleAt("B", "E");
  const boosted: GameState = {
    ...fastState,
    battle: {
      ...fastState.battle!,
      heroStats: fastState.battle!.heroStats!.map((s) => ({ ...s, speed: 3 })),
    },
  };
  const multi = applyCommand(boosted, {
    type: "moveHero",
    actorId: "h0",
    path: ["C", "F", "C"],
  });
  expect(multi.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(multi.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(3);
  expect(
    multi.events.filter(
      (e) => e.type === "areaStressResolved" && e.message.includes("Teleporters"),
    ),
  ).toHaveLength(3);
});

it("R-286：非 moveHero 位移（技能位移/Push/Pull 与大怪挤占）进入橙星区同样触发 +1 压力", () => {
  // 1) 技能位移（shuffle）将英雄从 B 推入橙星区 C → +1 压力
  const shuffleBase = battleAt("B", "B");
  const shuffleState: GameState = {
    ...shuffleBase,
    battle: {
      ...shuffleBase.battle!,
      shuffleIntents: [
        {
          entityId: "h0",
          move: { direction: "push", distance: 1 },
          relativeToId: "m0",
        },
      ],
      shuffleContinuation: {
        type: "heroSkillEmptyAreaResolved",
        actorId: "h0",
        skillId: "hero_skill:core:h01:p001",
        areaId: "B",
        roll: null,
        message: "test",
      },
    },
  };
  const shuffled = applyBattleShuffles(shuffleState, ["C"]);
  expect(shuffled.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(shuffled.state.battle!.entities.find((e) => e.id === "h0")!.areaId).toBe("C");
  expect(shuffled.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(1);

  // 2) 大怪 moveMonsterToRange（射程 0）挤占，将非目标英雄从满员区 B 挤入橙星区 C → +1 压力
  const largeBase = battleAt("B", "A");
  const baseHero = largeBase.battle!.entities.find((e) => e.id === "h0")!;
  const baseMonster = largeBase.battle!.entities.find((e) => e.id === "m0")!;
  const targetHero: BattleEntity = {
    ...baseHero,
    id: "h1",
    areaId: "B",
    stance: "aggressive",
  };
  const crowdAreas = largeBase.battle!.areas.map((a) => (a.id === "B" ? { ...a, capacity: 2 } : a));
  const crowdState: GameState = {
    ...largeBase,
    battle: {
      ...largeBase.battle!,
      monsters: [soldier, defender],
      areas: crowdAreas,
      entities: [
        baseHero,
        targetHero,
        {
          ...baseMonster,
          monsterCardId: defender.id,
          life: defender.life,
          areaId: "C",
          stanceSlots: 2,
        },
      ],
      encounter: {
        ...largeBase.battle!.encounter!,
        turn: { type: "monster", actorId: "m0" },
      },
      monsterAction: {
        actorId: "m0",
        skillSlot: 1,
        targetId: "h1",
        selectionRoll: null,
      },
    },
  };
  const crowded = moveMonsterToRange(
    crowdState,
    { type: "moveMonsterToRange", actorId: "m0" },
    "B",
    "h0->C",
  );
  expect(crowded.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(crowded.state.battle!.entities.find((e) => e.id === "h0")!.areaId).toBe("C");
  expect(crowded.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(1);
});
