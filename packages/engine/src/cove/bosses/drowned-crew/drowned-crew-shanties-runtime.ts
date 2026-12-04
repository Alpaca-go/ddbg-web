import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { addStatusStack, statusProjection } from "../../../shared/core/status";
import {
  monsterStatusImmunities,
  monsterStatusResistances,
  type MonsterDefenceCard,
} from "../../../shared/core/monster-defence";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { DUNGEON_HERO_STANCES } from "../../../shared/dungeon/dungeon-stances";
import { readDungeonBossThreatScript } from "../../../core/bosses/threat-passive-runtime";
import { runBossHook } from "../../../core/bosses/hooks";
import type { BossThreatPassiveDungeonOk } from "../../../core/bosses/types";

const SHANTIES_TAG = new Set(["unholy", "eldritch"]);

function readShantiesDungeonPassive(state: GameState): BossThreatPassiveDungeonOk | null {
  const d = state.dungeon;
  if (!d) return null;
  const script = readDungeonBossThreatScript(d);
  if (!script) return null;
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  return passive.status === "ok" ? passive : null;
}

function monsterCard(
  battle: BattleState,
  entity: BattleEntity,
): (MonsterCardView & MonsterDefenceCard) | null {
  if (!entity.monsterCardId) return null;
  const card = battle.monsters?.find((entry) => entry.id === entity.monsterCardId);
  if (!card || card.verification.unverified) return null;
  return card;
}

function hasShantiesTag(card: MonsterCardView): boolean {
  return card.type_position_tags?.some((tag) => SHANTIES_TAG.has(tag.toLowerCase())) ?? false;
}

function applyTimedStatusToMonster(
  before: GameState,
  entityId: string,
  effect: { readonly kind: "buff" | "guard" | "protection"; readonly duration: number },
  message: string,
): ApplyResult {
  const battle = before.battle!;
  const entity = battle.entities.find((entry) => entry.id === entityId);
  const card = entity ? monsterCard(battle, entity) : null;
  if (!entity || entity.dead || entity.side !== "monster" || !card) {
    return rejectBattleCommand(before, "Shanties：生成目标无效（R-048）");
  }
  const resistances = monsterStatusResistances(card);
  const immunities = monsterStatusImmunities(card);
  if (!resistances || !immunities) {
    return rejectBattleCommand(before, "Shanties：怪物缺已确认抗性 / 免疫（R-048）");
  }
  const added = addStatusStack(
    entity.statusStacks ?? [],
    effect,
    effect.kind === "buff" ? "self" : "target",
    { resistances, immunities },
  );
  if (added.status === "refused") return rejectBattleCommand(before, added.reason);
  const entities = battle.entities.map((entry) =>
    entry.id === entityId
      ? {
          ...entry,
          statusStacks: added.stacks,
          ...statusProjection(added.stacks, entry.innateProtection),
        }
      : entry,
  );
  return {
    state: { ...before, battle: { ...battle, entities } },
    events: [{ type: "dungeonUpdated", message }],
  };
}

/** Merry Shanties：开战时场上 Unholy / Eldritch 怪物获得 Buff 2t。 */
export function applyDrownedCrewShantiesOnBattleStart(state: GameState): ApplyResult {
  const passive = readShantiesDungeonPassive(state);
  if (!passive || !state.battle) {
    return { state, events: [] };
  }
  const battle = state.battle;
  if (passive.effect !== "merryShantiesBuffOnBattleStart") {
    return applyDrownedCrewSpawnEffects({ state, events: [] }, new Set(), passive);
  }
  let current = state;
  const applied: string[] = [];
  for (const entity of battle.entities) {
    if (entity.dead || entity.side !== "monster") continue;
    const card = monsterCard(battle, entity);
    if (!card || !hasShantiesTag(card)) continue;
    const next = applyTimedStatusToMonster(
      current,
      entity.id,
      { kind: "buff", duration: passive.buffTurns },
      `迫近威胁 · Merry Shanties：${entity.id} Buff ${passive.buffTurns}t`,
    );
    if (next.events.some((event) => event.type === "commandRefused")) return next;
    current = next.state;
    applied.push(entity.id);
  }
  if (!applied.length) return { state, events: [] };
  return {
    state: current,
    events: [
      {
        type: "dungeonUpdated",
        message: `迫近威胁 · Merry Shanties：${applied.join("、")} Buff ${passive.buffTurns}t`,
      },
    ],
  };
}

function pickHighestLifeShantiesMonsters(
  battle: BattleState,
  oldIds: ReadonlySet<string>,
): BattleEntity[] {
  const spawned = battle.entities.filter((entity) => {
    if (entity.side !== "monster" || entity.dead || oldIds.has(entity.id)) return false;
    const card = monsterCard(battle, entity);
    return !!card && hasShantiesTag(card);
  });
  if (!spawned.length) return [];
  const bestLife = Math.max(
    ...spawned.map((entity) => {
      const card = monsterCard(battle, entity);
      return card?.life ?? entity.life ?? 0;
    }),
  );
  return spawned.filter((entity) => {
    const card = monsterCard(battle, entity);
    const life = card?.life ?? entity.life ?? 0;
    return life === bestLife;
  });
}

/** Haunted Shanties：新生成 Unholy / Eldritch 中 Life 最高者获得 Guard（Kyries：蓝盾 = guard）。 */
export function applyDrownedCrewShantiesOnMonsterSpawn(
  before: GameState,
  result: ApplyResult,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  const passive = readShantiesDungeonPassive(result.state);
  if (!passive) return result;
  const battleBefore = before.battle;
  const battleAfter = result.state.battle;
  if (!battleBefore?.encounter || !battleAfter?.encounter) return result;
  return applyDrownedCrewSpawnEffects(
    result,
    new Set(battleBefore.entities.map((entity) => entity.id)),
    passive,
  );
}

function applyDrownedCrewSpawnEffects(
  result: ApplyResult,
  oldIds: ReadonlySet<string>,
  passive: BossThreatPassiveDungeonOk,
): ApplyResult {
  const battleAfter = result.state.battle!;
  const spawned = battleAfter.entities.filter(
    (entity) => entity.side === "monster" && !entity.dead && !oldIds.has(entity.id),
  );
  if (!spawned.length) return result;

  if (passive.effect === "eldritchShantiesProtectionOnSpawn") {
    let current = result.state;
    const events = [...result.events];
    for (const entity of spawned) {
      const card = monsterCard(battleAfter, entity);
      if (!card || !hasShantiesTag(card)) continue;
      const next = applyTimedStatusToMonster(
        current,
        entity.id,
        { kind: "protection", duration: passive.protectionTurns },
        `迫近威胁 · Eldritch Shanties：${entity.id} Protection ${passive.protectionTurns}t`,
      );
      if (next.events.some((event) => event.type === "commandRefused")) return next;
      current = next.state;
      events.push(...next.events);
    }
    return { state: current, events };
  }

  if (passive.effect === "hauntedShantiesGuardOnSpawn") {
    let targets = pickHighestLifeShantiesMonsters(battleAfter, oldIds);
    if (!targets.length) return result;
    if (targets.length > 1 && battleAfter.coveShanties === true) {
      return {
        ...result,
        events: [
          ...result.events,
          {
            type: "dungeonUpdated",
            message: "Haunted Shanties：最高 Life 并列，Guard 分配待 Q-196",
          },
        ],
      };
    }
    if (targets.length > 1 && battleAfter.coveShanties === "stance-tie") {
      const frontStance = DUNGEON_HERO_STANCES.find((stance) =>
        targets.some((target) => target.stance === stance),
      );
      const frontmost = targets.filter((target) => target.stance === frontStance);
      if (targets.some((target) => !target.stance) || frontmost.length !== 1) {
        return rejectBattleCommand(
          result.state,
          "Haunted Shanties：并列目标缺少有效姿态位（Q-196）",
        );
      }
      targets = frontmost;
    }
    let current = result;
    for (const target of targets) {
      const next = applyTimedStatusToMonster(
        current.state,
        target.id,
        { kind: "guard", duration: passive.guardTurns },
        `迫近威胁 · Haunted Shanties：${target.id} Guard ${passive.guardTurns}t`,
      );
      if (next.events.some((event) => event.type === "commandRefused")) return next;
      current = { state: next.state, events: [...current.events, ...next.events] };
    }
    return current;
  }

  return result;
}
