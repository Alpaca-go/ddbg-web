import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import type {
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
} from "../../../core/bosses/types";
import {
  COVE_SHAMBLER_I_CONTENT,
  SHAMBLER_I_DEPLOYMENT_ENTRY,
  SHAMBLER_I_SCRIPT_ID,
  SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
} from "./shambler-i-content";

export { SHAMBLER_I_SCRIPT_ID };

export const SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID =
  COVE_SHAMBLER_I_CONTENT.abilities.descriptionCardId;
export const SHAMBLER_I_COMBAT_ABILITY_CARD_ID = COVE_SHAMBLER_I_CONTENT.abilities.combatCardId;
export const SHAMBLER_I_COMBAT_MONSTER_CARD_ID = COVE_SHAMBLER_I_CONTENT.faces[0]!.rawId;
export { SHAMBLER_I_TENTACLE_MONSTER_CARD_ID };

export function shamblerITentacleBattleStartStance(): "aggressive" {
  return COVE_SHAMBLER_I_CONTENT.setup.tentacleStance;
}

const dungeonThreatPassive = (): BossThreatPassiveDungeonOk => ({
  status: "ok",
  effect: "dungeonTorchDropOnDungeonEntry",
  lightDrop: COVE_SHAMBLER_I_CONTENT.abilities.threats.dungeon.lightDropOnDungeonEntry,
  sourceAbilityCardId: SHAMBLER_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: ["R11", "spec:§2.3", SHAMBLER_I_COMBAT_ABILITY_CARD_ID],
});

const hamletThreatPassive = (): BossThreatPassiveHamletOk => ({
  status: "ok",
  effect: "shamblerUnfortunateEvents",
  hamletEventDrawCount: COVE_SHAMBLER_I_CONTENT.abilities.threats.hamlet.hamletEventDrawCount,
  sourceAbilityCardId: SHAMBLER_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: ["R11", "R32", SHAMBLER_I_COMBAT_ABILITY_CARD_ID],
});

export const shamblerIBossScript: BossScriptDefinition = {
  id: SHAMBLER_I_SCRIPT_ID,
  displayName: "Shambler I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  notes:
    "R38：先攻 1、ACTIONS / Round: 1；Absolute Darkness 与最多 2 条触手开战召唤已接；技能 AI／选招 pending Q-186。",
  combatEntry: SHAMBLER_I_DEPLOYMENT_ENTRY,
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: 1 }),
    summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
      if (ctx.purpose === "battleStartTentacle") {
        return {
          status: "ok",
          value: {
            summonMonsterCardId: SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
            miniaturePlacement: "stanceArea",
            fixedStance: shamblerITentacleBattleStartStance(),
            rulesRef: ["R31", "R-034", "R38", SHAMBLER_I_COMBAT_ABILITY_CARD_ID],
          },
        };
      }
      return {
        status: "stub",
        message: "Shambler I：非开战触手召唤未接",
        hold: "Q-186 / Shambler 技能召唤",
      };
    },
  },
};

export function ensureShamblerIBossScriptRegistered(): void {
  if (getBossScript(SHAMBLER_I_SCRIPT_ID)) return;
  registerBossScript(shamblerIBossScript);
}
