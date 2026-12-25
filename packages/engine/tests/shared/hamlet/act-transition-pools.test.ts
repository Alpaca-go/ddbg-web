import { expect, it } from "vitest";
import {
  switchExpansionActPools,
  switchRuinsActPools,
} from "../../../src/shared/hamlet/act-transition-pools";
import wealdMediumSource from "../../../../data/normalized/extension/weald/monster_medium.json";
import wealdLargeSource from "../../../../data/normalized/extension/weald/monster_large.json";
import { createWealdLevelOneMonsterPoolState } from "../../../src/weald/monsters/monster-pool";
import { createCoveLevelOneMonsterPoolState } from "../../../src/cove/monsters/monster-pool";
import { createWarrensMonsterPoolState } from "../../../src/warrens/monsters/monster-pool";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { dungeonMonsterPoolThrough } from "../../../src/shared/core/monster-pool-runtime";
import {
  trinketPoolProblem,
  type TrinketPool,
} from "../../../src/shared/trinkets/trinket-acquisition";

const d = createCoreDungeonQuest(1, "quest:p001", "radiant", coreParty, coreQuestSources).dungeon!;
const base = d.monsterPool!;
const expected = dungeonMonsterPoolThrough(base, 1).map((m) => m.instanceId);
const pool = { ...base, remaining: expected.slice(2), discarded: expected.slice(0, 2) };
const held: TrinketPool = {
  ...d.trinkets!,
  held: [{ cardId: "trinket:p001", heroId: d.heroes[0]!.id, face: "inverted" }],
  deck: d.trinkets!.cards.map((c) => c.id).filter((id) => id !== "trinket:p001"),
};

it("I→II合并旧堆/弃牌后加11张；II→III再加9张，保留倒置持牌与旧饰品分区", () => {
  const before = structuredClone({ pool, held });
  const second = switchRuinsActPools(1, pool, held, d.heroes);
  expect(second.kind).toBe("ready");
  if (second.kind !== "ready") throw new Error(second.reason);
  expect(second.monsterPool.remaining).toHaveLength(53);
  expect(second.monsterPool.remaining!.slice(0, 42)).toEqual([
    ...pool.remaining,
    ...pool.discarded,
  ]);
  expect(second.monsterPool.discarded).toEqual([]);
  expect(second.trinkets.held).toEqual(held.held);
  expect(second.trinkets.inactive?.map((p) => p.level)).toEqual([1]);
  expect(trinketPoolProblem(second.trinkets, d.heroes)).toBeNull();
  const third = switchRuinsActPools(2, second.monsterPool, second.trinkets, d.heroes);
  expect(third.kind).toBe("ready");
  if (third.kind !== "ready") throw new Error(third.reason);
  expect(third.monsterPool.remaining).toHaveLength(62);
  expect(third.trinkets.held).toEqual(held.held);
  expect(third.trinkets.inactive?.map((p) => p.level)).toEqual([1, 2]);
  expect(trinketPoolProblem(third.trinkets, d.heroes)).toBeNull();
  expect({ pool, held }).toEqual(before);
});

it("永久移出的三张普通怪物两次升幕均不复活，目录保留完整24种", () => {
  const removed = { ...base, permanentlyRemovedCombatCardIds: ["monster_medium:p018"] };
  const first = switchRuinsActPools(
    1,
    { ...removed, remaining: null, discarded: [] },
    held,
    d.heroes,
  );
  expect(first.kind).toBe("ready");
  if (first.kind !== "ready") throw new Error(first.reason);
  expect(first.monsterPool.remaining).toHaveLength(50);
  const next = switchRuinsActPools(2, first.monsterPool, first.trinkets, d.heroes);
  if (next.kind !== "ready") throw new Error(next.reason);
  expect(next.monsterPool.remaining).toHaveLength(59);
  expect(next.monsterPool.cards).toHaveLength(24);
  expect(next.monsterPool.permanentlyRemovedCombatCardIds).toEqual(
    removed.permanentlyRemovedCombatCardIds,
  );
  expect(
    next.monsterPool.remaining!.some((id) =>
      [18, 19, 20].some((p) => id === `monster-deck:p0${p}`),
    ),
  ).toBe(false);
});

it("缺失/重复/未来/已移出实例、坏移出记录和饰品错级均拒绝且不改输入", () => {
  const altered = [
    { ...pool, remaining: pool.remaining.slice(1) },
    { ...pool, remaining: [...pool.remaining, pool.remaining[0]!] },
    { ...pool, remaining: [...pool.remaining.slice(1), "monster-deck:p049"] },
    { ...pool, permanentlyRemovedCombatCardIds: ["monster_medium:p018"] },
    { ...pool, permanentlyRemovedCombatCardIds: ["monster_medium:p018", "monster_medium:p018"] },
    { ...pool, permanentlyRemovedCombatCardIds: ["monster_medium:p050"] },
    { ...pool, remaining: null },
  ];
  for (const changed of altered) {
    const before = structuredClone(changed);
    expect(switchRuinsActPools(1, changed, held, d.heroes).kind).toBe("blocked");
    expect(changed).toEqual(before);
  }
  expect(switchRuinsActPools(2, pool, held, d.heroes).kind).toBe("blocked");
  expect(switchRuinsActPools(1, pool, { ...held, level: 2 }, d.heroes).kind).toBe("blocked");
  const display = {
    ...held,
    deck: held.deck!.filter((id) => id !== "trinket:p002"),
    display: ["trinket:p002"],
  };
  expect(trinketPoolProblem(display, d.heroes)).toBeNull();
  expect(switchRuinsActPools(1, pool, display, d.heroes).kind).toBe("blocked");
  expect(switchRuinsActPools(1, { ...pool, cards: pool.cards.slice(1) }, held, d.heroes).kind).toBe(
    "blocked",
  );
});

it("Weald 永久移出的怪物升幕 I→II→III 累积旧级且不复活", () => {
  const wealdPacks = ["core", "weald"] as const;
  const wealdPool = createWealdLevelOneMonsterPoolState({
    core: base.cards,
    medium: wealdMediumSource,
    large: wealdLargeSource,
    contentPacks: wealdPacks,
  });
  const levelOneAll = dungeonMonsterPoolThrough(wealdPool, 1);
  const removedId = levelOneAll[0]!.cardId;
  const removedCount = levelOneAll.filter((m) => m.cardId === removedId).length;
  const withRemoved = { ...wealdPool, permanentlyRemovedCombatCardIds: [removedId] };
  const first = switchExpansionActPools("weald", 1, withRemoved, held, d.heroes, wealdPacks);
  expect(first.kind).toBe("ready");
  if (first.kind !== "ready") throw new Error(first.reason);
  expect(first.monsterPool.permanentlyRemovedCombatCardIds).toEqual([removedId]);
  const actTwoPool = dungeonMonsterPoolThrough(first.monsterPool, 2);
  expect(actTwoPool.some((m) => m.cardId === removedId)).toBe(false);
  expect(actTwoPool.filter((m) => m.instanceId.startsWith("monster-deck:weald:"))).toHaveLength(17);
  expect(actTwoPool).toHaveLength(
    levelOneAll.length - removedCount + 7 + 3, // +7 Common II +3 Weald II
  );
  const second = switchExpansionActPools(
    "weald",
    2,
    first.monsterPool,
    first.trinkets,
    d.heroes,
    wealdPacks,
  );
  expect(second.kind).toBe("ready");
  if (second.kind !== "ready") throw new Error(second.reason);
  expect(second.monsterPool.permanentlyRemovedCombatCardIds).toEqual([removedId]);
  const actThreePool = dungeonMonsterPoolThrough(second.monsterPool, 3);
  expect(actThreePool.some((m) => m.cardId === removedId)).toBe(false);
  expect(actThreePool.filter((m) => m.instanceId.startsWith("monster-deck:weald:"))).toHaveLength(
    19,
  );
  expect(actThreePool).toHaveLength(actTwoPool.length + 7 + 2); // +7 Common III +2 Weald III
});

it("Cove 升幕 I→II→III 累积通用与当地怪物，永久移出实例不复活", () => {
  const covePacks = ["core", "cove"] as const;
  const covePool = createCoveLevelOneMonsterPoolState({
    core: base.cards,
    contentPacks: covePacks,
  });
  const levelOneAll = dungeonMonsterPoolThrough(covePool, 1);
  const removedId = levelOneAll[0]!.cardId;
  const removedCount = levelOneAll.filter((m) => m.cardId === removedId).length;
  const first = switchExpansionActPools(
    "cove",
    1,
    { ...covePool, permanentlyRemovedCombatCardIds: [removedId] },
    held,
    d.heroes,
    covePacks,
  );
  expect(first.kind).toBe("ready");
  if (first.kind !== "ready") throw new Error(first.reason);
  const actTwoPool = dungeonMonsterPoolThrough(first.monsterPool, 2);
  expect(actTwoPool.some((m) => m.cardId === removedId)).toBe(false);
  expect(actTwoPool.filter((m) => m.instanceId.startsWith("monster-deck:cove:"))).toHaveLength(19);
  expect(actTwoPool).toHaveLength(levelOneAll.length - removedCount + 7 + 2); // +7 Common II +2 Cove II
  const second = switchExpansionActPools(
    "cove",
    2,
    first.monsterPool,
    first.trinkets,
    d.heroes,
    covePacks,
  );
  expect(second.kind).toBe("ready");
  if (second.kind !== "ready") throw new Error(second.reason);
  const actThreePool = dungeonMonsterPoolThrough(second.monsterPool, 3);
  expect(actThreePool.some((m) => m.cardId === removedId)).toBe(false);
  expect(actThreePool.filter((m) => m.instanceId.startsWith("monster-deck:cove:"))).toHaveLength(
    22,
  );
  expect(actThreePool).toHaveLength(actTwoPool.length + 7 + 3); // +7 Common III +3 Cove III
});

it("Warrens II/III 幕累积通用与当地怪物，永久移出不复活，III 幕排除 I 级大型仍保留 II/III 级大型", () => {
  const warrensPacks = ["core", "warrens"] as const;
  const levelTwo = createWarrensMonsterPoolState({
    core: base.cards,
    contentPacks: warrensPacks,
    level: 2,
  });
  const actTwoPool = dungeonMonsterPoolThrough(levelTwo, 2);
  expect(actTwoPool.filter((m) => m.instanceId.startsWith("monster-deck:warrens:"))).toHaveLength(
    17,
  );
  expect(actTwoPool.some((m) => m.instanceId === "monster-deck:p018")).toBe(true); // Common I
  expect(actTwoPool.some((m) => m.instanceId === "monster-deck:p049")).toBe(true); // Common II Large

  const levelThree = createWarrensMonsterPoolState({
    core: base.cards,
    contentPacks: warrensPacks,
    level: 3,
  });
  const actThreePool = dungeonMonsterPoolThrough(levelThree, 3);
  expect(actThreePool.filter((m) => m.instanceId.startsWith("monster-deck:warrens:"))).toHaveLength(
    19,
  );
  expect(actThreePool.some((m) => m.instanceId === "monster-deck:p018")).toBe(true); // Common I
  expect(actThreePool.some((m) => m.instanceId === "monster-deck:p049")).toBe(true); // Common II Large
  expect(actThreePool.some((m) => m.instanceId === "monster-deck:p062")).toBe(true); // Common III Large

  const removedPool = {
    ...levelThree,
    permanentlyRemovedCombatCardIds: ["monster_medium:p018"],
  };
  expect(
    dungeonMonsterPoolThrough(removedPool, 3).some((m) => m.cardId === "monster_medium:p018"),
  ).toBe(false);

  const withoutLevelOneLarge = { ...levelThree, warrensExcludeLevelOneLarge: true as const };
  const filtered = dungeonMonsterPoolThrough(withoutLevelOneLarge, 3);
  expect(filtered.some((m) => m.cardId === "monster_large:p002")).toBe(false); // Common I Large excluded
  expect(filtered.some((m) => m.cardId === "monster_large:p003")).toBe(true); // Common II Large kept
  expect(filtered.some((m) => m.cardId === "monster_large:p004")).toBe(true); // Common III Large kept
  expect(filtered.some((m) => m.cardId === "monster_large:warrens:p008")).toBe(true); // Warrens II Large kept
  expect(filtered.some((m) => m.cardId === "monster_large:warrens:p001")).toBe(true); // Warrens II Large kept
});
