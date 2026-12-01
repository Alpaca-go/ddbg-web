import { COVE_SIREN_HIGHER_CONTENT } from "./siren-higher-content";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import type {
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonResult,
  BossThreatPassiveHamletResult,
} from "../../../core/bosses/types";
import {
  sirenPelagicSummonStance,
  sirenThreatPassiveDungeon,
  sirenThreatPassiveHamlet,
} from "./siren-shared";

const scripts: BossScriptDefinition[] = COVE_SIREN_HIGHER_CONTENT.cards.map(
  (card): BossScriptDefinition => ({
    id: `boss:cove:siren:${card.level}`,
    displayName: `Siren ${card.level === 2 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    notes:
      "R38：先攻 2、ACTIONS / Round: 2；Devour / Pressure Crash 召唤已声明；Song of Desire 首动强制位移已接（无 charm）。",
    combatEntry: {
      descriptionAbilityCardId: card.abilities.descriptionCardId,
      combatAbilityCardId: card.abilities.combatCardId,
      combatMonsterCardId: card.faces[0].rawId,
      printedInitiativeCards: COVE_SIREN_HIGHER_CONTENT.setup.monsterInitiativeCards,
      printedActionsPerRound: card.abilities.actionsPerRound,
    },
    hooks: {
      threatPassiveDungeon: (): BossThreatPassiveDungeonResult =>
        sirenThreatPassiveDungeon(card.abilities),
      threatPassiveHamlet: (): BossThreatPassiveHamletResult =>
        sirenThreatPassiveHamlet(card.abilities),
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      monsterTurnActionCount: () => ({ status: "ok", value: 2 }),
      summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
        const devour =
          ctx.purpose === "devourSummon" ||
          ctx.purpose === "highTidePelagic" ||
          (ctx.purpose === "skill" && ctx.skillSlot === card.abilities.devourSkillSlot);
        const pressure =
          ctx.purpose === "pressureCrashSummon" ||
          (ctx.purpose === "skill" && ctx.skillSlot === card.abilities.pressureCrashSkillSlot);
        if (devour) {
          return {
            status: "ok",
            value: {
              summonMonsterCardId: card.abilities.devourSummonCardId,
              miniaturePlacement: "targetArea",
              fixedStance: sirenPelagicSummonStance(),
              rulesRef: ["R31", "R-034", "R38", card.abilities.combatCardId],
            },
          };
        }
        if (pressure) {
          return {
            status: "ok",
            value: {
              summonMonsterCardId: card.abilities.pressureCrashSummonCardId,
              miniaturePlacement: "targetArea",
              fixedStance: sirenPelagicSummonStance(),
              rulesRef: ["R31", "R-034", "R38", card.abilities.combatCardId],
            },
          };
        }
        return {
          status: "stub",
          message: `Siren ${card.level}：该召唤时机未接`,
        };
      },
    },
  }),
);

export function ensureSirenHigherScriptsRegistered(): void {
  for (const script of scripts) if (!getBossScript(script.id)) registerBossScript(script);
}
