import { SWINE_PRINCE_II_SCRIPT_ID, SWINE_PRINCE_III_SCRIPT_ID } from "./script-ids";
export { SWINE_PRINCE_II_SCRIPT_ID, SWINE_PRINCE_III_SCRIPT_ID } from "./script-ids";
import {
  swinePrinceIIContent,
  swinePrinceIIIContent,
} from "../../../../../data/src/warrens/bosses/swine-prince/swine-prince-higher";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";

export const SWINE_PRINCE_II_CARD_ID = swinePrinceIIContent.faces[0].rawId;
export const SWINE_PRINCE_III_CARD_ID = swinePrinceIIIContent.faces[0].rawId;
export const WILBUR_II_CARD_ID = swinePrinceIIContent.faces[1].rawId;
export const WILBUR_III_CARD_ID = swinePrinceIIIContent.faces[1].rawId;
export const SWINE_PRINCE_II_DESCRIPTION_CARD_ID = swinePrinceIIContent.abilities.descriptionCardId;
export const SWINE_PRINCE_III_DESCRIPTION_CARD_ID =
  swinePrinceIIIContent.abilities.descriptionCardId;

function buildHigherBossScript(
  id: typeof SWINE_PRINCE_II_SCRIPT_ID | typeof SWINE_PRINCE_III_SCRIPT_ID,
  content: typeof swinePrinceIIContent,
) {
  const {
    faces: [prince, wilbur],
    abilities,
    setup,
    level,
  } = content;
  return {
    id,
    displayName: level === 2 ? "Swine Prince II" : "Swine Prince III",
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
          : { status: "stub", message: "Wilbur 在开战时部署" },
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
}

export const swinePrinceIIBossScript = buildHigherBossScript(
  SWINE_PRINCE_II_SCRIPT_ID,
  swinePrinceIIContent,
);
export const swinePrinceIIIBossScript = buildHigherBossScript(
  SWINE_PRINCE_III_SCRIPT_ID,
  swinePrinceIIIContent,
);

export function ensureHigherSwinePrinceBossScriptsRegistered() {
  for (const script of [swinePrinceIIBossScript, swinePrinceIIIBossScript]) {
    if (!getBossScript(script.id)) registerBossScript(script);
  }
}
