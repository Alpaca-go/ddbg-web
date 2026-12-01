import {
  FANATIC_ACTIONS_PER_ROUND,
  FANATIC_AND_PYRE_INITIATIVE,
  FANATIC_COMBAT,
} from "../../../../../data/src/core/bosses/fanatic/fanatic";
import { PYRE_CARD_IDS, PYRE_START_STANCE } from "../../../../../data/src/core/bosses/fanatic/pyre";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import type {
  BossScriptDefinition,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
  BossSentenceRenderedOk,
  BossPitTossOk,
} from "../types";

/** 引擎脚本 id；与印刷卡 id 分离。 */
export const FANATIC_I_SCRIPT_ID = "boss:ruins:fanatic:1" as const;

/** Boss Description，`boss_ability:p019` 正面（等级 I / Fanatic）。 */
export const FANATIC_I_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p019" as const;

/**
 * Boss Abilities 战斗面 + 威胁面背面，`boss_ability:p022`（PDF p22）。
 * 地牢侧「Marked for Death」、村庄侧「The Black Sheep」。
 */
export const FANATIC_I_COMBAT_ABILITY_CARD_ID = "boss_ability:p022" as const;

/** Fanatic I 战斗卡（Human · Front · Large · `monster_large` PDF p8）。 */
export const FANATIC_I_COMBAT_MONSTER_CARD_ID = FANATIC_COMBAT[0].id;

/** Pyre I（远程姿态开局；不进 `combatEntry`）。 */
export const FANATIC_I_PYRE_MONSTER_CARD_ID = PYRE_CARD_IDS[0];

const dungeonThreatPassive = (): BossThreatPassiveDungeonOk => ({
  status: "ok",
  effect: "markOnBattleStartLowestD10",
  markTurns: 2,
  sourceAbilityCardId: FANATIC_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [FANATIC_I_COMBAT_ABILITY_CARD_ID],
});

const hamletThreatPassive = (): BossThreatPassiveHamletOk => ({
  status: "ok",
  effect: "blackSheepBeforeHamletEvent",
  debuffTurns: 4,
  sourceAbilityCardId: FANATIC_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [FANATIC_I_COMBAT_ABILITY_CARD_ID],
});

export function fanaticBattleHooks(
  sourceAbilityCardId: string,
  pyreCardId: string,
): Pick<
  BossScriptDefinition["hooks"],
  "monsterTurnActionCount" | "summon" | "sentenceRendered" | "pitToss"
> {
  return {
    monsterTurnActionCount: () => ({ status: "ok", value: FANATIC_ACTIONS_PER_ROUND }),
    summon: ({ purpose }) => {
      if (purpose === "battleStartPyre")
        return {
          status: "ok",
          value: {
            summonMonsterCardId: pyreCardId,
            miniaturePlacement: "stanceArea",
            fixedStance: PYRE_START_STANCE,
            rulesRef: [sourceAbilityCardId],
          },
        };
      if (
        sourceAbilityCardId === FANATIC_I_COMBAT_ABILITY_CARD_ID &&
        purpose &&
        purpose !== "skill"
      )
        return {
          status: "stub",
          message: "Fanatic I 不支持该召唤用途",
          hold: "Pyre 仅在开战时布置",
        };
      return {
        status: "notApplicable",
        message: "Pyre 仅在开战时布置",
        rulesRef: [sourceAbilityCardId],
      };
    },
    sentenceRendered: (): BossSentenceRenderedOk => ({
      status: "ok",
      effect: "moveTowardClosestHeroOrTossIntoPyreArea",
      sourceAbilityCardId,
      rulesRef: [sourceAbilityCardId],
    }),
    pitToss: (): BossPitTossOk => ({
      status: "ok",
      effect: "tossReachHeroIntoPyreArea",
      sourceAbilityCardId,
      rulesRef: [sourceAbilityCardId],
    }),
  };
}

export const fanaticIBossScript: BossScriptDefinition = {
  id: FANATIC_I_SCRIPT_ID,
  displayName: "Fanatic I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: FANATIC_I_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: FANATIC_I_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: FANATIC_I_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: FANATIC_AND_PYRE_INITIATIVE,
    printedActionsPerRound: FANATIC_ACTIONS_PER_ROUND,
  },
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    ...fanaticBattleHooks(FANATIC_I_COMBAT_ABILITY_CARD_ID, FANATIC_I_PYRE_MONSTER_CARD_ID),
  },
};

export function ensureFanaticIBossScriptRegistered(): void {
  if (getBossScript(FANATIC_I_SCRIPT_ID)) return;
  registerBossScript(fanaticIBossScript);
}
