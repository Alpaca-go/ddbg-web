import type { BattleEntity, BattleState } from "../../shared/battle/battle";
import type { GameState } from "../../shared/core/command";
import { statusProjection } from "../../shared/core/status";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";

function echoStress(state: GameState): number {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "echo" ? e.mirrorStress : 0;
}

function inEchoArea(battle: BattleState, entity: BattleEntity): boolean {
  return !!battle.areas.find((a) => a.id === entity.areaId)?.coveEcho;
}

/** 英雄在 Echo 区受到治疗或增益时，存活怪物获得同等增益；Stygian 额外 +1 压力。 */
export function applyCoveEchoMirror(
  state: GameState,
  heroId: string,
  options: { readonly healWounds?: number; readonly buffDuration?: number },
): GameState {
  if (!coveMechanicsActive(state) || !coveRoomEffectActive(state, "echo")) return state;
  const b = state.battle!;
  const hero = b.entities.find((e) => e.id === heroId);
  if (!hero || hero.dead || hero.side !== "hero" || !inEchoArea(b, hero)) return state;
  const heal = options.healWounds ?? 0;
  const buff = options.buffDuration ?? 0;
  if (heal <= 0 && buff <= 0) return state;
  let entities = b.entities.map((e) => {
    if (e.side !== "monster" || e.dead) return e;
    let next = e;
    if (heal > 0 && Number.isSafeInteger(e.life))
      next = { ...next, wounds: Math.max(0, next.wounds - heal) };
    if (buff > 0) {
      const stacks = [...(next.statusStacks ?? []), { kind: "buff" as const, remaining: buff }];
      next = { ...next, statusStacks: stacks, ...statusProjection(stacks, next.innateProtection) };
    }
    return next;
  });
  const mirroredBattle: BattleState = { ...b, entities };
  let nextState: GameState = { ...state, battle: mirroredBattle };
  const stress = echoStress(state);
  if (stress > 0) {
    const passive = triggerBattlePassive(
      mirroredBattle,
      state.seed,
      [heroId],
      { type: "stress", amount: stress },
    );
    if (passive.status !== "refused") {
      const pressure = resolveBattlePressure({
        state: { ...nextState, battle: passive.battle },
        events: passive.events,
      });
      if (!pressure.events.some((e) => e.type === "commandRefused")) nextState = pressure.state;
    }
  }
  return nextState;
}

function buffRemainingSum(entity: BattleEntity): number {
  return (entity.statusStacks ?? [])
    .filter((s) => s.kind === "buff")
    .reduce((n, s) => n + (s.remaining ?? 0), 0);
}

/** 任意战斗实体更新后对比治疗/增益，触发 Echo（技能、补给、房间效果等）。 */
export function withCoveEchoAfterBattleUpdate(
  state: GameState,
  before: readonly BattleEntity[],
): GameState {
  const after = state.battle?.entities;
  if (!after) return state;
  return applyCoveEchoEntityDelta(state, before, after);
}

/** 对比技能结算前后英雄实体，对 Echo 区治疗/增益触发镜像。 */
export function applyCoveEchoEntityDelta(
  state: GameState,
  before: readonly BattleEntity[],
  after: readonly BattleEntity[],
): GameState {
  let next = state;
  for (const hero of after.filter((e) => e.side === "hero" && !e.dead)) {
    const prev = before.find((e) => e.id === hero.id);
    if (!prev) continue;
    const healWounds = Math.max(0, prev.wounds - hero.wounds);
    const buffDelta = Math.max(0, buffRemainingSum(hero) - buffRemainingSum(prev));
    if (healWounds > 0 || buffDelta > 0) {
      const opts: { healWounds?: number; buffDuration?: number } = {};
      if (healWounds > 0) opts.healWounds = healWounds;
      if (buffDelta > 0) opts.buffDuration = buffDelta;
      next = applyCoveEchoMirror(next, hero.id, opts);
    }
  }
  return next;
}