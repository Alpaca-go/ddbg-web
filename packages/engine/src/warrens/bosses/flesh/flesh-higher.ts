import { FLESH_II_SCRIPT_ID, FLESH_III_SCRIPT_ID } from "./script-ids";
export { FLESH_II_SCRIPT_ID, FLESH_III_SCRIPT_ID } from "./script-ids";
import {
  fleshIIContent,
  fleshIIIContent,
} from "../../../../../data/src/warrens/bosses/flesh/flesh-higher";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, FleshOneBodyPart } from "../../../core/bosses/types";
import {
  defaultFaceTheThreatEmbarkHook,
  defaultBossSlotPlacementHook,
} from "../../../core/bosses/boss-hooks";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import { fleshOneBodyPartStance } from "./flesh-i";

export const FLESH_II_DESCRIPTION_CARD_ID = fleshIIContent.abilities.descriptionCardId;
export const FLESH_III_DESCRIPTION_CARD_ID = fleshIIIContent.abilities.descriptionCardId;

export function higherFleshPartCardId(level: 2 | 3, part: FleshOneBodyPart): string {
  const { faces } = level === 2 ? fleshIIContent : fleshIIIContent;
  return faces.find((face) => face.role === part)!.rawId;
}

function buildHigherFleshBossScript(
  id: typeof FLESH_II_SCRIPT_ID | typeof FLESH_III_SCRIPT_ID,
  content: typeof fleshIIContent,
) {
  const { level, abilities } = content;
  return {
    id,
    displayName: level === 2 ? "The Flesh II" : "The Flesh III",
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: abilities.descriptionCardId,
      combatAbilityCardId: abilities.combatCardId,
      combatMonsterCardId: higherFleshPartCardId(level, "head"),
      printedInitiativeCards: 4,
      printedActionsPerRound: 4,
    },
    hooks: {
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      monsterTurnActionCount: () => ({ status: "ok", value: 1 }),
      summon: (context) =>
        context.purpose === "battleStartOneBodyPart" && context.oneBodyPart
          ? {
              status: "ok",
              value: {
                summonMonsterCardId: higherFleshPartCardId(level, context.oneBodyPart),
                miniaturePlacement: "stanceArea",
                fixedStance: fleshOneBodyPartStance(context.oneBodyPart),
                oneBodyPart: context.oneBodyPart,
                rulesRef: [abilities.combatCardId],
              },
            }
          : {
              status: "stub",
              message:
                level === 2
                  ? "The Flesh II 在开战时布置四部位"
                  : "The Flesh III 在开战时布置四部位",
            },
      threatPassiveHamlet: () => ({
        status: "ok",
        effect: "creepingSicknessBuildingWounds",
        woundsPerUnvisitedBuilding: abilities.threats.hamlet.woundsPerUnvisitedBuilding,
        sourceAbilityCardId: abilities.combatCardId,
        rulesRef: [abilities.combatCardId],
      }),
    },
  } satisfies BossScriptDefinition;
}

export const fleshIIBossScript = buildHigherFleshBossScript(FLESH_II_SCRIPT_ID, fleshIIContent);
export const fleshIIIBossScript = buildHigherFleshBossScript(FLESH_III_SCRIPT_ID, fleshIIIContent);

export function ensureHigherFleshBossScriptsRegistered(): void {
  for (const script of [fleshIIBossScript, fleshIIIBossScript]) {
    if (!getBossScript(script.id)) registerBossScript(script);
  }
}
