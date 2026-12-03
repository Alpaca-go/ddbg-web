import {
  NECROMANCER_ACTIONS_PER_ROUND,
  NECROMANCER_COMBAT,
  NECROMANCER_SUMMON_PLACEMENT,
  NECROMANCER_ARMY,
} from "../../../../../data/src/core/bosses/necromancer/necromancer";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import type { BossScriptDefinition } from "../types";

export const NECROMANCER_II_SCRIPT_ID = "boss:ruins:necromancer:2" as const;
export const NECROMANCER_II_COMBAT_MONSTER_CARD_ID = NECROMANCER_COMBAT[2].cardId;
export const NECROMANCER_II_SUMMON_MONSTER_CARD_ID = NECROMANCER_COMBAT[2].summon.cardId;
/** p002 为 II 级描述/威胁面；p005 为战斗面。 */
export const NECROMANCER_II_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p002" as const;
export const NECROMANCER_II_COMBAT_ABILITY_CARD_ID = "boss_ability:p005" as const;

export const necromancerIIBossScript: BossScriptDefinition = {
  id: NECROMANCER_II_SCRIPT_ID,
  displayName: "Necromancer II",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: NECROMANCER_II_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: NECROMANCER_II_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: NECROMANCER_II_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: 1,
    printedActionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  hooks: {
    threatPassiveDungeon: () => ({
      status: "ok",
      effect: "firstBattleBoneCaptain",
      monsterCardId: NECROMANCER_ARMY.cardId,
      sourceAbilityCardId: NECROMANCER_II_COMBAT_ABILITY_CARD_ID,
      rulesRef: [NECROMANCER_II_COMBAT_ABILITY_CARD_ID],
    }),
    threatPassiveHamlet: () => ({
      status: "ok",
      effect: "firstDayGraveyardGuard",
      sourceAbilityCardId: NECROMANCER_II_COMBAT_ABILITY_CARD_ID,
      rulesRef: [NECROMANCER_II_COMBAT_ABILITY_CARD_ID],
    }),
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: NECROMANCER_ACTIONS_PER_ROUND }),
    summon: () => ({
      status: "ok",
      value: {
        summonMonsterCardId: NECROMANCER_II_SUMMON_MONSTER_CARD_ID,
        miniaturePlacement: NECROMANCER_SUMMON_PLACEMENT,
        rulesRef: [NECROMANCER_II_COMBAT_ABILITY_CARD_ID],
      },
    }),
  },
};

/** 幂等注册；正式迫近威胁可通过 p002 解析。 */
export function ensureNecromancerIIBossScriptRegistered(): void {
  if (!getBossScript(NECROMANCER_II_SCRIPT_ID)) registerBossScript(necromancerIIBossScript);
}
