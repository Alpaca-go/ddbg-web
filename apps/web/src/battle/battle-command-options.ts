import { HERO_SKILL_TRINKET_IDS, type Command } from "@ddbg/engine";

// 按钮、目标试算和整局回放共用同一组已启用的规则。旧命令由引擎按存档原样重放。
export const startBattleCommand = {
  type: "startBattle",
  wealdUnprepared: true,
  wealdPrecious: true,
  wealdAbyssalPuff: true,
  wealdOurs: true,
  wealdClearingHeroes: true,
  wealdClearingMonsters: true,
} as const satisfies Command;

export const heroSkillOptions = {
  damageStoneWindow: true,
  trinketWindow: HERO_SKILL_TRINKET_IDS,
} as const;

export const monsterSkillOptions = {
  toxicMushrooms: true,
  damageStoneWindow: true,
} as const;
