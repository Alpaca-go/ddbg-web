import { applyPassiveStatus } from "../core/passive-runtime";
import { readHeroPassiveDefence } from "./battle-skill-status";
import { sirenShouldSummonAfterMonsterSkill } from "../../cove/bosses/siren/siren-combat-runtime";
import {
  readSummonMonsterCard,
  occupiedMonsterStanceIndexes,
  pickOpenMonsterStance,
  summonStanceSlotsFor,
  summonStanceAreaId,
} from "./battle-monster-summon";
import { passiveDamageWounds } from "../core/passive";
import { distance, skillTargetView, type BattleEntity } from "./battle";
import type { GameState } from "../core/command";
import type { PlayMonsterSkillCommand } from "./battle-monster";
import {
  readMonsterAttackView,
  resolveMonsterSkillEffects,
  type MonsterCardView,
  type MonsterCombatState,
} from "../core/monster-skill";
import { readPrintedTargets } from "../../core/heroes/hero-skill";
import { warrensRoomAttackBonus } from "../../warrens/rooms/room-effects-runtime";
import { monsterCombatThreatDamageBonus } from "../../core/bosses/threat-passive-runtime";
import { alphaSwineCritBonus } from "../../warrens/quests/p012-alpha-swine";
import {
  stygianBossCritApplies,
  warrensStygianBossCritBonus,
} from "../../core/bosses/stygian-boss-crit";

const stances = ["aggressive", "defensive", "ranged", "support"];

/** 预告和正式结算共用受击顺序与修正。单体攻击不按姿态重选。 */
export function monsterAttackContexts(
  state: GameState,
  battle: NonNullable<GameState["battle"]>,
  actor: BattleEntity,
  primary: BattleEntity,
  card: MonsterCardView,
  max: number,
  command: Pick<PlayMonsterSkillCommand, "shuffleChoice" | "shuffleChoices">,
) {
  const candidates = battle.entities.filter(
    (e) => e.side === "hero" && !e.dead && e.areaId === primary.areaId,
  );
  if (max > 1 && candidates.some((e) => !e.stance || !stances.includes(e.stance)))
    return "多目标排序缺少已核实姿态";
  const hasGuardInArea = candidates.some((e) => e.guard);
  const keepPrimaryFirst = (!hasGuardInArea || primary.guard) && candidates.length > max;
  const targets =
    max === 1
      ? [primary]
      : [...candidates]
          .sort(
            (a, b) =>
              (keepPrimaryFirst ? Number(b.id === primary.id) - Number(a.id === primary.id) : 0) ||
              Number(b.guard) - Number(a.guard) ||
              stances.indexOf(a.stance!) - stances.indexOf(b.stance!),
          )
          .slice(0, max)
          .sort(
            (a, b) =>
              Number(b.guard) - Number(a.guard) ||
              stances.indexOf(a.stance!) - stances.indexOf(b.stance!),
          );
  const steps = distance(battle.areas, actor.areaId, primary.areaId);
  if (steps === null) return "英雄目标区域不可达";
  const heights = { low: 0, normal: 1, high: 2 };
  const ids = new Set(targets.map((e) => e.id));
  const neighbors = candidates
    .filter((e) => !ids.has(e.id))
    .map((e) => ({ ...e, stress: e.stress! }));
  const contexts: MonsterCombatState[] = targets.map((target) => ({
    actor: {
      id: actor.id,
      wounds: actor.wounds,
      ...(actor.buffStacks === undefined ? {} : { buffStacks: actor.buffStacks }),
      ...(actor.shuffleResist === undefined ? {} : { shuffleResist: actor.shuffleResist }),
    },
    target: skillTargetView(target, battle),
    areaDistance: steps,
    ...(battle.areas.some((area) => area.id === target.areaId && area.monsterAttackAccuracyBonus)
      ? { roomAccuracyBonus: 1 as const }
      : {}),
    light: battle.light,
    ...(max > 1 ? { targetsInArea: targets.length } : {}),
    targetAreaLower:
      heights[battle.areas.find((a) => a.id === actor.areaId)!.elevation] >
      heights[battle.areas.find((a) => a.id === primary.areaId)!.elevation],
    guardedHeroOmitted:
      !targets.some((e) => e.guard) &&
      battle.entities.some((e) => e.side === "hero" && !e.dead && e.guard),
    untargetedHeroesBesideTarget: neighbors,
    ...(((max > 1 ? command.shuffleChoices?.[target.id] : undefined) ?? command.shuffleChoice) ===
    undefined
      ? {}
      : {
          shuffleChoice:
            (max > 1 ? command.shuffleChoices?.[target.id] : undefined) ?? command.shuffleChoice,
        }),
    threatFlatDamageBonus: monsterCombatThreatDamageBonus(state.dungeon, card),
    roomDamageBonus: warrensRoomAttackBonus(state, actor.id),
    stygianBossCrit: stygianBossCritApplies(state.dungeon?.mode, card.id),
    questMonsterCritBonus:
      alphaSwineCritBonus(state.dungeon, card.id) +
      warrensStygianBossCritBonus(state.dungeon, card.id),
  }));
  return { targets, contexts };
}

/** 仅枚举公开骰面，绝不取下一骰。位置、可选饰品及后续触发可能改变结果。 */
export function monsterForecast(state: GameState) {
  const b = state.battle,
    a = b?.monsterAction;
  if (!b || !a || a.selfAfterMove || b.shuffleIntents.length) return [];
  const actor = b.entities.find((e) => e.id === a.actorId && !e.dead),
    primary = b.entities.find((e) => e.id === a.targetId && e.side === "hero" && !e.dead);
  const card = b.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (!actor || !primary || !card) return [];
  const attack = readMonsterAttackView(card, a.skillSlot);
  if (attack.status === "refused") return [];
  const count = readPrintedTargets(attack.view);
  const plan = monsterAttackContexts(
    state,
    b,
    actor,
    primary,
    card,
    count.kind === "exact" ? count.max : 1,
    {},
  );
  if (typeof plan === "string") return [];
  return plan.contexts.map((ctx, i) => {
    const target = plan.targets[i]!;
    const results = a.positioned
      ? Array.from({ length: attack.noAttackRoll ? 1 : 10 }, (_, j) =>
          resolveMonsterSkillEffects(card, a.skillSlot, ctx, j + 1),
        )
      : [];
    const rows = results.flatMap((r) =>
      r.status === "resolved" && !r.resolution.skipped.length ? [r.resolution] : [],
    );
    const valid = rows.length > 0 && rows.length === results.length;
    const wounds = (crit: boolean) => [
      ...new Set(
        rows
          .filter((r) => r.outcome !== "miss" && (r.outcome === "crit") === crit)
          .map((r) => Math.max(0, r.wounds - target.wounds)),
      ),
    ];
    const statuses = rows.flatMap((r) => r.targetStatusEffects ?? []);
    const followUps = statuses.flatMap((s) => {
      const applied = applyPassiveStatus(
        { ...target, statusStacks: target.statusStacks ?? [] },
        s,
        "target",
        readHeroPassiveDefence(b, target),
      );
      if (applied.status !== "resolved" || !applied.wounds.length) return [];
      return [{ kind: s.kind, extra: applied.wounds.reduce((a, n) => a + n, 0) }];
    });
    const damageBonus = passiveDamageWounds(target).reduce((n, w) => n + w, 0);
    return {
      id: target.id,
      primary: target.id === a.targetId,
      estimate: valid
        ? {
            ...(followUps.length && {
              followUps: followUps.filter(
                (s, i) => followUps.findIndex((t) => t.kind === s.kind) === i,
              ),
            }),
            ...(damageBonus > 0 && { damageBonus }),
            normal: wounds(false),
            critical: wounds(true),
            hits: rows.filter((r) => r.outcome !== "miss").length,
            total: rows.length,
            statuses: statuses.filter(
              (s, i) =>
                statuses.findIndex(
                  (t) => t.kind === s.kind && t.amount === s.amount && t.duration === s.duration,
                ) === i,
            ),
            disease: rows.some((r) => r.targetDisease),
            shuffle: rows.some((r) => r.targetShuffle),
            stress: rows.some((r) => (r.targetStress ?? 0) > (target.stress ?? 0)),
          }
        : null,
    };
  });
}

/** 使用正式召唤的姿态位算法，只报告当前空位。攻击和位移后仍会重新检查。 */
export function sirenSummonHint(state: GameState) {
  const b = state.battle,
    a = b?.monsterAction;
  if (!b || !a) return;
  const plan = sirenShouldSummonAfterMonsterSkill(state, a.actorId, a.skillSlot);
  if (!plan) return;
  const card = readSummonMonsterCard(state, b, plan.cardId);
  if (!card) return;
  const occupied = occupiedMonsterStanceIndexes(b);
  const stance = pickOpenMonsterStance(occupied, summonStanceSlotsFor(card));
  const area = stance && summonStanceAreaId(b, stance);
  const name =
    state.dungeon?.battleCatalog?.monsters.find((m) => m.id === plan.cardId)?.name ?? "怪物";
  return (
    "招式后尝试召唤 " +
    name +
    " · 姿态空位 " +
    (4 - occupied.size) +
    (stance ? (area ? " · 优先 " + area + " 区" : "") : " · 当前无法放下")
  );
}
