import { lookupPrintMonsterFace } from "../card-art/resolve-print-monster-art";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import { battleData } from "virtual:battle-data";
import { ABSOLUTE_NOTHINGNESS_PRINTED_NAME } from "../../../../packages/data/src/core/bosses/ancestor/absolute-nothingness-support";
import {
  isAbsoluteNothingnessMonsterCardId,
  buildShamblerCombatCatalog,
  buildDrownedCrewICombatCatalog,
  buildDrownedCrewHigherCombatCatalog,
  type MonsterCardView,
  type PreparedMonsterAction,
} from "@ddbg/engine";
import type { TabletopMonsterPreparedSkill } from "../tabletop/tabletop-detail-types";

export const coveBossDisplayCards = [
  ...buildShamblerCombatCatalog(),
  ...buildDrownedCrewICombatCatalog(),
  ...buildDrownedCrewHigherCombatCatalog(),
];

export type MonsterDisplayEntry = Pick<MonsterCardView, "id" | "skills"> & {
  readonly name?: string | undefined;
  readonly level?: number | undefined;
};

const defaultMonsterDisplayCards: readonly MonsterDisplayEntry[] = [
  ...(questBattleData.monsters ?? []),
  ...(battleData.monsters ?? []),
  ...(questBattleData.bossMonsters ?? []),
  ...coveBossDisplayCards,
];

export function monsterCardName(
  monsterCardId: string,
  extraMonsters?: readonly MonsterDisplayEntry[],
): string {
  if (isAbsoluteNothingnessMonsterCardId(monsterCardId)) return ABSOLUTE_NOTHINGNESS_PRINTED_NAME;
  // 部分首领的战斗投影只含规则字段。卡面索引可提供印刷名称和等级。
  const printed = lookupPrintMonsterFace(monsterCardId);
  const label = printed
    ? [printed.name, ["I", "II", "III"][printed.level - 1]].filter(Boolean).join(" ")
    : undefined;
  return (
    extraMonsters?.find((m) => m.id === monsterCardId && m.name)?.name ??
    defaultMonsterDisplayCards.find((m) => m.id === monsterCardId && m.name)?.name ??
    label ??
    monsterCardId
  );
}

export function resolveMonsterSkillName(
  monsterCardId: string,
  skillSlot: number,
  extraMonsters?: readonly MonsterDisplayEntry[],
): string {
  const fromExtra = extraMonsters
    ?.find((m) => m.id === monsterCardId)
    ?.skills?.find((s) => s.slot === skillSlot)?.name;
  if (fromExtra) return fromExtra;
  const fromDefault = defaultMonsterDisplayCards
    .find((m) => m.id === monsterCardId)
    ?.skills?.find((s) => s.slot === skillSlot)?.name;
  return fromDefault ?? `技能位 ${skillSlot}`;
}

export function resolveMonsterSkillId(monsterCardId: string, skillSlot: number): string {
  return `${monsterCardId}:skill${skillSlot}`;
}

/** 只读映射 `battle.monsterAction` → 详情展示（不推算选招）。 */
export function projectMonsterPreparedSkill(
  action: PreparedMonsterAction,
  monsterCardId: string,
  extraMonsters?: readonly MonsterDisplayEntry[],
): TabletopMonsterPreparedSkill {
  const card =
    extraMonsters?.find((m) => m.id === monsterCardId) ??
    defaultMonsterDisplayCards.find((m) => m.id === monsterCardId);
  const skill = card?.skills?.find((s) => s.slot === action.skillSlot);
  return {
    skillSlot: action.skillSlot,
    skillId: resolveMonsterSkillId(monsterCardId, action.skillSlot),
    skillName: skill?.name ?? `技能位 ${action.skillSlot}`,
    selectionRoll: action.selectionRoll,
    targetPriority: null,
    targetId: action.targetId,
    ...(skill?.lines?.length ? { lines: skill.lines } : {}),
    ...(skill?.printed_labels?.length ? { printedLabels: skill.printed_labels } : {}),
  };
}
