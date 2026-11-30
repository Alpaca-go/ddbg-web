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

  it("地牢侧威胁登记 Songs in the Dark I（stub，scout 火把 −1）", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveDungeon", {
      scriptId: SIREN_I_SCRIPT_ID,
      side: "dungeon",
    });
    expect(passive.status).toBe("stub");
    expect(passive).toMatchObject({
      message: expect.stringContaining("Songs in the Dark I"),
    });
  });

  it("村庄侧威胁登记 Luring Tunes I（stub）", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveHamlet", {
      scriptId: SIREN_I_SCRIPT_ID,
      side: "hamlet",
    });
    expect(passive.status).toBe("stub");
    expect(passive).toMatchObject({
      message: expect.stringContaining("Luring Tunes I"),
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

  it("summon(Devour) 声明 Pelagic Grouper + targetArea", () => {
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
        miniaturePlacement: "targetArea",
      },
    });
  });

  it("summon(Pressure Crash) 声明 Sea Maggot + targetArea", () => {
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
        miniaturePlacement: "targetArea",
      },
    });
  });
});
