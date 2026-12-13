import { expect, it } from "vitest";
import {
  COVE_BOSS_DESCRIPTION_CARD_ID,
  COVE_BOSS_IDENTITIES,
} from "../../../src/core/bosses/threat-description-catalog";
import { applyCommand } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { locationThreatPool } from "../../../src/core/bosses/location-threat-pool";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { advanceCampaignLevel } from "../../../src/shared/hamlet/hamlet-campaign";
import { naturalHamletStart } from "../../helpers/guild-quest";
import { SANDBOX_COVE_EMBARK_QUEST_IDS } from "../../../../data/src/shared/quests/basic-quests";
import {
  HAMLET_QUEST_DRAW_OPTION,
  legalHamletQuestDrawModes,
} from "../../../src/shared/hamlet/hamlet-location-quest-draw";

const covePacks = ["core", "cove"] as const;

it("未选 Cove：开局威胁池与任务候选均不含 Cove", () => {
  const pool = locationThreatPool({ contentPacks: ["core", "weald"] }, 1);
  expect(
    pool.some((id) => COVE_BOSS_IDENTITIES.some((b) => COVE_BOSS_DESCRIPTION_CARD_ID[b][1] === id)),
  ).toBe(false);
});

it("已选 Cove：I 级开局威胁池含遗迹四张与 Cove 三 Boss", () => {
  const pool = locationThreatPool({ contentPacks: [...covePacks] }, 1);
  expect(pool).toHaveLength(7);
  for (const identity of COVE_BOSS_IDENTITIES) {
    expect(pool).toContain(COVE_BOSS_DESCRIPTION_CARD_ID[identity][1]);
  }
});

it("establishImminentThreat locationBosses：core+cove 写入地点威胁标记", () => {
  const base = createCoreDungeonQuest(
    11,
    "quest:p001",
    "radiant",
    coreParty,
    coreQuestSources,
    true,
    null,
    covePacks,
  );
  const result = applyCommand(base, {
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
  });
  expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(result.state.dungeon!.locationBossThreats).toBe(true);
  const id = result.state.dungeon!.imminentThreatDescriptionCardId!;
  expect(locationThreatPool({ contentPacks: [...covePacks] }, 1)).toContain(id);
});

it("I→II 预览弃置剩余 Cove I 级任务", () => {
  const base = naturalHamletStart(coreQuestSources, 3).game;
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: [...covePacks],
      pending: null,
      hamlet: {
        ...base.dungeon!.hamlet!,
        phase: "preparationComplete",
        remainingDays: 0,
        actedHeroes: [],
        visitedBuildings: [],
        heroOrder: [],
        caretaker: null,
        blockedBuildings: base.dungeon!.hamlet!.weekBlockedBuildings ?? [],
        active: null,
      },
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  for (const id of SANDBOX_COVE_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
});

it("core+weald+cove：合法抽法含 Weald 与 Cove 各 1", () => {
  const modes = legalHamletQuestDrawModes(1, ["core", "weald", "cove"], "quest:p001", []);
  expect(modes.map((m) => m.optionId)).toContain(HAMLET_QUEST_DRAW_OPTION.splitWealdCove);
});

it("core+cove 无 wealdHigherBosses：II 级恐胁池仍含 Cove 三 Boss 描述卡", () => {
  const pool = locationThreatPool({ contentPacks: [...covePacks] }, 2);
  expect(pool.length).toBeGreaterThan(3);
  for (const identity of COVE_BOSS_IDENTITIES) {
    expect(pool).toContain(COVE_BOSS_DESCRIPTION_CARD_ID[identity][2]);
  }
});

it("core+cove：升幕 drawImminentThreatAfterActAdvance 不依赖 wealdHigherBosses", () => {
  const established = applyCommand(
    createCoreDungeonQuest(
      19,
      "quest:p001",
      "radiant",
      coreParty,
      coreQuestSources,
      true,
      null,
      covePacks,
    ),
    { type: "establishImminentThreat", locationBosses: true, locationSources: true },
  );
  expect(established.events.some((e) => e.type === "commandRefused")).toBe(false);
  const {
    activeBossThreatScriptId: _a,
    imminentThreatDescriptionCardId: _c,
    ...dungeonBase
  } = established.state.dungeon!;
  void _a;
  void _c;
  const level2 = {
    ...established.state,
    dungeon: {
      ...dungeonBase,
      campaignLevel: 2 as const,
      defeatedCoveBossIdentities: ["siren" as const],
      defeatedRuinsBossIdentities: [] as const,
    },
  };
  const draw = applyCommand(level2, { type: "drawImminentThreatAfterActAdvance" });
  expect(draw.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(locationThreatPool({ contentPacks: [...covePacks] }, 2)).toContain(
    draw.state.dungeon!.imminentThreatDescriptionCardId,
  );
});
