import { beforeEach, describe, expect, it } from "vitest";
import {
  SHAMBLER_I_COMBAT_ABILITY_CARD_ID,
  SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
  SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID,
  SHAMBLER_I_SCRIPT_ID,
  SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
  ensureShamblerIBossScriptRegistered,
  shamblerIBossScript,
} from "../../../../src/cove/bosses/shambler/shambler-i";
import {
  clearBossScriptsForTest,
  defaultMonsterTurnActionCount,
  getBossScript,
  readBossCombatEntry,
  runBossHook,
} from "../../../../src/core/bosses/index";
import {
  dungeonTorchDropOnDungeonEntryFromBossThreat,
  shamblerHamletEventDrawCountFromBossThreat,
} from "../../../../src/core/bosses/threat-passive";
import { resolveScriptIdForDescriptionCard } from "../../../../src/core/bosses/threat-description-catalog";

describe("Shambler I Boss 脚本", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureShamblerIBossScriptRegistered();
  });

  it("注册后可按 id 取回战斗入口", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID);
    expect(script).toBe(shamblerIBossScript);
    expect(readBossCombatEntry(script)).toEqual({
      descriptionAbilityCardId: SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID,
      combatAbilityCardId: SHAMBLER_I_COMBAT_ABILITY_CARD_ID,
      combatMonsterCardId: SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
      printedInitiativeCards: 1,
      printedActionsPerRound: 1,
    });
  });

  it("描述卡映射到 boss:cove:shambler:1", () => {
    expect(resolveScriptIdForDescriptionCard(SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID)).toBe(
      SHAMBLER_I_SCRIPT_ID,
    );
  });

  it("地牢侧 Thick Darkness：进地牢 Torch −1", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveDungeon", {
      scriptId: SHAMBLER_I_SCRIPT_ID,
      side: "dungeon",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "dungeonTorchDropOnDungeonEntry",
      lightDrop: 1,
    });
    expect(dungeonTorchDropOnDungeonEntryFromBossThreat(script)).toBe(1);
  });

  it("村庄侧 Unfortunate Events：抽 2 张事件", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    const passive = runBossHook(script, "threatPassiveHamlet", {
      scriptId: SHAMBLER_I_SCRIPT_ID,
      side: "hamlet",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "shamblerUnfortunateEvents",
      hamletEventDrawCount: 2,
    });
    expect(shamblerHamletEventDrawCountFromBossThreat(script)).toBe(2);
  });

  it("每回合 1 次行动", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    expect(
      defaultMonsterTurnActionCount(script, {
        scriptId: SHAMBLER_I_SCRIPT_ID,
        monsterEntityId: "monster:shambler",
        round: 1,
      }),
    ).toEqual({ status: "ok", value: 1 });
  });

  it("summon(battleStartTentacle) 声明触手卡", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    expect(
      runBossHook(script, "summon", {
        scriptId: SHAMBLER_I_SCRIPT_ID,
        purpose: "battleStartTentacle",
        skillSlot: 0,
      }),
    ).toMatchObject({
      status: "ok",
      value: { summonMonsterCardId: SHAMBLER_I_TENTACLE_MONSTER_CARD_ID },
    });
  });

  it("summon(skill 1/2) 声明触手补召", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    for (const skillSlot of [1, 2] as const) {
      expect(
        runBossHook(script, "summon", {
          scriptId: SHAMBLER_I_SCRIPT_ID,
          purpose: "skill",
          skillSlot,
        }),
      ).toMatchObject({
        status: "ok",
        value: { summonMonsterCardId: SHAMBLER_I_TENTACLE_MONSTER_CARD_ID },
      });
    }
  });
});
