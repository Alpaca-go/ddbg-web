import { swinePrinceIIContent } from "../../../../../data/src/warrens/bosses/swine-prince/swine-prince-higher";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";

const {
  faces: [prince, wilbur],
  abilities,
  setup,
} = swinePrinceIIContent;
export const SWINE_PRINCE_II_SCRIPT_ID = "boss:warrens:swine_prince:2" as const;
export const SWINE_PRINCE_II_CARD_ID = prince.rawId;
export const WILBUR_II_CARD_ID = wilbur.rawId;
export const SWINE_PRINCE_II_DESCRIPTION_CARD_ID = abilities.descriptionCardId;

export const swinePrinceIIBossScript = {
  id: SWINE_PRINCE_II_SCRIPT_ID,
  displayName: "Swine Prince II",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: abilities.descriptionCardId,
    combatAbilityCardId: abilities.combatCardId,
    combatMonsterCardId: prince.rawId,
    printedInitiativeCards: setup.monsterInitiativeCards - 1,
    printedActionsPerRound: setup.monsterInitiativeCards - 1,
  },
  hooks: {
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: 2 }),
    summon: (context) =>
      context.purpose === "battleStartWilbur"
        ? {
            status: "ok",
            value: {
              summonMonsterCardId: wilbur.rawId,
              miniaturePlacement: "stanceArea",
              fixedStance: setup.wilburStance,
              rulesRef: [abilities.combatCardId],
            },
          }
        : { status: "stub", message: "Wilbur II 在开战时部署" },
    threatPassiveDungeon: () => ({
      status: "ok",
      effect: abilities.threats.dungeon.effect,
      damageDelta: abilities.threats.dungeon.amount,
      sourceAbilityCardId: abilities.combatCardId,
      rulesRef: [abilities.combatCardId],
    }),
    threatPassiveHamlet: () => ({
      status: "ok",
      effect: abilities.threats.hamlet.effect,
      amount: abilities.threats.hamlet.amount,
      sourceAbilityCardId: abilities.combatCardId,
      rulesRef: [abilities.combatCardId],
    }),
  },
} satisfies BossScriptDefinition;

export function ensureSwinePrinceIIBossScriptRegistered() {
  if (!getBossScript(SWINE_PRINCE_II_SCRIPT_ID)) registerBossScript(swinePrinceIIBossScript);
}
