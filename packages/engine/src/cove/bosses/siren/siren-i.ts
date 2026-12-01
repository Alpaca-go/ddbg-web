import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import {
  COVE_SIREN_I_CONTENT,
  SIREN_I_DEPLOYMENT_ENTRY,
  SIREN_I_DEVOUR_SKILL_SLOT,
  SIREN_I_DEVOUR_SUMMON_CARD_ID,
  SIREN_I_PRESSURE_SKILL_SLOT,
  SIREN_I_PRESSURE_SUMMON_CARD_ID,
  SIREN_I_SCRIPT_ID,
} from "./siren-i-content";
import {
  sirenPelagicSummonStance,
  sirenThreatPassiveDungeon,
  sirenThreatPassiveHamlet,
} from "./siren-shared";

export {
  SIREN_I_SCRIPT_ID,
  SIREN_I_DEVOUR_SKILL_SLOT,
  SIREN_I_PRESSURE_SKILL_SLOT,
  SIREN_I_DEVOUR_SUMMON_CARD_ID,
  SIREN_I_PRESSURE_SUMMON_CARD_ID,
  SIREN_I_HIGH_TIDE_SKILL_SLOT,
  SIREN_I_PELAGIC_MONSTER_CARD_ID,
} from "./siren-i-content";
export const SIREN_I_COMBAT_ABILITY_CARD_ID = COVE_SIREN_I_CONTENT.abilities.combatCardId;
export const SIREN_I_COMBAT_MONSTER_CARD_ID = COVE_SIREN_I_CONTENT.faces[0]!.rawId;
export const SIREN_I_DESCRIPTION_ABILITY_CARD_ID = COVE_SIREN_I_CONTENT.abilities.descriptionCardId;

export function sirenIPelagicHighTideStance(): "support" {
  return sirenPelagicSummonStance();
}

export const sirenIBossScript: BossScriptDefinition = {
  id: SIREN_I_SCRIPT_ID,
  displayName: "Siren I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  notes:
    "R38：先攻 2；Devour / Pressure Crash → targetArea 召唤已接；Song of Desire 首动强制位移已接（无 charm）；完整 AI 仍 hold。",
  combatEntry: SIREN_I_DEPLOYMENT_ENTRY,
  hooks: {
    threatPassiveDungeon: () => sirenThreatPassiveDungeon(COVE_SIREN_I_CONTENT.abilities),
    threatPassiveHamlet: () => sirenThreatPassiveHamlet(COVE_SIREN_I_CONTENT.abilities),
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: 2 }),
    summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
      const devour =
        ctx.purpose === "devourSummon" ||
        ctx.purpose === "highTidePelagic" ||
        (ctx.purpose === "skill" && ctx.skillSlot === SIREN_I_DEVOUR_SKILL_SLOT);
      const pressure =
        ctx.purpose === "pressureCrashSummon" ||
        (ctx.purpose === "skill" && ctx.skillSlot === SIREN_I_PRESSURE_SKILL_SLOT);
      if (devour) {
        return {
          status: "ok",
          value: {
            summonMonsterCardId: SIREN_I_DEVOUR_SUMMON_CARD_ID,
            miniaturePlacement: "targetArea",
            fixedStance: sirenPelagicSummonStance(),
            rulesRef: ["R31", "R-034", "R38", SIREN_I_COMBAT_ABILITY_CARD_ID],
          },
        };
      }
      if (pressure) {
        return {
          status: "ok",
          value: {
            summonMonsterCardId: SIREN_I_PRESSURE_SUMMON_CARD_ID,
            miniaturePlacement: "targetArea",
            fixedStance: sirenPelagicSummonStance(),
            rulesRef: ["R31", "R-034", "R38", SIREN_I_COMBAT_ABILITY_CARD_ID],
          },
        };
      }
      return {
        status: "stub",
        message: "Siren I：非 Devour / Pressure Crash 召唤未接",
        hold: "R38–R39 / Siren 魅惑 + 其它召唤",
      };
    },
  },
};

export function ensureSirenIBossScriptRegistered(): void {
  if (getBossScript(SIREN_I_SCRIPT_ID)) return;
  registerBossScript(sirenIBossScript);
}
