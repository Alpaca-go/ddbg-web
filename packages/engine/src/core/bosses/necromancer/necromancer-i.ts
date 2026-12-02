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
import type {
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonOk,
  BossThreatPassiveHamletOk,
} from "../types";

/** 引擎脚本 id；与印刷卡 id 分离。 */
export const NECROMANCER_I_SCRIPT_ID = "boss:ruins:necromancer:1" as const;

/** Boss Description，`boss_ability:p001` 正面（等级 I / Necromancer）。 */
export const NECROMANCER_I_DESCRIPTION_ABILITY_CARD_ID = "boss_ability:p001" as const;

/**
 * Boss Abilities 战斗面 + 威胁面背面，`boss_ability:p004`。
 * 地牢侧「Unsettling Silhouettes」、村庄侧「Graveyard is blocked」均在此卡背面（extract 核实）。
 */
export const NECROMANCER_I_COMBAT_ABILITY_CARD_ID = "boss_ability:p004" as const;

/** Necromancer I 战斗卡，`monster_medium:p089`（normalized：Eldritch · Unholy · Front）。 */
export const NECROMANCER_I_COMBAT_MONSTER_CARD_ID = NECROMANCER_COMBAT[1].cardId;

export const NECROMANCER_I_SUMMON_MONSTER_CARD_ID = NECROMANCER_COMBAT[1].summon.cardId;

const dungeonThreatPassive = (): BossThreatPassiveDungeonOk => ({
  status: "ok",
  effect: "afterBattleRemoveNonUnholyMonstersPermanently",
  sourceAbilityCardId: NECROMANCER_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [NECROMANCER_I_COMBAT_ABILITY_CARD_ID],
});

const hamletThreatPassive = (): BossThreatPassiveHamletOk => ({
  status: "ok",
  effect: "graveyardBlocked",
  blockedBuildings: ["graveyard"],
  sourceAbilityCardId: NECROMANCER_I_COMBAT_ABILITY_CARD_ID,
  rulesRef: [NECROMANCER_I_COMBAT_ABILITY_CARD_ID],
});

export const necromancerIBossScript: BossScriptDefinition = {
  id: NECROMANCER_I_SCRIPT_ID,
  displayName: "Necromancer I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: NECROMANCER_I_DESCRIPTION_ABILITY_CARD_ID,
    combatAbilityCardId: NECROMANCER_I_COMBAT_ABILITY_CARD_ID,
    combatMonsterCardId: NECROMANCER_I_COMBAT_MONSTER_CARD_ID,
    printedInitiativeCards: 1,
    printedActionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  hooks: {
    threatPassiveDungeon: dungeonThreatPassive,
    threatPassiveHamlet: hamletThreatPassive,
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: NECROMANCER_ACTIONS_PER_ROUND }),
    summon: (): BossSummonOk => ({
      status: "ok",
      value: {
        summonMonsterCardId: NECROMANCER_I_SUMMON_MONSTER_CARD_ID,
        miniaturePlacement: NECROMANCER_SUMMON_PLACEMENT,
        rulesRef: [NECROMANCER_I_COMBAT_ABILITY_CARD_ID],
      },
    }),
  },
};

export function ensureNecromancerIBossScriptRegistered(): void {
  if (getBossScript(NECROMANCER_I_SCRIPT_ID)) return;
  registerBossScript(necromancerIBossScript);
}

/** 注册当前已核实的核心盒 / Weald / Warrens / Cove Boss 脚本。 */
export { ensureCoreBossScriptsRegistered } from "../ensure-core-boss-scripts";
