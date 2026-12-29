import { afterEach, describe, expect, it } from "vitest";
import { clearBossScriptsForTest, listBossScripts } from "../../../src/core/bosses/registry";
import {
  FACE_THE_THREAT_QUEST_ID,
  resolveBossScriptIdForQuest,
} from "../../../src/core/bosses/quest-bridge";
import { ensureBossScriptsForPacks } from "../../../src/shared/core/boss-registration";
import {
  warrensBossActEntry,
  warrensBossThreatDescriptionCards,
} from "../../../src/warrens/bosses/boss-act-entry";

describe("兽窟出征身份与战斗注册", () => {
  afterEach(clearBossScriptsForTest);
  it("单查静态威胁不登记脚本，登记内容包后其他战役仍不可使用", () => {
    clearBossScriptsForTest();
    const cards = warrensBossThreatDescriptionCards([], true);
    expect(new Set(cards).size).toBe(3);
    expect(listBossScripts()).toEqual([]);
    ensureBossScriptsForPacks(["core"]);
    expect(listBossScripts().some((s) => s.id.startsWith("boss:warrens:"))).toBe(false);
    ensureBossScriptsForPacks(["core", "warrens"]);
    const scripts = listBossScripts().filter((s) => s.id.startsWith("boss:warrens:"));
    expect(scripts).toHaveLength(9);
    for (const level of [1, 2, 3] as const) {
      const current = scripts.filter((s) => s.id.endsWith(`:${level}`));
      expect(current).toHaveLength(3);
      for (const { id, combatEntry } of current) {
        const entry = warrensBossActEntry(id, level);
        if (!entry || !combatEntry) throw new Error(`未登记首领战斗卡 ${id}`);
        expect(entry).toMatchObject({
          script: id,
          description: combatEntry.descriptionAbilityCardId,
          card: combatEntry.combatMonsterCardId,
          ability: combatEntry.combatAbilityCardId,
        });
        if (level === 1) expect(cards).toContain(entry.description);
        expect(warrensBossActEntry(id, level === 3 ? 1 : 3)).toBeUndefined();
        const ctx = {
          contentPacks: ["core", "warrens"],
          campaignLevel: level,
          activeBossThreatScriptId: id,
          imminentThreatDescriptionCardId: entry.description,
          warrensFleshII: true,
          warrensSwinePrinceII: true,
          warrensVvulfII: true,
          warrensFleshIII: true,
          warrensSwinePrinceIII: true,
          warrensVvulfIII: true,
        } as const;
        expect(resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, ctx)).toBe(id);
        expect(
          resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, {
            ...ctx,
            contentPacks: ["core", "cove"],
          }),
        ).toBeUndefined();
        if (level > 1)
          expect(
            resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, {
              ...ctx,
              imminentThreatDescriptionCardId: entry.ability,
            }),
          ).toBeUndefined();
      }
    }
  });
});
