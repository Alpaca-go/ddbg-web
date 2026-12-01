import {
  PROPHET_ACTIONS_PER_ROUND,
  PROPHET_RUBBLE_SKILL_SLOT,
  PROPHET_WOODEN_PEW_COUNT,
} from "../../../../../data/src/core/bosses/prophet";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import type {
  BossCalamitousPrognosticationOk,
  BossRubbleOfRuinOk,
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
  ProphetWoodenPewIndex,
} from "../types";

/** 引擎脚本 id；与印刷卡 id 分离。 */
export const PROPHET_I_SCRIPT_ID = "boss:ruins:prophet:1" as const;

/** Boss Description，`boss_ability:p007` 正面（等级 I / Prophet）。 */
export const PROPHET_I_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p007" as const;

/**
 * Boss Abilities 战斗面 + 威胁面背面，`boss_ability:p010`。
 * 地牢侧「Visions of a Torturous End」、村庄侧「Visions of Past Deeds」均在此卡背面（extract 核实）。
 */
export const PROPHET_I_COMBAT_ABILITY_CARD_ID = "boss_ability:p010" as const;

/** Prophet I 战斗卡，`monster_large:p005`（normalized：Unholy · Front · Large）。 */
export const PROPHET_I_COMBAT_MONSTER_CARD_ID = "monster_large:p005" as const;

/**
 * Wooden Pew 为 Prophet Room 卡面代币（非 normalized 怪物 deck 卡）。
 * 引擎 summon 声明用 id；运行时写入 `battle.woodenPews` 区域标记。
 */
export const PROPHET_I_WOODEN_PEW_SUMMON_TOKEN_ID = "room:ruins:11:wooden_pew" as const;

/** Prophet Room 房间卡 id（`room.json` · d10 标记来源）。 */
export const PROPHET_ROOM_CARD_ID = "room:ruins:11" as const;

/**
 * `room:ruins:11` 的 d10 标记和印刷数字范围（顺序同 normalized `printedLines`）。
 * R-167/173批准真实区域绑定；运行时依赖 `prophetRoomD10AreaTable` 绑定。
 */
export const PROPHET_ROOM_D10_MARKERS = ["4", "3", "1-2", "6", "5", "7-8", "10", "9"] as const;

export type ProphetRoomD10Marker = (typeof PROPHET_ROOM_D10_MARKERS)[number];

export function prophetD10RollMatchesMarker(roll: number, marker: string): boolean {
  if (!Number.isInteger(roll) || roll < 1 || roll > 10) return false;
  if (marker.includes("-")) {
    const [lowRaw, highRaw] = marker.split("-");
    const low = Number(lowRaw);
    const high = Number(highRaw);
    if (!Number.isInteger(low) || !Number.isInteger(high)) return false;
    return roll >= low && roll <= high;
  }
  const exact = Number(marker);
  return Number.isInteger(exact) && roll === exact;
}

/** 返回首个匹配的 room 卡 d10 标记；无匹配时 null（不猜落点）。 */
export function prophetRoomMarkerForD10Roll(roll: number): ProphetRoomD10Marker | null {
  for (const marker of PROPHET_ROOM_D10_MARKERS) {
    if (prophetD10RollMatchesMarker(roll, marker)) return marker;
  }
  return null;
}

const dungeonThreatPassive = (): BossThreatPassiveDungeonOk => ({
  status: "ok",
  effect: "stressOnDungeonEntryPerHero",
  stressDelta: 2,
  sourceAbilityCardId: PROPHET_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [PROPHET_I_COMBAT_ABILITY_CARD_ID],
});

const hamletThreatPassive = (): BossThreatPassiveHamletOk => ({
  status: "ok",
  effect: "tavernStressRecoveryDelta",
  recoveryDelta: -1,
  sourceAbilityCardId: PROPHET_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [PROPHET_I_COMBAT_ABILITY_CARD_ID],
});

export const PROPHET_I_RUBBLE_SKILL_SLOT = PROPHET_RUBBLE_SKILL_SLOT;

export function prophetRoundHooks(
  sourceAbilityCardId: string,
): Pick<
  BossScriptDefinition["hooks"],
  "monsterTurnActionCount" | "calamitousPrognostication" | "rubbleOfRuin" | "summon"
> {
  return {
    monsterTurnActionCount: () => ({ status: "ok", value: PROPHET_ACTIONS_PER_ROUND }),
    calamitousPrognostication: (): BossCalamitousPrognosticationOk => ({
      status: "ok",
      effect: "rollFourD10PlaceWoodenPewsOnFirstActionEachRound",
      pewCount: PROPHET_WOODEN_PEW_COUNT,
      sourceAbilityCardId,
      rulesRef: [sourceAbilityCardId],
    }),
    rubbleOfRuin: (): BossRubbleOfRuinOk => ({
      status: "ok",
      effect: "useRubbleSkillOnThirdActionEachRound",
      skillSlot: PROPHET_RUBBLE_SKILL_SLOT,
      sourceAbilityCardId,
      rulesRef: [sourceAbilityCardId],
    }),
    summon: (ctx) => {
      if (ctx.purpose === "calamitousWoodenPew" && ctx.woodenPewIndex !== undefined) {
        const result: BossSummonOk = {
          status: "ok",
          value: {
            summonMonsterCardId: PROPHET_I_WOODEN_PEW_SUMMON_TOKEN_ID,
            miniaturePlacement: "areaD10Marker",
            woodenPewIndex: ctx.woodenPewIndex,
            rulesRef: [sourceAbilityCardId],
          },
        };
        return result;
      }
      if (
        sourceAbilityCardId === PROPHET_I_COMBAT_ABILITY_CARD_ID &&
        (ctx.purpose !== "skill" || ![1, 2, PROPHET_RUBBLE_SKILL_SLOT].includes(ctx.skillSlot))
      ) {
        return {
          status: "stub",
          message: "Prophet I 缺少有效的长椅召唤请求",
          hold: "Prophet I 召唤请求",
        };
      }
      return {
        status: "notApplicable",
        message: "先知技能不召唤怪物",
        rulesRef: [sourceAbilityCardId],
      };
    },
  };
}

export const prophetIBossScript: BossScriptDefinition = {
  id: PROPHET_I_SCRIPT_ID,
  displayName: "Prophet I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: PROPHET_I_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: PROPHET_I_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: PROPHET_I_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: PROPHET_ACTIONS_PER_ROUND,
    printedActionsPerRound: PROPHET_ACTIONS_PER_ROUND,
  },
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    ...prophetRoundHooks(PROPHET_I_COMBAT_ABILITY_CARD_ID),
  },
};

export function ensureProphetIBossScriptRegistered(): void {
  if (getBossScript(PROPHET_I_SCRIPT_ID)) return;
  registerBossScript(prophetIBossScript);
}
