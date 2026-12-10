import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { monsterPoolCatalogValidForLocation } from "../core/monster-pool-validation";
import trinketSource from "../../../../data/normalized/corebox/trinket.json";
import wealdMediumSource from "../../../../data/normalized/extension/weald/monster_medium.json";
import wealdLargeSource from "../../../../data/normalized/extension/weald/monster_large.json";
import { ruinsMonsterPoolThrough } from "../../../../data/src/core/monsters/monster-pool";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import type { DungeonState } from "../dungeon/dungeon";
import { dungeonMonsterPoolThrough } from "../core/monster-pool-runtime";
import { createWealdHigherMonsterPoolState } from "../../weald/monsters/higher-monster-pool";
import { createWealdLevelOneMonsterPoolState } from "../../weald/monsters/monster-pool";
import { createCoveHigherMonsterPoolState } from "../../cove/monsters/higher-monster-pool";
import { createCoveLevelOneMonsterPoolState } from "../../cove/monsters/monster-pool";
import {
  switchTrinketDungeonLevel,
  trinketPoolProblem,
  type TrinketPool,
} from "../trinkets/trinket-acquisition";

const trinkets = normalizedTrinketFileSchema.parse(trinketSource).cards;
type MonsterPool = NonNullable<DungeonState["monsterPool"]>;
export type ActPoolSwitch =
  | { readonly kind: "blocked"; readonly reason: string }
  | { readonly kind: "ready"; readonly monsterPool: MonsterPool; readonly trinkets: TrinketPool };

/** 只切换池数据，不检查胜利、不洗牌、不消费RNG或写入GameState。 */
export function switchRuinsActPools(
  fromLevel: 1 | 2,
  monsterPool: MonsterPool,
  trinketPool: TrinketPool,
  heroes: DungeonState["heroes"],
): ActPoolSwitch {
  const blocked = (reason: string): ActPoolSwitch => ({ kind: "blocked", reason });
  if (
    ![1, 2].includes(fromLevel) ||
    !monsterPoolCatalogValidForLocation(monsterPool, "ruins", fromLevel) ||
    monsterPool.active
  )
    return blocked("升幕需要完整怪物目录、有效源等级且无活动遭遇");
  const removed = monsterPool.permanentlyRemovedCombatCardIds ?? [];
  const oldCatalog = ruinsMonsterPoolThrough(monsterPool.cards, fromLevel);
  if (
    new Set(removed).size !== removed.length ||
    removed.some((id) => !oldCatalog.some((m) => m.cardId === id))
  )
    return blocked("怪物永久移出记录重复或含非当前/先前等级卡牌");
  const expected = dungeonMonsterPoolThrough(monsterPool, fromLevel).map((m) => m.instanceId);
  if (monsterPool.remaining === null && monsterPool.discarded.length)
    return blocked("未初始化怪物堆不能同时有弃牌");
  const actual = [...(monsterPool.remaining ?? expected), ...monsterPool.discarded];
  if (
    actual.length !== expected.length ||
    new Set(actual).size !== actual.length ||
    actual.some((id) => !expected.includes(id))
  )
    return blocked("怪物池缺失、重复、含未来等级或已永久移出实例");
  if (trinketPool.level !== fromLevel) return blocked("饰品池等级与升幕源等级不符");
  const issue = trinketPoolProblem(trinketPool, heroes);
  if (issue) return blocked(issue);
  const nextLevel = (fromLevel + 1) as 2 | 3;
  const switched = switchTrinketDungeonLevel(trinketPool, trinkets, nextLevel);
  if ("reason" in switched) return blocked(switched.reason);
  const afterIssue = trinketPoolProblem(switched, heroes);
  if (afterIssue) return blocked(afterIssue);
  // 保留旧实例的相对顺序；后续执行器再规定的时点统一洗牌。
  const added = dungeonMonsterPoolThrough(monsterPool, nextLevel)
    .filter((m) => !oldCatalog.some((old) => old.instanceId === m.instanceId))
    .map((m) => m.instanceId);
  return {
    kind: "ready",
    monsterPool: { ...monsterPool, remaining: [...actual, ...added], discarded: [], active: null },
    trinkets: switched,
  };
}

/** W3：Weald 地点升幕切换怪物与饰品池（生产 higher-v1 栈）。 */
export function switchWealdActPools(
  fromLevel: 1 | 2,
  monsterPool: MonsterPool,
  trinketPool: TrinketPool,
  heroes: DungeonState["heroes"],
  contentPacks: readonly ContentPackId[],
): ActPoolSwitch {
  return switchExpansionActPools(
    "weald",
    fromLevel,
    monsterPool,
    trinketPool,
    heroes,
    contentPacks,
  );
}

export function switchExpansionActPools(
  location: "weald" | "cove" | "warrens",
  fromLevel: 1 | 2,
  monsterPool: MonsterPool,
  trinketPool: TrinketPool,
  heroes: DungeonState["heroes"],
  contentPacks: readonly ContentPackId[],
): ActPoolSwitch {
  const blocked = (reason: string): ActPoolSwitch => ({ kind: "blocked", reason });
  if (!contentPacks.includes(location)) return blocked(`${location} 升幕须已选对应扩展包`);
  if (
    ![1, 2].includes(fromLevel) ||
    monsterPool.location !== location ||
    !monsterPoolCatalogValidForLocation(monsterPool, location, fromLevel) ||
    monsterPool.active
  )
    return blocked(`升幕需要完整 ${location} 怪物目录、有效源等级且无活动遭遇`);
  if (fromLevel === 1 && monsterPool.wealdSourceVersion === "higher-v1")
    return blocked("I 级升幕不能从高等级怪物版本状态提交");
  const removed = monsterPool.permanentlyRemovedCombatCardIds ?? [];
  const expected = dungeonMonsterPoolThrough(monsterPool, fromLevel).map((m) => m.instanceId);
  const oldCatalog = dungeonMonsterPoolThrough(
    { ...monsterPool, permanentlyRemovedCombatCardIds: [] },
    fromLevel,
  );
  const earlierCatalog =
    fromLevel === 2
      ? dungeonMonsterPoolThrough(
          location === "cove"
            ? createCoveLevelOneMonsterPoolState({ core: monsterPool.cards, contentPacks })
            : location === "warrens"
              ? { cards: monsterPool.cards, location: "warrens", warrensSourceVersion: "mixed-v1" }
              : createWealdLevelOneMonsterPoolState({
                  core: monsterPool.cards,
                  medium: wealdMediumSource,
                  large: wealdLargeSource,
                  contentPacks,
                }),
          1,
        )
      : [];
  if (
    new Set(removed).size !== removed.length ||
    removed.some((id) => ![...oldCatalog, ...earlierCatalog].some((m) => m.cardId === id))
  )
    return blocked("怪物永久移出记录重复或含非当前/先前等级卡牌");
  if (monsterPool.remaining === null && monsterPool.discarded.length)
    return blocked("未初始化怪物堆不能同时有弃牌");
  const actual = [...(monsterPool.remaining ?? expected), ...monsterPool.discarded];
  if (
    actual.length !== expected.length ||
    new Set(actual).size !== actual.length ||
    actual.some((id) => !expected.includes(id))
  )
    return blocked("怪物池缺失、重复、含未来等级或已永久移出实例");
  if (trinketPool.level !== fromLevel) return blocked("饰品池等级与升幕源等级不符");
  const issue = trinketPoolProblem(trinketPool, heroes);
  if (issue) return blocked(issue);
  const nextLevel = (fromLevel + 1) as 2 | 3;
  const switched = switchTrinketDungeonLevel(trinketPool, trinkets, nextLevel);
  if ("reason" in switched) return blocked(switched.reason);
  const afterIssue = trinketPoolProblem(switched, heroes);
  if (afterIssue) return blocked(afterIssue);
  const createHigher =
    location === "cove" ? createCoveHigherMonsterPoolState : createWealdHigherMonsterPoolState;
  // Warrens 回村升幕时先使用遗迹怪物池，选定下趟任务后再重建地点牌堆。
  const higher =
    location === "warrens"
      ? { cards: monsterPool.cards, location: "ruins" as const }
      : createHigher({ core: monsterPool.cards, contentPacks, level: nextLevel });
  const retainedRemovals =
    location === "warrens"
      ? removed.filter((id) =>
          dungeonMonsterPoolThrough(higher, nextLevel).some((m) => m.cardId === id),
        )
      : removed;
  const nextExpected = dungeonMonsterPoolThrough(
    { ...higher, permanentlyRemovedCombatCardIds: retainedRemovals },
    nextLevel,
  ).map((m) => m.instanceId);
  const carry = actual.filter((id) => nextExpected.includes(id));
  const added = nextExpected.filter((id) => !carry.includes(id));
  const nextPool: MonsterPool = {
    ...higher,
    ...(monsterPool.permanentlyRemovedCombatCardIds
      ? { permanentlyRemovedCombatCardIds: retainedRemovals }
      : {}),
    remaining: [...carry, ...added],
    discarded: [],
    active: null,
  };
  return {
    kind: "ready",
    monsterPool: nextPool,
    trinkets: switched,
  };
}
