import { questDistributionById } from "../../../../data/src/shared/quests/basic-quests";
import { expect, it } from "vitest";
import { questMapP001 as layout } from "../../../../data/tests/helpers/quest-map-p001";
import roomData from "../../../../data/normalized/corebox/room.json";
import poolData from "../../../../data/normalized/corebox/monster_pool.json";
import { roomFileSchema } from "../../../../data/src/core/rooms/room";
import {
  monsterPoolFileSchema,
  ruinsMonsterPool,
} from "../../../../data/src/core/monsters/monster-pool";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import type { GameState } from "../../../src/shared/core/command";
import { applyCommand } from "../../../src/shared/core/command";
import { FLESH_II_SCRIPT_ID } from "../../../src/warrens/bosses/flesh/flesh-higher";
const distribution = questDistributionById("quest:p001");

const cards = monsterPoolFileSchema.parse(poolData).cards;
function setup(seed = 11): GameState {
  const s = createDungeonSandbox(
    seed,
    layout,
    distribution,
    "radiant",
    "D",
    undefined,
    [],
    { dungeonLevel: 1, light: 5, provisions: [] },
    undefined,
    roomFileSchema.parse(roomData).cards,
    cards,
  );
  return {
    ...s,
    dungeon: {
      ...s.dungeon!,
      phase: "awaitingRoom",
      rooms: s.dungeon!.rooms.map((r) => (r.id === "D" ? { ...r, kind: "treasure" } : r)),
    },
  };
}
const room = (s: GameState) => applyCommand(s, { type: "prepareDungeonBattle" }).state;
const draw = (s: GameState) => applyCommand(s, { type: "prepareDungeonMonsters" });

it("Bigger Troubles 显示首位部署名称，原卡编号只在详情出现", () => {
  const fixture = room(setup());
  const result = draw({
    ...fixture,
    dungeon: {
      ...fixture.dungeon!,
      contentPacks: ["core", "warrens"],
      activeBossThreatScriptId: FLESH_II_SCRIPT_ID,
    },
  });
  const monster = result.state.dungeon?.monsterPool?.active?.monsters[0];
  expect(monster?.stanceSlots).toBe(2);
  const card = cards.find((c) => c.combatCardId === monster?.cardId)!;
  expect(result.events[0]?.message).toContain(card.name);
  expect(result.events[0]?.message).not.toContain(monster!.cardId);
  expect(result.events[0]?.detail).toContain(monster!.cardId);
});

it("错配板块与不在真实房间抽牌记录的Torture都不能抽怪物，保留原房间牌和游标", () => {
  const original = room(setup()),
    d = original.dungeon!,
    pool = d.roomCards!;
  for (const active of [
    { ...pool.active!, tileId: "room_tile:ruins:02" },
    { ...pool.active!, cardId: "room:ruins:02", tileId: "room_tile:ruins:02" },
  ]) {
    const state = { ...original, dungeon: { ...d, roomCards: { ...pool, active } } };
    const before = structuredClone(state);
    const result = draw(state);
    expect(result.state).toBe(state);
    expect(result.events[0]!.type).toBe("commandRefused");
    expect(state).toEqual(before);
    expect(result.state.dungeon!.monsterPool!.active).toBeNull();
    expect(result.state.dungeon!.cursor).toBe(d.cursor);
  }
});

it("真实种子+命令可回放，完整42张只洗一次；部署+弃牌+余牌守恒，未执行战斗/奖励", () => {
  const s = room(setup()),
    before = structuredClone(s);
  expect(s.dungeon!.roomCards!.active!.tileId).toBe("room_tile:ruins:01");
  const result = draw(s),
    d = result.state.dungeon!,
    p = d.monsterPool!;
  expect(result).toEqual(draw(room(setup())));
  expect(s).toEqual(before);
  expect(d.cursor).toBe(s.dungeon!.cursor + 41);
  expect(result.events[0]!.message).toContain(
    `抽取 ${42 - p.remaining!.length} 张，部署 ${p.active!.monsters.length} 只守卫`,
  );
  expect(p.active!.monsters.reduce((n, m) => n + m.stanceSlots, 0)).toBe(4);
  const ids = [...p.remaining!, ...p.discarded, ...p.active!.monsters.map((m) => m.instanceId)];
  expect(ids.sort()).toEqual(
    ruinsMonsterPool(cards, 1)
      .map((m) => m.instanceId)
      .sort(),
  );
  expect(d).toMatchObject({ position: "D", phase: "awaitingRoom", gold: 0 });
  expect(d.heroes).toEqual(s.dungeon!.heroes);
  expect(d.explorationSetup).toEqual(s.dungeon!.explorationSetup);
  expect(d.rooms.find((r) => r.id === "D")!.cleared).toBeUndefined();
  expect(result.state.battle).toBeUndefined();
  for (const type of [
    "prepareDungeonMonsters",
    "prepareDungeonBattle",
    "beginDungeonExploration",
    "beginDungeonBacktrack",
  ] as const)
    expect(applyCommand(result.state, { type }).state).toBe(result.state);
});

it("不筛牌：42实例均可抽到，包括Small和Large；基础字段全获批，部署保持守恒", () => {
  const seen = new Set<string>();
  let large = false,
    blocked = false,
    displaced = false;
  for (let seed = 1; seed <= 1400; seed++) {
    const s = room(setup(seed));
    if (!s.dungeon!.roomCards!.active!.tileId) continue;
    const p = draw(s).state.dungeon!.monsterPool!;
    for (const m of p.active!.monsters) {
      seen.add(m.instanceId);
      large ||= m.stanceSlots === 2;
    }
    displaced ||= p.discarded.length > 0;
    blocked ||= p.active!.blockedReason.includes("待核实战斗字段");
    const ids = [...p.remaining!, ...p.discarded, ...p.active!.monsters.map((m) => m.instanceId)];
    expect(ids).toHaveLength(42);
    expect(new Set(ids).size).toBe(42);
    // 42 实例与大小怪物／挤出均已覆盖后停止，无需重复已覆盖种子。
    if (seen.size === 42 && large && displaced) break;
  }
  expect(seen.size).toBe(42);
  expect([large, blocked, displaced]).toEqual([true, false, true]);
});

it("错误入口、未获批板块、缺目录/错等级/陈旧牌堆均原子拒绝，不消费RNG", () => {
  const s = room(setup()),
    d = s.dungeon!,
    p = d.monsterPool!;
  const badStates: GameState[] = [
    setup(),
    {
      ...s,
      dungeon: {
        ...d,
        roomCards: {
          ...d.roomCards!,
          active: { ...d.roomCards!.active!, tileId: "room_tile:unapproved" },
        },
      },
    },
    { ...s, dungeon: { ...d, phase: "ready" } },
    { ...s, dungeon: { ...d, explorationSetup: { ...d.explorationSetup!, dungeonLevel: 2 } } },
    { ...s, dungeon: { ...d, monsterPool: { ...p, cards: cards.slice(1) } } },
    { ...s, dungeon: { ...d, monsterPool: { ...p, remaining: ["monster-deck:p001"] } } },
    { ...s, dungeon: { ...d, roomCards: { ...d.roomCards!, deck: [] } } },
    {
      ...s,
      dungeon: {
        ...d,
        roomCards: { ...d.roomCards!, active: { ...d.roomCards!.active!, roomId: "G" } },
      },
    },
  ];
  for (const bad of badStates) {
    expect(draw(bad).state).toBe(bad);
    expect(draw(bad).events[0]!.type).toBe("commandRefused");
  }
});
