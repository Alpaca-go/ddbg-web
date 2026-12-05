import { describe, expect, it, beforeEach } from "vitest";
import {
  DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
  DROWNED_CREW_I_COMBAT_ABILITY_CARD_ID,
  DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID,
  DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
  DROWNED_CREW_I_SCRIPT_ID,
  drownedCrewIBossScript,
  ensureDrownedCrewIBossScriptRegistered,
} from "../../../../src/cove/bosses/drowned-crew/drowned-crew-i";
import {
  clearBossScriptsForTest,
  defaultMonsterTurnActionCount,
  encounterRoundRetreatLimit,
  getBossScript,
  readBossCombatEntry,
  runBossHook,
} from "../../../../src/core/bosses/index";
import { resolveScriptIdForDescriptionCard } from "../../../../src/core/bosses/threat-description-catalog";

describe("Drowned Crew I Boss 脚本", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureDrownedCrewIBossScriptRegistered();
  });

  it("注册后可按 id 取回，并导出核实过的战斗卡引用", () => {
    const script = getBossScript(DROWNED_CREW_I_SCRIPT_ID);
    expect(script).toBe(drownedCrewIBossScript);
    expect(readBossCombatEntry(script)).toEqual({
      descriptionAbilityCardId: DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
      combatAbilityCardId: DROWNED_CREW_I_COMBAT_ABILITY_CARD_ID,
      combatMonsterCardId: DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID,
      printedInitiativeCards: 2,
      printedActionsPerRound: 2,
    });
    expect(encounterRoundRetreatLimit(script!.rules)).toBeNull();
  });

  it("描述卡映射到 boss:cove:drowned-crew:1", () => {
    expect(resolveScriptIdForDescriptionCard(DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID)).toBe(
      DROWNED_CREW_I_SCRIPT_ID,
    );
  });

  it("地牢侧威胁 Merry Shanties：开战 Buff 2t", () => {
    const script = getBossScript(DROWNED_CREW_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveDungeon", {
      scriptId: DROWNED_CREW_I_SCRIPT_ID,
      side: "dungeon",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "merryShantiesBuffOnBattleStart",
      buffTurns: 2,
    });
  });

  it("村庄侧威胁 Repay：建筑服务 +1 金", () => {
    const script = getBossScript(DROWNED_CREW_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveHamlet", {
      scriptId: DROWNED_CREW_I_SCRIPT_ID,
      side: "hamlet",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "hamletServiceGoldDelta",
      goldDelta: 1,
    });
  });

  it("每回合 2 次行动（ACTIONS / Round: 2）", () => {
    const script = getBossScript(DROWNED_CREW_I_SCRIPT_ID)!;
    const count = defaultMonsterTurnActionCount(script, {
      scriptId: DROWNED_CREW_I_SCRIPT_ID,
      monsterEntityId: "monster:crew",
      round: 1,
    });
    expect(count).toEqual({ status: "ok", value: 2 });
  });

  it("summon(allHandsOnDeck) 声明同级 Anchorman + stanceArea", () => {
    const script = getBossScript(DROWNED_CREW_I_SCRIPT_ID)!;
    const summon = runBossHook(script, "summon", {
      scriptId: DROWNED_CREW_I_SCRIPT_ID,
      skillSlot: 0,
      purpose: "allHandsOnDeck",
    });
    expect(summon).toMatchObject({
      status: "ok",
      value: {
        summonMonsterCardId: DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
        miniaturePlacement: "stanceArea",
      },
    });
  });
});
