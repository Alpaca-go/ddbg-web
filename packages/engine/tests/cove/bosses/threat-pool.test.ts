import { describe, expect, it, beforeEach } from "vitest";
import { COVE_BOSS_DESCRIPTION_CARD_ID, COVE_BOSS_IDENTITIES } from "../../../src/cove/catalog";
import { applyCommand } from "../../../src/shared/core/command";
import { locationThreatPool } from "../../../src/core/bosses/location-threat-pool";
import {
  recordLocationBossDefeatsOnThreatCleared,
  resolveScriptIdForDescriptionCard,
} from "../../../src/core/bosses/index";
import { activeBossThreatMatchesDungeonLocation } from "../../../src/core/bosses/threat-campaign";
import { runFaceTheThreatEmbarkForQuest } from "../../../src/core/bosses/face-the-threat-hooks";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { clearBossScriptsForTest } from "../../../src/core/bosses/registry";
import { registerCoveBosses } from "../../../src/cove";
import { SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID } from "../../../src/cove/bosses/shambler/shambler-i";
import { wealdThreatPool } from "../../../src/weald/bosses/threat-pool";

const wealdPacks = ["core", "weald"] as const;
const fullPacks = ["core", "weald", "cove"] as const;

describe("Cove 迫近威胁池", () => {
  it("未选 Cove 包时池与核心＋Weald 一致", () => {
    expect(locationThreatPool({ contentPacks: [...wealdPacks] }, 1)).toEqual(
      wealdThreatPool({ contentPacks: [...wealdPacks] }, 1),
    );
    expect(wealdThreatPool({ contentPacks: [...wealdPacks] }, 1)).toHaveLength(7);
  });

  it("选 Cove 包时 I 级池含三 Cove 描述卡", () => {
    const pool = locationThreatPool({ contentPacks: [...fullPacks] }, 1);
    expect(pool).toHaveLength(10);
    for (const identity of COVE_BOSS_IDENTITIES) {
      expect(pool).toContain(COVE_BOSS_DESCRIPTION_CARD_ID[identity][1]);
    }
  });

  it("击败记录从池中排除 Cove Boss", () => {
    const pool = locationThreatPool(
      {
        contentPacks: [...fullPacks],
        defeatedCoveBossIdentities: ["shambler"],
        defeatedWealdBossIdentities: ["hag"],
      },
      1,
    );
    expect(pool).not.toContain(COVE_BOSS_DESCRIPTION_CARD_ID.shambler[1]);
    expect(pool).not.toContain("boss_ability:weald:p013");
  });

  it("仅核心+Cove 时 II 级池含三 Cove 描述卡且不需 wealdHigherBosses", () => {
    const pool = locationThreatPool({ contentPacks: ["core", "cove"] }, 2);
    expect(pool).toHaveLength(7);
    for (const identity of COVE_BOSS_IDENTITIES) {
      expect(pool).toContain(COVE_BOSS_DESCRIPTION_CARD_ID[identity][2]);
    }
  });
});

describe("Cove 威胁运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    registerCoveBosses();
  });

  it("仅核心+Cove：Shambler II Face the Threat 出征门不依赖 coveHigherBosses", () => {
    const description = COVE_BOSS_DESCRIPTION_CARD_ID.shambler[2]!;
    expect(resolveScriptIdForDescriptionCard(description, ["core", "cove"])).toBe(
      "boss:cove:shambler:2",
    );
    const hook = runFaceTheThreatEmbarkForQuest({
      questId: "quest:p019",
      campaignLevel: 2,
      activeBossThreatScriptId: "boss:cove:shambler:2",
      imminentThreatDescriptionCardId: description,
      contentPacks: ["core", "cove"],
    });
    expect(hook.status).toBe("ok");
  });

  it("Shambler I 描述卡解析并接 Face the Threat 出征", () => {
    expect(
      resolveScriptIdForDescriptionCard(SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID, [...fullPacks]),
    ).toBe("boss:cove:shambler:1");
    const hook = runFaceTheThreatEmbarkForQuest({
      questId: "quest:p019",
      campaignLevel: 1,
      activeBossThreatScriptId: "boss:cove:shambler:1",
      imminentThreatDescriptionCardId: SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID,
      contentPacks: [...fullPacks],
    });
    expect(hook.status).toBe("ok");
    if (hook.status === "ok") {
      expect(hook.value.resolvedScriptId).toBe("boss:cove:shambler:1");
    }
  });

  it("R-273：Cove 威胁地牢侧仅在 Cove 远征生效", () => {
    const ruinsQuest = createCoreDungeonQuest(
      3,
      "quest:p003",
      "standard",
      coreParty,
      coreQuestSources,
    );
    const threatFields = {
      contentPacks: [...fullPacks],
      locationBossThreats: true as const,
      bossLocationSources: true as const,
      activeBossThreatScriptId: "boss:cove:shambler:1" as const,
    };
    const cove = {
      ...ruinsQuest,
      dungeon: {
        ...ruinsQuest.dungeon!,
        ...threatFields,
        bossExpeditionRegion: "cove" as const,
        questDistribution: { ...ruinsQuest.dungeon!.questDistribution!, questId: "quest:p019" },
      },
    };
    const ruins = {
      ...ruinsQuest,
      dungeon: { ...ruinsQuest.dungeon!, ...threatFields },
    };
    expect(activeBossThreatMatchesDungeonLocation(cove.dungeon!)).toBe(true);
    expect(activeBossThreatMatchesDungeonLocation(ruins.dungeon!)).toBe(false);
  });

  it("击败 Shambler 记录 defeatedCoveBossIdentities", () => {
    const d = createCoreDungeonQuest(
      1,
      "quest:p019",
      "standard",
      coreParty,
      coreQuestSources,
      true,
      null,
      [...fullPacks],
    ).dungeon!;
    const after = recordLocationBossDefeatsOnThreatCleared(
      { ...d, locationBossThreats: true },
      "boss:cove:shambler:1",
    );
    expect(after.defeatedCoveBossIdentities).toEqual(["shambler"]);
  });
});

describe("Cove 定威胁生产命令", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
  });

  it("仅核心+Cove：locationBosses 不附带 Weald 生产标记", () => {
    const source = createCoreDungeonQuest(
      9,
      "quest:p019",
      "standard",
      coreParty,
      coreQuestSources,
      true,
      null,
      ["core", "cove"],
    );
    const result = applyCommand(source, {
      type: "establishImminentThreat",
      locationBosses: true,
      locationSources: true,
    });
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(result.state.dungeon!.wealdHigherBosses).toBeUndefined();
    expect(result.state.dungeon!.locationBossThreats).toBe(true);
    expect(locationThreatPool({ contentPacks: ["core", "cove"] }, 1)).toContain(
      result.state.dungeon!.imminentThreatDescriptionCardId!,
    );
  });

  it("固定 seed 41：Shambler 入池且脚本挂接", () => {
    const productionCommand = {
      type: "establishImminentThreat",
      locationBosses: true,
      locationSources: true,
      wealdHigherBosses: true,
      shriekerBossBattles: true,
      pounderBossBattles: true,
      pounderDungeonThreats: true,
      pounderHamletThreats: true,
    } as const;
    const source = createCoreDungeonQuest(
      41,
      "quest:p019",
      "standard",
      coreParty,
      coreQuestSources,
      true,
      null,
      [...fullPacks],
    );
    const result = applyCommand(source, productionCommand);
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    const id = result.state.dungeon!.imminentThreatDescriptionCardId!;
    expect(locationThreatPool({ contentPacks: [...fullPacks] }, 1)).toContain(id);
    if (id === SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID) {
      expect(result.state.dungeon!.activeBossThreatScriptId).toBe("boss:cove:shambler:1");
    }
  });
});
