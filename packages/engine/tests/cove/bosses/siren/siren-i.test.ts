import { describe, expect, it, beforeEach } from "vitest";
import {
  SIREN_I_COMBAT_ABILITY_CARD_ID,
  SIREN_I_DEVOUR_SKILL_SLOT,
  SIREN_I_DEVOUR_SUMMON_CARD_ID,
  SIREN_I_PRESSURE_SUMMON_CARD_ID,
  SIREN_I_COMBAT_MONSTER_CARD_ID,
  SIREN_I_DESCRIPTION_ABILITY_CARD_ID,
  SIREN_I_SCRIPT_ID,
  ensureSirenIBossScriptRegistered,
  sirenIBossScript,
} from "../../../../src/cove/bosses/siren/siren-i";
import {
  clearBossScriptsForTest,
  defaultMonsterTurnActionCount,
  encounterRoundRetreatLimit,
  getBossScript,
  readBossCombatEntry,
  runBossHook,
} from "../../../../src/core/bosses/index";
import { resolveScriptIdForDescriptionCard } from "../../../../src/core/bosses/threat-description-catalog";

describe("Siren I Boss 脚本", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSirenIBossScriptRegistered();
  });

  it("注册后可按 id 取回，并导出核实过的战斗卡引用", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID);
    expect(script).toBe(sirenIBossScript);
    expect(readBossCombatEntry(script)).toEqual({
      descriptionAbilityCardId: SIREN_I_DESCRIPTION_ABILITY_CARD_ID,
      combatAbilityCardId: SIREN_I_COMBAT_ABILITY_CARD_ID,
      combatMonsterCardId: SIREN_I_COMBAT_MONSTER_CARD_ID,
      printedInitiativeCards: 2,
      printedActionsPerRound: 2,
    });
    expect(encounterRoundRetreatLimit(script!.rules)).toBeNull();
  });

  it("描述卡映射到 boss:cove:siren:1", () => {
    expect(resolveScriptIdForDescriptionCard(SIREN_I_DESCRIPTION_ABILITY_CARD_ID)).toBe(
      SIREN_I_SCRIPT_ID,
    );
  });

  it("地牢侧威胁 Songs in the Dark I：scout 火把 −1", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveDungeon", {
      scriptId: SIREN_I_SCRIPT_ID,
      side: "dungeon",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "scoutTorchDropOnScout",
      torchDrop: 1,
    });
  });

  it("村庄侧威胁 Luring Tunes I：首日随机英雄建筑抽签", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveHamlet", {
      scriptId: SIREN_I_SCRIPT_ID,
      side: "hamlet",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "luringTunesPrepDayVisit",
      prepDaysAffected: 1,
      randomHeroOnly: true,
    });
  });

  it("每回合 2 次行动（卡面 ACTIONS / Round: 2）", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const count = defaultMonsterTurnActionCount(script, {
      scriptId: SIREN_I_SCRIPT_ID,
      monsterEntityId: "monster:siren",
      round: 1,
    });
    expect(count).toEqual({ status: "ok", value: 2 });
  });

  it("summon(Devour) 声明 Pelagic Grouper + stanceArea（规则书 p.31）", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const pelagic = runBossHook(script, "summon", {
      scriptId: SIREN_I_SCRIPT_ID,
      skillSlot: SIREN_I_DEVOUR_SKILL_SLOT,
      purpose: "devourSummon",
    });
    expect(pelagic).toMatchObject({
      status: "ok",
      value: {
        summonMonsterCardId: SIREN_I_DEVOUR_SUMMON_CARD_ID,
        miniaturePlacement: "stanceArea",
      },
    });
  });

  it("summon(Pressure Crash) 声明 Sea Maggot + stanceArea", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const summon = runBossHook(script, "summon", {
      scriptId: SIREN_I_SCRIPT_ID,
      skillSlot: 1,
      purpose: "pressureCrashSummon",
    });
    expect(summon).toMatchObject({
      status: "ok",
      value: {
        summonMonsterCardId: SIREN_I_PRESSURE_SUMMON_CARD_ID,
        miniaturePlacement: "stanceArea",
      },
    });
  });
});
