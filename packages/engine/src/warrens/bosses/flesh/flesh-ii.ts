import { fleshIIContent } from "../../../../../data/src/warrens/bosses/flesh/flesh-higher";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, FleshOneBodyPart } from "../../../core/bosses/types";
import { fleshIBossScript, fleshOneBodyPartStance } from "./flesh-i";

const { abilities, faces } = fleshIIContent;
export const FLESH_II_SCRIPT_ID = "boss:warrens:flesh:2" as const;
export const FLESH_II_DESCRIPTION_CARD_ID = abilities.descriptionCardId;
export const FLESH_II_HEAD_CARD_ID = faces[0]!.rawId;

export function fleshIIPartCardId(part: FleshOneBodyPart): string {
  return faces.find((face) => face.role === part)!.rawId;
}

export const fleshIIBossScript = {
  id: FLESH_II_SCRIPT_ID,
  displayName: "The Flesh II",
  rules: fleshIBossScript.rules,
  combatEntry: {
    descriptionAbilityCardId: abilities.descriptionCardId,
    combatAbilityCardId: abilities.combatCardId,
    combatMonsterCardId: FLESH_II_HEAD_CARD_ID,
    printedInitiativeCards: 4,
    printedActionsPerRound: 4,
  },
  hooks: {
    faceTheThreatEmbark: fleshIBossScript.hooks.faceTheThreatEmbark!,
    bossSlotPlacement: fleshIBossScript.hooks.bossSlotPlacement!,
    monsterTurnActionCount: () => ({ status: "ok", value: 1 }),
    summon: (context) =>
      context.purpose === "battleStartOneBodyPart" && context.oneBodyPart
        ? {
            status: "ok",
            value: {
              summonMonsterCardId: fleshIIPartCardId(context.oneBodyPart),
              miniaturePlacement: "stanceArea",
              fixedStance: fleshOneBodyPartStance(context.oneBodyPart),
              oneBodyPart: context.oneBodyPart,
              rulesRef: [abilities.combatCardId],
            },
          }
        : { status: "stub", message: "The Flesh II 在开战时布置四部位" },
    threatPassiveHamlet: () => ({
      status: "ok",
      effect: "creepingSicknessBuildingWounds",
      woundsPerUnvisitedBuilding: abilities.threats.hamlet.woundsPerUnvisitedBuilding,
      sourceAbilityCardId: abilities.combatCardId,
      rulesRef: [abilities.combatCardId],
    }),
  },
} satisfies BossScriptDefinition;

export function ensureFleshIIBossScriptRegistered(): void {
  if (!getBossScript(FLESH_II_SCRIPT_ID)) registerBossScript(fleshIIBossScript);
}
