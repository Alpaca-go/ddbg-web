import { COLLECTED_VESTAL_SKILLS } from "../../../../../data/src/core/bosses/collector";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { distance, rejectBattleCommand } from "../../../shared/battle/battle";
import { readCoreMonsterNoAcc, readMonsterAttackView } from "../../../shared/core/monster-skill";
import { finishTurn } from "../../../shared/dungeon/encounter";
import { addStatusStack, statusProjection } from "../../../shared/core/status";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import {
  BONE_BEARER_RALLY,
  coreMonsterNoAccPrint,
  type CoreMonsterAllySkill,
} from "../../../../../data/src/core/monsters/core-monster-no-acc";

export function isCollectedVestalCard(id: string | undefined): boolean {
  return COLLECTED_VESTAL_SKILLS.some((entry) => entry.id === id);
}
export function isBoneBearerRally(id: string | undefined, slot: number): boolean {
  return id === BONE_BEARER_RALLY.id && slot === BONE_BEARER_RALLY.slot;
}
function readBoneBearerRally(card: MonsterCardView): CoreMonsterAllySkill | undefined {
  const { id, slot, skill: name, rule } = BONE_BEARER_RALLY;
  const skill = card.skills.find((s) => s.slot === slot);
  if (card.id !== id || card.verification.unverified || !skill) return;
  if (skill.rules?.coreNoAcc !== undefined) {
    const approved = readCoreMonsterNoAcc(card, slot)?.rule;
    return approved?.side === "ally" && "heal" in approved ? approved : undefined;
  }
  const signature = skill.effect_lines.map((l) =>
    l
      .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
      .join("")
      .replace(/\s+/g, ""),
  );
  if (
    skill.name !== name ||
    skill.target !== rule.target ||
    skill.printed_labels.length ||
    signature.length !== 1 ||
    signature[0] !== coreMonsterNoAccPrint(BONE_BEARER_RALLY) ||
    skill.effect_lines
      .flat()
      .some(
        (s) => s.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(s.icon.naming),
      )
  )
    return;
  return rule;
}

export function boneBearerRallyProblem(card: MonsterCardView): string | undefined {
  if (!readBoneBearerRally(card)) return "Bone Bearer Unholy Rally 缺少核准的友方治疗规则";
}

/** R20/R24：无 Acc 的友方治疗不伪造攻击骰；只接受已核实的 Vestal 与 Bone Bearer。 */
export function playCollectedVestalSkill(
  state: GameState,
  actorId: string,
  targetId: string,
  slot: number,
): ApplyResult {
  const b = state.battle!;
  const actor = b.entities.find((e) => e.id === actorId);
  const target = b.entities.find((e) => e.id === targetId);
  const card = b.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (
    !actor ||
    actor.dead ||
    !(isCollectedVestalCard(card?.id) || isBoneBearerRally(card?.id, slot)) ||
    !card ||
    !target ||
    target.dead ||
    target.side !== "monster" ||
    (!isBoneBearerRally(card.id, slot) && slot !== 1) ||
    b.encounter?.turn.type !== "monster" ||
    b.encounter.turn.actorId !== actorId
  )
    return rejectBattleCommand(state, "Collected Vestal 友方目标或卡牌不符（R-048）");
  if (
    b.monsterAction &&
    (b.monsterAction.actorId !== actorId ||
      b.monsterAction.targetId !== targetId ||
      b.monsterAction.skillSlot !== slot)
  )
    return rejectBattleCommand(state, "必须使用已保存的友方目标");
  const attack = readMonsterAttackView(card, slot);
  const range = distance(b.areas, actor.areaId, target.areaId);
  const bearer = isBoneBearerRally(card.id, slot);
  const rally = bearer ? readBoneBearerRally(card) : undefined;
  if (bearer && !rally)
    return rejectBattleCommand(state, "Bone Bearer Unholy Rally 缺少核准的友方治疗规则");
  const vestal = COLLECTED_VESTAL_SKILLS.find(
    (entry) => entry.id === card.id && entry.slot === slot,
  );
  const rule = rally ?? vestal?.rule;
  const buffDuration =
    rally?.buffDuration ?? vestal?.effects.find((effect) => effect.type === "status")?.duration;
  if (!rule || buffDuration === undefined)
    return rejectBattleCommand(state, "缺少已核准的友方治疗与 Buff 规则");
  const heights = { low: 0, normal: 1, high: 2 };
  const origin = b.areas.find((a) => a.id === actor.areaId),
    destination = b.areas.find((a) => a.id === target.areaId);
  const reach =
    rule.range +
    Number(origin && destination && heights[origin.elevation] > heights[destination.elevation]);
  const plan = card.skills[0]?.rules?.effects;
  const heal = plan?.effects.find((e) => e.type === "heal");
  if (
    attack.status !== "ready" ||
    (!rally && !heal) ||
    range === null ||
    range > reach ||
    actor.life !== card.life
  )
    return rejectBattleCommand(state, "Collected Vestal 缺完整效果或目标不在射程（R-048）");
  const added = addStatusStack(
    target.statusStacks ?? [],
    { kind: "buff", duration: buffDuration },
    "target",
    {
      resistances: [],
      immunities: [],
    },
  );
  if (added.status === "refused") return rejectBattleCommand(state, added.reason);
  const stacks = added.stacks;
  const entities = b.entities.map((e) =>
    e.id === targetId
      ? {
          ...e,
          wounds: rally?.heal === "all" ? 0 : Math.max(0, e.wounds - heal!.amount),
          statusStacks: stacks,
          ...statusProjection(stacks, e.innateProtection),
        }
      : e,
  );
  return finishTurn({ ...state, battle: { ...b, entities, monsterAction: null } }, actorId, [
    {
      type: "dungeonUpdated",
      message: `${actorId} ${rally ? BONE_BEARER_RALLY.skill : "Headache"} → ${targetId}：治疗 ${rally?.heal === "all" ? "全部伤口" : heal!.amount}，Buff ${buffDuration}t；无攻击骰（R20/R24）`,
    },
  ]);
}
