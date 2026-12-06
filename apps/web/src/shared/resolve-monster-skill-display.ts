import { battleData as questBattleData } from "virtual:quest-battle-data";
import { battleData } from "virtual:battle-data";
import {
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
  return (
    extraMonsters?.find((m) => m.id === monsterCardId && m.name)?.name ??
    defaultMonsterDisplayCards.find((m) => m.id === monsterCardId && m.name)?.name ??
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
  return {
    skillSlot: action.skillSlot,
    skillId: resolveMonsterSkillId(monsterCardId, action.skillSlot),
    skillName: resolveMonsterSkillName(monsterCardId, action.skillSlot, extraMonsters),
    selectionRoll: action.selectionRoll,
    targetPriority: null,
    targetId: action.targetId,
  };
}
