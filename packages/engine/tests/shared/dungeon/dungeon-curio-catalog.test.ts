import { questDistributionById } from "../../../../data/src/shared/quests/basic-quests";
import { expect, it } from "vitest";
import coreRaw from "../../../../data/normalized/corebox/curio.json";
import wealdRaw from "../../../../data/normalized/extension/weald/curio.json";
import warrensRaw from "../../../../data/normalized/extension/warrens/curio.json";
import coveRaw from "../../../../data/normalized/extension/cove/curio.json";
import { questMapP001 as layout } from "../../../../data/tests/helpers/quest-map-p001";
import {
  curioFileSchema,
  coveCurioFileSchema,
  wealdCurioFileSchema,
  warrensCurioFileSchema,
} from "../../../../data/src/shared/curios/curio";
import { locationCurioPool } from "../../../../data/src/shared/curios/curio-pool";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import {
  dungeonCurioCatalogValid,
  questCurioCatalogSchema,
} from "../../../src/shared/dungeon/dungeon-curio-catalog";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { drawDungeonCurio } from "../../../src/shared/dungeon/dungeon-curio";
const distribution = questDistributionById("quest:p001");

const core = curioFileSchema.parse(coreRaw).cards;
const weald = locationCurioPool(core, {
  location: "weald",
  cards: wealdCurioFileSchema.parse(wealdRaw).cards,
});
const cove = locationCurioPool(core, {
  location: "cove",
  cards: coveCurioFileSchema.parse(coveRaw).cards,
});
const warrens = locationCurioPool(core, {
  location: "warrens",
  cards: warrensCurioFileSchema.parse(warrensRaw).cards,
});
const create = (cards = core) =>
  createDungeonSandbox(
    1237,
    layout,
    distribution,
    "standard",
    "S",
    [{ id: "h0", stance: "aggressive", stress: 0 }],
    [],
    undefined,
    cards,
  );

it("已登记核心任务和旧沙盒保持原核心目录，不添加快照字段", () => {
  for (const quest of basicQuests) {
    const questId = quest.id;
    if (quest.expeditionRegion === "weald") {
      expect(questCurioCatalogSchema(questId).safeParse(core).success).toBe(false);
      expect(questCurioCatalogSchema(questId).parse(weald)).toEqual(weald);
      continue;
    }
    if (quest.expeditionRegion === "cove") {
      expect(questCurioCatalogSchema(questId).safeParse(core).success).toBe(false);
      expect(questCurioCatalogSchema(questId).parse(cove)).toEqual(cove);
      continue;
    }
    if (quest.expeditionRegion === "warrens") {
      expect(questCurioCatalogSchema(questId).safeParse(cove).success).toBe(false);
      expect(questCurioCatalogSchema(questId).parse(warrens)).toEqual(warrens);
      continue;
    }
    expect(questCurioCatalogSchema(questId).parse(core)).toEqual(core);
    expect(questCurioCatalogSchema(questId).safeParse(weald).success).toBe(false);
  }
  expect(questCurioCatalogSchema(undefined).parse(core)).toEqual(core);
  expect(questCurioCatalogSchema(undefined).safeParse(weald).success).toBe(false);
  expect(create().dungeon!.curio).toEqual({ cards: core, deck: null, discard: [], active: null });
  expect(dungeonCurioCatalogValid(create().dungeon!)).toBe(true);
});

it.each([
  ["cove", "quest:cove:p001", cove],
  ["warrens", "quest:warrens:p001", warrens],
] as const)("%s 任务要求完整地点奇物目录且已启用内容包", (pack, questId, cards) => {
  const quest = basicQuests.find((q) => q.id === questId)!;
  const initial = create();
  const dungeon: DungeonState = {
    ...initial.dungeon!,
    contentPacks: ["core", pack],
    questDistribution: {
      ...quest.distribution,
      counts: quest.distribution.counts.map((c) => ({ ...c })),
    },
    curio: { ...initial.dungeon!.curio!, cards },
  };
  expect(dungeonCurioCatalogValid(dungeon)).toBe(true);
  expect(dungeonCurioCatalogValid({ ...dungeon, contentPacks: ["core"] })).toBe(false);
  expect(dungeonCurioCatalogValid({ ...dungeon, curio: { ...dungeon.curio!, cards: core } })).toBe(
    false,
  );
  expect(
    dungeonCurioCatalogValid({
      ...dungeon,
      curio: { ...dungeon.curio!, cards: [...cards.slice(1), cards[1]!] },
    }),
  ).toBe(false);
});

it("即使启用 Weald，遗迹创建与抽牌也拒绝同为 24 张的异地目录", () => {
  expect(() => create(weald)).toThrow();
  const initial = create();
  const state = {
    ...initial,
    dungeon: {
      ...initial.dungeon!,
      contentPacks: ["core", "weald"] as const,
      phase: "awaitingHazards" as const,
      curio: { ...initial.dungeon!.curio!, cards: weald },
      exploration: {
        from: "S",
        to: "D",
        dicePerHero: 2,
        rolls: [{ id: "curio-roll", heroId: "h0", face: "curio" as const, resolved: false }],
      },
    },
  };
  const before = structuredClone(state);
  expect(dungeonCurioCatalogValid(state.dungeon)).toBe(false);
  const result = drawDungeonCurio(state, "curio-roll", "draw");
  expect(result.state).toBe(state);
  expect(result.events[0]?.type).toBe("commandRefused");
  expect(state).toEqual(before);
});

it("Warrens 已能组奇物牌堆，正式出征仍受地点准入校验", () => {
  const sources = withWarrensQuestSources(coreQuestSources);
  expect(
    locationCurioPool(sources.curios, { location: "warrens", cards: sources.warrens!.curios! }),
  ).toEqual(warrens);
  expect(() =>
    createCampaignQuest(1237, "quest:warrens:p001", "standard", coreParty, sources, [
      "core",
      "warrens",
    ]),
  ).not.toThrow();
  expect(() =>
    createCampaignQuest(1237, "quest:warrens:p001", "standard", coreParty, sources, ["core"]),
  ).toThrow(/Warrens 任务未列入当前正式出征生产路径/);
});
