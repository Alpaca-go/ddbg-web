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
    "R38：先攻 1、ACTIONS / Round: 1；Absolute Darkness、开战 remote/support 触手、技能 1/2 补召与骰表选招已接（t66u）。",
  combatEntry: SHAMBLER_I_DEPLOYMENT_ENTRY,
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: 1 }),
    summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
      if (
        ctx.purpose === "battleStartTentacle" ||
        (ctx.purpose === "skill" && [1, 2].includes(ctx.skillSlot))
      ) {
        return {
          status: "ok",
          value: {
            summonMonsterCardId: SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
            miniaturePlacement: "stanceArea",
            rulesRef: ["R31", "R-034", "R38", SHAMBLER_I_COMBAT_ABILITY_CARD_ID],
          },
        };
      }
      return {
        status: "stub",
        message: "Shambler I：该召唤时机未接",
      };
    },
  },
};

export function ensureShamblerIBossScriptRegistered(): void {
  if (getBossScript(SHAMBLER_I_SCRIPT_ID)) return;
  registerBossScript(shamblerIBossScript);
}
