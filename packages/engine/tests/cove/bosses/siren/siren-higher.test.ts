import { beforeEach, describe, expect, it } from "vitest";
import {
  clearBossScriptsForTest,
  getBossScript,
  readBossCombatEntry,
  runBossHook,
} from "../../../../src/core/bosses/index";
import { resolveScriptIdForDescriptionCard } from "../../../../src/core/bosses/threat-description-catalog";
import { ensureSirenHigherScriptsRegistered } from "../../../../src/cove/bosses/siren/siren-higher";
import {
  SIREN_II_SCRIPT_ID,
  SIREN_III_SCRIPT_ID,
} from "../../../../src/cove/bosses/siren/siren-higher-content";

describe("Siren II/III Boss 脚本", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSirenHigherScriptsRegistered();
  });

  it.each([
    [
      SIREN_II_SCRIPT_ID,
      "boss_ability:cove:p008",
      "boss_ability:cove:p011",
      "monster_large:cove:p007",
      "monster_medium:cove:p004",
      "monster_medium:cove:p016",
    ],
    [
      SIREN_III_SCRIPT_ID,
      "boss_ability:cove:p009",
      "boss_ability:cove:p012",
      "monster_large:cove:p008",
      "monster_medium:cove:p001",
      "monster_medium:cove:p020",
    ],
  ] as const)(
    "%s 战斗身份与召唤卡",
    (scriptId, descriptionId, combatId, monsterId, devourId, pressureId) => {
      const script = getBossScript(scriptId)!;
      expect(resolveScriptIdForDescriptionCard(descriptionId)).toBe(scriptId);
      expect(readBossCombatEntry(script)).toMatchObject({
        descriptionAbilityCardId: descriptionId,
        combatAbilityCardId: combatId,
        combatMonsterCardId: monsterId,
        printedActionsPerRound: 2,
      });
      const devour = runBossHook(script, "summon", {
        scriptId,
        skillSlot: 2,
        purpose: "devourSummon",
      });
      const pressure = runBossHook(script, "summon", {
        scriptId,
        skillSlot: 1,
        purpose: "pressureCrashSummon",
      });
      expect(devour).toMatchObject({ status: "ok", value: { summonMonsterCardId: devourId } });
      expect(pressure).toMatchObject({ status: "ok", value: { summonMonsterCardId: pressureId } });
    },
  );
});
