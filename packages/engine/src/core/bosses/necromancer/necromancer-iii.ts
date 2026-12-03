import {
  NECROMANCER_ACTIONS_PER_ROUND,
  NECROMANCER_COMBAT,
  NECROMANCER_SUMMON_PLACEMENT,
} from "../../../../../data/src/core/bosses/necromancer/necromancer";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import type { BossScriptDefinition } from "../types";

export const NECROMANCER_III_SCRIPT_ID = "boss:ruins:necromancer:3" as const;
export const NECROMANCER_III_COMBAT_MONSTER_CARD_ID = NECROMANCER_COMBAT[3].cardId;
export const NECROMANCER_III_SUMMON_MONSTER_CARD_ID = NECROMANCER_COMBAT[3].summon.cardId;
/** p003 为 III 级描述/威胁面；p006 为战斗面。 */
export const NECROMANCER_III_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p003" as const;
export const NECROMANCER_III_COMBAT_ABILITY_CARD_ID = "boss_ability:p006" as const;

export const necromancerIIIBossScript: BossScriptDefinition = {
  id: NECROMANCER_III_SCRIPT_ID,
  displayName: "Necromancer III",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: NECROMANCER_III_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: NECROMANCER_III_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: NECROMANCER_III_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: 1,
    printedActionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  hooks: {
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    threatPassiveDungeon: () => ({
      status: "ok",
      effect: "ruinsHigherThreat",
      kind: "reanimation",
      amount: 1,
      sourceAbilityCardId: NECROMANCER_III_COMBAT_ABILITY_CARD_ID,
      rulesRef: [NECROMANCER_III_COMBAT_ABILITY_CARD_ID],
    }),
    threatPassiveHamlet: () => ({
      status: "ok",
      effect: "firstDayGraveyardGuard",
      sourceAbilityCardId: NECROMANCER_III_COMBAT_ABILITY_CARD_ID,
      rulesRef: [NECROMANCER_III_COMBAT_ABILITY_CARD_ID],
    }),
    monsterTurnActionCount: () => ({ status: "ok", value: NECROMANCER_ACTIONS_PER_ROUND }),
    summon: () => ({
      status: "ok",
      value: {
        summonMonsterCardId: NECROMANCER_III_SUMMON_MONSTER_CARD_ID,
        miniaturePlacement: NECROMANCER_SUMMON_PLACEMENT,
        rulesRef: [NECROMANCER_III_COMBAT_ABILITY_CARD_ID],
      },
    }),
  },
};

export function ensureNecromancerIIIBossScriptRegistered(): void {
  if (!getBossScript(NECROMANCER_III_SCRIPT_ID)) registerBossScript(necromancerIIIBossScript);
}
