import { runBossHook } from "./hooks";
import type { BossScriptDefinition, BossScriptId, BossThreatPassiveHamletResult } from "./types";

/** 战斗后需永久移出游戏的怪物卡（地牢侧威胁）；不含 Unholy 类型标签的卡。 */
export function cardIdsPermanentlyRemovedAfterBattle(
  script: BossScriptDefinition,
  battleMonsterCards: readonly { readonly cardId: string; readonly typeTags: readonly string[] }[],
): readonly string[] {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (
    passive.status !== "ok" ||
    passive.effect !== "afterBattleRemoveNonUnholyMonstersPermanently"
  ) {
    return [];
  }
  return battleMonsterCards
    .filter((m) => !m.typeTags.some((tag) => tag.toLowerCase() === "unholy"))
    .map((m) => m.cardId);
}

/** 进地牢时每名英雄额外承受的压力（地牢侧威胁）；未接线 encounter 时供调用方合并。 */
export function stressOnDungeonEntryPerHeroFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "stressOnDungeonEntryPerHero") return 0;
  return passive.stressDelta;
}

/** 村庄侧威胁被动：追加封锁建筑（不含看守人 weekBlockedBuildings）。运行时未接 campaign 威胁层时供调用方合并。 */
export function hamletBuildingsBlockedByBossThreat(
  scriptId: BossScriptId,
  script: BossScriptDefinition | undefined,
): readonly string[] {
  if (!script || script.id !== scriptId) return [];
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok") return [];
  if (
    passive.effect === "graveyardBlocked" ||
    passive.effect === "survivalistBlocked" ||
    passive.effect === "abbeyBlocked" ||
    passive.effect === "nomadWagonBlocked"
  ) {
    return passive.blockedBuildings;
  }
  return [];
}

/** Curio 房间是否禁止抽 Curio 卡（地牢侧威胁）；未接线 curio-room 管线时供调用方查询。 */
export function skipCurioDrawInCurioRoomsFromBossThreat(script: BossScriptDefinition): boolean {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  return passive.status === "ok" && passive.effect === "skipCurioDrawInCurioRooms";
}

/** Beast 类型怪物伤害修正（地牢侧威胁）；未接线 encounter 时供调用方合并。 */
export function beastMonsterDamageBonusFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "beastMonsterDamageBonus") return 0;
  return passive.damageDelta;
}

/** Eldritch 类型怪物伤害修正（地牢侧威胁）；未接线 encounter 时供调用方合并。 */
export function eldritchMonsterDamageBonusFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "eldritchMonsterDamageBonus") return 0;
  return passive.damageDelta;
}

/** 酒馆减压服务有效恢复量修正（村庄侧威胁）；未接线 hamlet-actions 时供调用方合并。 */
export function tavernStressRecoveryDeltaFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "tavernStressRecoveryDelta") return 0;
  return passive.recoveryDelta;
}

/** Large 怪物生成时 Guard 回合数（地牢侧威胁）；由 `startDungeonBattle` 写入 Large 实体。 */
export function guardTurnsOnLargeMonsterSpawnFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "guardOnLargeMonsterSpawn") return 0;
  return passive.guardTurns;
}

/** 开战 d10 最低者的 Mark 回合数（地牢侧威胁）；由 `startBattle` 写入英雄。 */
export function markTurnsOnBattleStartFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "markOnBattleStartLowestD10") return 0;
  return passive.markTurns;
}

/** 英雄使用补给（药瓶类）时的额外压力（地牢侧威胁）。 */
export function stressOnHeroProvisionUseFromBossThreat(
  script: BossScriptDefinition,
  provision?: string,
): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "stressOnHeroProvisionUse") return 0;
  if (passive.provisions && (!provision || !passive.provisions.includes(provision))) return 0;
  return passive.stressDelta;
}

/** 疗养院单次治疗 Life 修正（村庄侧威胁）；未接线 hamlet-actions 时供调用方合并。 */
export function sanitariumHealLifeDeltaFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "sanitariumHealLifeDelta") return 0;
  return passive.healDelta;
}

/** R-226：揭示村庄事件前 d10 最低者的减益时长。 */
export function blackSheepDebuffTurnsFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "blackSheepBeforeHamletEvent") return 0;
  return passive.debuffTurns;
}

/** Flesh I 等：每日末未访建筑累积伤口；未接线 hamlet 日结束时供调用方查询。 */
export function creepingSicknessWoundsPerUnvisitedBuildingFromBossThreat(
  script: BossScriptDefinition,
): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "creepingSicknessBuildingWounds") return 0;
  return passive.woundsPerUnvisitedBuilding;
}

/** Thick Darkness：进入地牢时探索 Torch 下降量。 */
export function dungeonTorchDropOnDungeonEntryFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "dungeonTorchDropOnDungeonEntry") return 0;
  return passive.lightDrop;
}

/** Shambler I · Unfortunate Events：周始额外村庄事件抽取数（运行时接线 hold 可返回 0 执行）。 */
export function scoutTorchDropOnScoutFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "scoutTorchDropOnScout") return 0;
  return passive.torchDrop;
}

export function hamletServiceGoldDeltaFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "hamletServiceGoldDelta") return 0;
  return passive.goldDelta;
}

export function shamblerHamletEventDrawCountFromBossThreat(script: BossScriptDefinition): number {
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  }) as BossThreatPassiveHamletResult;
  if (passive.status !== "ok" || passive.effect !== "shamblerUnfortunateEvents") return 0;
  return passive.hamletEventDrawCount;
}
