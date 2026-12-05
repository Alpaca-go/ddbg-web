import { beforeEach, describe, expect, it } from "vitest";
import { ensureShamblerHigherScriptsRegistered } from "../../../../src/cove/bosses/shambler/shambler-higher";
import {
  clearBossScriptsForTest,
  getBossScript,
  runBossHook,
} from "../../../../src/core/bosses/index";
import { dungeonTorchDropOnDungeonEntryFromBossThreat } from "../../../../src/core/bosses/threat-passive";

describe("Shambler II/III Thick Darkness", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureShamblerHigherScriptsRegistered();
  });

  it.each([
    ["boss:cove:shambler:2", 2],
    ["boss:cove:shambler:3", 3],
  ] as const)("地牢侧 Thick Darkness：%s 进地牢 Torch −%i", (scriptId, lightDrop) => {
    const script = getBossScript(scriptId)!;
    const passive = runBossHook(script, "threatPassiveDungeon", {
      scriptId,
      side: "dungeon",
    });
    expect(passive).toMatchObject({
      status: "ok",
      effect: "dungeonTorchDropOnDungeonEntry",
      lightDrop,
    });
    expect(dungeonTorchDropOnDungeonEntryFromBossThreat(script)).toBe(lightDrop);
  });
});
