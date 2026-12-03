import {
  COLLECTOR_ACTIONS_PER_ROUND,
  COLLECTOR_COMBAT,
  COLLECTED_STANCES,
} from "../../../../../data/src/core/bosses/collector/collector";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import type {
  BossCollectAllOk,
  BossScriptDefinition,
  BossSummonOk,
  BossSummonResult,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
  CollectorCollectedPart,
} from "../types";

/** 引擎脚本 id；与印刷卡 id 分离。 */
export const COLLECTOR_I_SCRIPT_ID = "boss:ruins:collector:1" as const;

/** Boss Description，`boss_ability:p013` 正面（等级 I / Collector）。 */
export const COLLECTOR_I_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p013" as const;

/**
 * Boss Abilities 战斗面 + 威胁面背面，`boss_ability:p016`（PDF p16）。
 * 地牢侧「Taken Away I」、村庄侧「Missing Artefacts I」。
 */
export const COLLECTOR_I_COMBAT_ABILITY_CARD_ID = "boss_ability:p016" as const;

/** Collector I 战斗卡（Eldritch · Human · Front · `monster_medium` PDF p92）。 */
export const COLLECTOR_I_COMBAT_MONSTER_CARD_ID = COLLECTOR_COMBAT[0].boss.id;

/** Collect All I 召唤物（不进 `combatEntry`；洗入先攻与英雄最近区域挤占已有运行时）。 */
export const COLLECTOR_I_COLLECTED_MAN_AT_ARMS_CARD_ID = COLLECTOR_COMBAT[0].manAtArms.id;
export const COLLECTOR_I_COLLECTED_HIGHWAYMAN_CARD_ID = COLLECTOR_COMBAT[0].highwayman.id;
export const COLLECTOR_I_COLLECTED_VESTAL_CARD_ID = COLLECTOR_COMBAT[0].vestal.id;

export const COLLECTOR_I_COLLECT_ALL_PART_ORDER = [
  "manAtArms",
  "highwayman",
  "vestal",
] as const satisfies readonly CollectorCollectedPart[];

export const COLLECTOR_I_COLLECT_ALL_INITIATIVE_SHUFFLE_COUNT =
  COLLECTOR_I_COLLECT_ALL_PART_ORDER.length;
export const COLLECTOR_I_FULL_MONSTER_INITIATIVE_SIDES =
  COLLECTOR_ACTIONS_PER_ROUND + COLLECTOR_I_COLLECT_ALL_INITIATIVE_SHUFFLE_COUNT;

/** Collect All：Man-at-Arms→防御、Highwayman→远程、Vestal→支援（boss_ability:p016 图标 + 卡文）。 */
export function collectorCollectedPartStance(
  part: CollectorCollectedPart,
): "aggressive" | "defensive" | "ranged" | "support" {
  return COLLECTED_STANCES[part];
}

export function collectorCollectedPartCardId(part: CollectorCollectedPart): string {
  return COLLECTOR_COMBAT[0][part].id;
}

export function collectorCollectedCardIds(): readonly string[] {
  return COLLECTOR_I_COLLECT_ALL_PART_ORDER.map((part) => collectorCollectedPartCardId(part));
}

const dungeonThreatPassive = (): BossThreatPassiveDungeonOk => ({
  status: "ok",
  effect: "skipCurioDrawInCurioRooms",
  sourceAbilityCardId: COLLECTOR_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [COLLECTOR_I_COMBAT_ABILITY_CARD_ID],
});

const hamletThreatPassive = (): BossThreatPassiveHamletOk => ({
  status: "ok",
  effect: "nomadWagonBlocked",
  blockedBuildings: ["nomadWagon"],
  sourceAbilityCardId: COLLECTOR_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [COLLECTOR_I_COMBAT_ABILITY_CARD_ID],
});

const collectAllPartSummon = (part: CollectorCollectedPart): BossSummonOk => ({
  status: "ok",
  value: {
    summonMonsterCardId: collectorCollectedPartCardId(part),
    miniaturePlacement: "stanceArea",
    fixedStance: collectorCollectedPartStance(part),
    collectedPart: part,
    rulesRef: [COLLECTOR_I_COMBAT_ABILITY_CARD_ID],
  },
});

const collectAllHook = (): BossCollectAllOk => ({
  status: "ok",
  effect: "summonThreeCollectedIfNoneInPlayAtTurnStart",
  sourceAbilityCardId: COLLECTOR_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [COLLECTOR_I_COMBAT_ABILITY_CARD_ID],
});

export const collectorIBossScript: BossScriptDefinition = {
  id: COLLECTOR_I_SCRIPT_ID,
  displayName: "Collector I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: COLLECTOR_I_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: COLLECTOR_I_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: COLLECTOR_I_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: COLLECTOR_ACTIONS_PER_ROUND,
    printedActionsPerRound: COLLECTOR_ACTIONS_PER_ROUND,
  },
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: COLLECTOR_ACTIONS_PER_ROUND }),
    summon: (ctx): BossSummonResult => {
      if (ctx.purpose === "collectAllPart" && ctx.collectedPart) {
        return collectAllPartSummon(ctx.collectedPart);
      }
      if (ctx.purpose === "skill" && [1, 2].includes(ctx.skillSlot))
        return {
          status: "notApplicable",
          message: "Collector 的印刷技能不含召唤；Collect All 走独立能力入口。",
          rulesRef: [COLLECTOR_I_COMBAT_ABILITY_CARD_ID],
        };
      return {
        status: "stub",
        message: "Collector I：怪物技能召唤未接",
        hold: "等待 Collector 的完整战斗技能",
      };
    },
    collectAll: collectAllHook,
  },
};

export function ensureCollectorIBossScriptRegistered(): void {
  if (getBossScript(COLLECTOR_I_SCRIPT_ID)) return;
  registerBossScript(collectorIBossScript);
}
