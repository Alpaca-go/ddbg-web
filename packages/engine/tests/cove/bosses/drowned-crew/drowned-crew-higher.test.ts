import { describe, expect, it, beforeEach } from "vitest";
import { ensureDrownedCrewHigherScriptsRegistered } from "../../../../src/cove/bosses/drowned-crew/drowned-crew-higher";
import {
  DROWNED_CREW_II_SCRIPT_ID,
  DROWNED_CREW_III_SCRIPT_ID,
} from "../../../../src/cove/bosses/drowned-crew/drowned-crew-higher-content";
import {
  clearBossScriptsForTest,
  getBossScript,
  readBossCombatEntry,
  runBossHook,
} from "../../../../src/core/bosses/index";
import { resolveScriptIdForDescriptionCard } from "../../../../src/core/bosses/threat-description-catalog";

describe("Drowned Crew II/III Boss 脚本", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureDrownedCrewHigherScriptsRegistered();
  });

  it.each([
    [
      "boss_ability:cove:p014",
      DROWNED_CREW_II_SCRIPT_ID,
      "monster_large:cove:p010",
      "monster_medium:cove:p030",
    ],
    [
      "boss_ability:cove:p015",
      DROWNED_CREW_III_SCRIPT_ID,
      "monster_large:cove:p011",
      "monster_medium:cove:p031",
    ],
  ] as const)("描述卡 %s 映射脚本", (descriptionCardId, scriptId, largeId, anchormanId) => {
    expect(resolveScriptIdForDescriptionCard(descriptionCardId)).toBe(scriptId);
    const script = getBossScript(scriptId)!;
    expect(readBossCombatEntry(script)?.combatMonsterCardId).toBe(largeId);
    const summon = runBossHook(script, "summon", {
      scriptId,
      skillSlot: 0,
      purpose: "allHandsOnDeck",
    });
    expect(summon).toMatchObject({
      status: "ok",
      value: { summonMonsterCardId: anchormanId },
    });
  });
});
