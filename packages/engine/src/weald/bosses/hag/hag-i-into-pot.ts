import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import type {
  ApplyResult,
  GameState,
  MonsterSkillResolvedEvent,
} from "../../../shared/core/command";
import { compileMonsterEffectPlan } from "../../../shared/core/monster-effect-plan";
import { projectHagCombatFaces } from "./hag-i-projection";
import { hagIPrintedFaceForRuntimeId } from "./hag-i-content";
import { wealdMonsterEffectLine } from "../../../../../data/src/weald/monsters/monster-effect-line";
import type { MonsterEffectPlan } from "../../../../../data/src/core/monsters/monster-effects";
import { captureHagHero } from "./hag-i-captive";
import { beginHagIRelease } from "./hag-i-release";
import { readHagRuntimeContext } from "./hag-runtime-context";
import { hagHigherPrintedFaceForRuntimeId } from "./hag-higher";

/** R-254／R-255／R-267：核准技能提供 Self Pull 和命中，入锅由专用原语处理。 */
export function readHagIIntoPotAttack(card: MonsterCardView, skill: MonsterSkillView) {
  const face = hagIPrintedFaceForRuntimeId(card.id) ?? hagHigherPrintedFaceForRuntimeId(card.id);
  const rule = face?.skills.find((entry) => entry.slot === skill.slot);
  const pull = rule?.effects.find((effect) => effect.kind === "selfPull");
  if (
    !face ||
    face.role !== "hag" ||
    !rule ||
    !pull ||
    !rule.effects.some((effect) => effect.kind === "putInCauldron") ||
    !skill.hagIntoPot ||
    skill.name !== rule.name ||
    skill.target !== "Closest" ||
    card.life !== face.life ||
    card.verification.unverified
  )
    return { status: "refused" as const, reason: "R-254：Into the Pot 技能身份与核准记录不符" };
  const projected = projectHagCombatFaces([face], {
    hag: card.id,
    empty: "",
    full: "",
  })[0]!.skills.find((entry) => entry.slot === rule.slot)!;
  const effects: MonsterEffectPlan["effects"] = [
    { type: "shuffle", scope: "self", direction: "pull", distance: pull.distance },
  ];
  const compiled = compileMonsterEffectPlan(
    {
      id: `${card.id}:skill${rule.slot}`,
      hero: null,
      verification: card.verification,
      printed_labels: projected.printed_labels,
      unlabeled_numbers: projected.unlabeled_numbers,
      stats_line: projected.lines[0]!,
      effect_lines: [projected.effect_lines[0]!],
    },
    {
      source: "print_front",
      signatures: [wealdMonsterEffectLine({ cardId: card.id, slot: rule.slot, effects })],
      effects,
    },
  );
  return compiled.status === "refused" ? compiled : { ...compiled, hagIntoPot: true as const };
}

/** 自身位移与目标结算完成后：命中才入锅，落空仍继续同一回合第二招。 */
export function continueHagIIntoPot(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult | null {
  const b = result.state.battle;
  const context = readHagRuntimeContext(result.state);
  const actor = b?.entities.find((e) => e.id === resolved.actorId);
  const card = b?.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (
    !b ||
    !context ||
    resolved.skillSlot !== 1 ||
    actor?.dead ||
    card?.id !== context.hagId ||
    !card.skills.find((s) => s.slot === 1)?.hagIntoPot
  )
    return null;
  if (b.hagSecondSkillPending)
    return {
      state: result.state,
      events: [{ type: "commandRefused", message: "R-255：第二招不能重复 Into the Pot" }],
    };
  let next = result;
  if (resolved.resolution.outcome === "hit" || resolved.resolution.outcome === "crit") {
    const captured = captureHagHero(result.state, resolved.resolution.targetId, context);
    if (captured.events.some((e) => e.type === "commandRefused")) return captured;
    next = { ...captured, events: [...result.events, ...captured.events] };
  }
  const completed: ApplyResult = {
    ...next,
    state: {
      ...next.state,
      battle: { ...next.state.battle!, monsterAction: null, hagSecondSkillPending: true },
    },
    events: [
      ...next.events,
      { type: "dungeonUpdated", message: "R-255：Into the Pot 完成，继续本次 Hag 回合的第二招" },
    ],
  };
  return beginHagIRelease(completed, { type: "hagSecond" }) ?? completed;
}

export function finishHagISkillTurn(state: GameState, actorId: string): GameState {
  const b = state.battle;
  const context = readHagRuntimeContext(state);
  if (
    !b?.hagSecondSkillPending ||
    !context ||
    !b.entities.some((e) => e.id === actorId && e.monsterCardId === context.hagId)
  )
    return state;
  const { hagSecondSkillPending: _second, ...rest } = b;
  void _second;
  return { ...state, battle: rest };
}
