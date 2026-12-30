import { afterEach, beforeEach, expect, it } from "vitest";
import { clearBossScriptsForTest, getBossScript } from "../../../src/core/bosses/registry";
import { ensureCampaignBossScriptsRegistered } from "../../../src/shared/core/registry";
import { runFaceTheThreatEmbarkForQuest } from "../../../src/core/bosses/face-the-threat-hooks";
import { resolveBossScriptIdForQuest } from "../../../src/core/bosses/quest-bridge";
import { resolveScriptIdForDescriptionCard } from "../../../src/core/bosses/threat-description-catalog";
import { pounderIBossScript } from "../../../src/weald/bosses/pounder/pounder-i";
import { shriekerIBossScript } from "../../../src/weald/bosses/shrieker/shrieker-i";

beforeEach(clearBossScriptsForTest);
afterEach(clearBossScriptsForTest);

const packs = ["core", "weald", "warrens", "cove"] as const;
for (const [script, rules] of [
  [pounderIBossScript, { pounderDungeonThreats: true, pounderBossBattles: true }],
  [shriekerIBossScript, { shriekerBossBattles: true }],
] as const) {
  const entry = script.combatEntry!;
  const ctx = {
    questId: "quest:p019",
    contentPacks: packs,
    campaignLevel: 1,
    activeBossThreatScriptId: script.id,
    imminentThreatDescriptionCardId: entry.descriptionAbilityCardId,
  } as const;

  it(`${script.displayName} 后台读档后在独立页面按本局开关注册，只有包名不解锁`, () => {
    ensureCampaignBossScriptsRegistered(["core"], rules);
    expect(getBossScript(script.id)).toBeUndefined();
    ensureCampaignBossScriptsRegistered(packs);
    expect(getBossScript(script.id)).toBeUndefined();
    expect(resolveBossScriptIdForQuest(ctx.questId, ctx)).toBeUndefined();
    ensureCampaignBossScriptsRegistered(packs, rules);
    expect(getBossScript(script.id)).toBe(script);
    expect(
      resolveScriptIdForDescriptionCard(entry.descriptionAbilityCardId, packs),
    ).toBeUndefined();
    expect(runFaceTheThreatEmbarkForQuest(ctx).status).toBe("stub");
  });

  it(`${script.displayName} 首次确认首领任务时从实际威胁重建计划，不能借用遗迹默认首领`, () => {
    const actual = runFaceTheThreatEmbarkForQuest({ ...ctx, ...rules });
    expect(actual).toMatchObject({
      status: "ok",
      value: { resolvedScriptId: script.id, combatEntry: entry },
    });
    expect(
      runFaceTheThreatEmbarkForQuest({ ...ctx, ...rules, contentPacks: ["core"] }).status,
    ).toBe("stub");
    expect(
      runFaceTheThreatEmbarkForQuest({
        ...ctx,
        ...rules,
        imminentThreatDescriptionCardId: "boss_ability:p001",
      }).status,
    ).toBe("stub");
  });
}
