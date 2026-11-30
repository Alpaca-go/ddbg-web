import { COVE_SHAMBLER_HIGHER_CONTENT } from "./shambler-higher-content";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import type {
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
} from "../../../core/bosses/types";
import { shamblerITentacleBattleStartStance } from "./shambler-i";

const scripts: BossScriptDefinition[] = COVE_SHAMBLER_HIGHER_CONTENT.cards.map(
  (card): BossScriptDefinition => ({
    id: `boss:cove:shambler:${card.level}`,
    displayName: `Shambler ${card.level === 2 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: card.abilities.descriptionCardId,
      combatAbilityCardId: card.abilities.combatCardId,
      combatMonsterCardId: card.faces[0].rawId,
      printedInitiativeCards: COVE_SHAMBLER_HIGHER_CONTENT.setup.monsterInitiativeCards,
      printedActionsPerRound: card.abilities.actionsPerRound,
    },
    hooks: {
      monsterTurnActionCount: () => ({ status: "ok", value: 1 }),
      threatPassiveDungeon: (): BossThreatPassiveDungeonOk => ({
        status: "ok",
        effect: "dungeonTorchDropOnDungeonEntry",
        lightDrop: card.abilities.threats.dungeon.lightDropOnDungeonEntry,
        sourceAbilityCardId: card.abilities.combatCardId,
        rulesRef: ["R11", "spec:§2.3", card.abilities.combatCardId],
      }),
      threatPassiveHamlet: (): BossThreatPassiveHamletOk => {
        const hamlet = card.abilities.threats.hamlet;
        if (hamlet.mode === "ignoreLowPrepDayEvents") {
          return {
            status: "ok",
            effect: "shamblerDreamlightHamlet",
            sourceAbilityCardId: card.abilities.combatCardId,
            rulesRef: ["R11", "R32", card.abilities.combatCardId],
          };
        }
        return {
          status: "ok",
          effect: "shamblerDarkSunHamlet",
          preparationDaysDelta: hamlet.preparationDaysDelta,
          minimumPreparationDays: hamlet.minimumPreparationDays,
          sourceAbilityCardId: card.abilities.combatCardId,
          rulesRef: ["R11", "R32", card.abilities.combatCardId],
        };
      },
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      summon: (ctx): BossSummonOk | { status: "stub"; message: string } => {
        if (ctx.purpose === "battleStartTentacle") {
          return {
            status: "ok",
            value: {
              summonMonsterCardId: card.faces[1].rawId,
              miniaturePlacement: "stanceArea",
              fixedStance: shamblerITentacleBattleStartStance(),
              rulesRef: ["R31", "R-034", "R38", card.abilities.combatCardId],
            },
          };
        }
        return { status: "stub", message: `Shambler ${card.level}：非开战触手召唤未接` };
      },
    },
  }),
);

export function ensureShamblerHigherScriptsRegistered(): void {
  for (const script of scripts) if (!getBossScript(script.id)) registerBossScript(script);
}

export const SHAMBLER_II_SCRIPT_ID = "boss:cove:shambler:2" as const;
export const SHAMBLER_III_SCRIPT_ID = "boss:cove:shambler:3" as const;
