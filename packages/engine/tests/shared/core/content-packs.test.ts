import { beforeEach, expect, it } from "vitest";
import { sourcesForContentPacks } from "../../../src/shared/core/content-packs";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { applyCommand } from "../../../src/shared/core/command";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { clearBossScriptsForTest, listBossScripts } from "../../../src/core/bosses/registry";
import { ensureCoreBossScriptsRegistered } from "../../../src/core/bosses/boss-scripts";
import { ensureCampaignBossScriptsRegistered } from "../../../src/shared/core/registry";
import { setActiveBossThreat } from "../../../src/core/bosses/active-boss-threat-command";
import { readActiveBossThreatScript } from "../../../src/core/bosses/threat-passive-runtime";
import type { ContentPackId } from "../../../src/shared/core/content-packs";
import { replacementHeroCandidates } from "../../../src/core/heroes/hero-death-estate";
import { skillBelongsToFormalHero } from "../../../src/shared/core/formal-roster-catalog";
import { naturalHamletStart } from "../../helpers/guild-quest";
import { HAMLET_QUEST_DRAW_OPTION } from "../../../src/shared/hamlet/hamlet-location-quest-draw";
import { cardContentPack } from "../../../../data/src/shared/content-packs";
import { resolveScriptIdForDescriptionCard } from "../../../src/core/bosses/threat-description-catalog";
import { HAG_I_DESCRIPTION_ABILITY_CARD_ID } from "../../../src/weald/bosses/hag/hag-i";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import coveLarge from "../../../../data/normalized/extension/cove/monster_large.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import {
  coveCurioFileSchema,
  warrensCurioFileSchema,
} from "../../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { COVE_LEVEL_ONE_MONSTER_IDENTITIES } from "../../../../data/src/cove/monsters/monsters.build";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import { buildCoveLevelOneLocationDecks } from "../../../../data/src/cove/quests/location-decks";
import {
  normalizedMonsterLargeFileSchema,
  normalizedMonsterMediumFileSchema,
} from "../../../../data/src/shared/schema";
import warrensCurio from "../../../../data/normalized/extension/warrens/curio.json";
import warrensRoom from "../../../../data/normalized/extension/warrens/room.json";
import warrensTiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";
import warrensMedium from "../../../../data/normalized/extension/warrens/monster_medium.json";
import warrensLarge from "../../../../data/normalized/extension/warrens/monster_large.json";
import { buildWarrensMonsterCatalogViews } from "../../../src/warrens/monsters/warrens-monster-catalog";
import { warrensRoomFileSchema } from "../../../../data/src/warrens/rooms/room";
import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile";
import warrensPunchboard from "../../../../data/normalized/extension/warrens/punchboard.json";
import { warrensPunchboardFileSchema } from "../../../../data/src/warrens/punchboard/punchboard";
import warrensBossRooms from "../../../../data/normalized/extension/warrens/boss_rooms.json";
import { warrensBossRoomFileSchema } from "../../../../data/src/warrens/rooms/room";

beforeEach(clearBossScriptsForTest);
const start = {
  seed: 2,
  questId: "quest:p001" as const,
  mode: "radiant" as const,
  party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  bossEdgeRooms: true,
};
const campaign = (packs: readonly ContentPackId[] = ["core"]) =>
  createCampaignQuest(start.seed, start.questId, start.mode, start.party, coreQuestSources, packs);

it("核心注册入口不再注册任何扩展 Boss", () => {
  ensureCoreBossScriptsRegistered();
  expect(listBossScripts().length).toBeGreaterThan(0);
  expect(listBossScripts().every((s) => /^boss:(ruins|darkest):/.test(s.id))).toBe(true);
  expect(
    resolveScriptIdForDescriptionCard(HAG_I_DESCRIPTION_ABILITY_CARD_ID, ["core"]),
  ).toBeUndefined();
  expect(
    resolveScriptIdForDescriptionCard(HAG_I_DESCRIPTION_ABILITY_CARD_ID, ["core", "weald"]),
  ).toBe("boss:weald:hag:1");
  expect(() => cardContentPack({ id: "monster:unregistered:001" })).toThrow("未登记");
});

it("每个扩展独立启用，并允许多选；注册缓存不改变另一战役的权限", () => {
  const scripts = [
    ["weald", "boss:weald:hag:1"],
    ["warrens", "boss:warrens:swine_prince:1"],
    ["warrens", "boss:warrens:flesh:1"],
    ["cove", "boss:cove:siren:1"],
  ] as const;
  for (const pack of ["weald", "warrens", "cove"] as const) {
    clearBossScriptsForTest();
    ensureCampaignBossScriptsRegistered(["core", pack]);
    for (const [owner, scriptId] of scripts)
      expect(listBossScripts().some((s) => s.id === scriptId)).toBe(owner === pack);
  }
  ensureCampaignBossScriptsRegistered(["core", "weald", "warrens", "cove"]);
  for (const [owner, scriptId] of scripts) {
    const core = campaign();
    const denied = setActiveBossThreat(core, { type: "setActiveBossThreat", scriptId });
    expect(denied.state).toBe(core);
    expect(denied.events[0]?.type).toBe("commandRefused");
    const enabled = campaign(["core", owner]);
    const result = setActiveBossThreat(enabled, { type: "setActiveBossThreat", scriptId });
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(readActiveBossThreatScript(result.state.dungeon!)?.id).toBe(scriptId);
    const invalid = { ...core, dungeon: { ...core.dungeon!, activeBossThreatScriptId: scriptId } };
    expect(readActiveBossThreatScript(invalid.dungeon)).toBeUndefined();
    expect(applyCommand(invalid, { type: "ping", message: "probe" }).events[0]?.type).toBe(
      "commandRefused",
    );
  }
});

it("核心包单独启用时，十八名英雄及全部等级技能仍可开局和替补", () => {
  const source = sourcesForContentPacks(coreQuestSources, ["core"]);
  expect(source.catalog.heroStats).toEqual(coreQuestSources.catalog.heroStats);
  expect(source.catalog.skills).toEqual(coreQuestSources.catalog.skills);
  const all = source.catalog.heroStats.filter((s) => s.level === 1);
  expect(all).toHaveLength(18);
  for (const stat of all) {
    const heroes = [stat, ...all.filter((s) => s.name !== stat.name)].slice(0, 4);
    const party = heroes.map((s, index) => ({
      heroStatId: s.id,
      stance: coreParty[index]!.stance,
      skillIds: source.catalog.skills
        .filter((c) => c.level === 1 && skillBelongsToFormalHero(s.name, c))
        .slice(0, 3)
        .map((c) => c.id),
    }));
    expect(
      createCampaignQuest(2, "quest:p001", "radiant", party, coreQuestSources).dungeon?.heroes,
    ).toHaveLength(4);
  }
  const game = campaign();
  expect(replacementHeroCandidates(game.dungeon!)).toHaveLength(14);
});

it("Warrens 目录仅在勾选 Warrens 包时进入战役来源", () => {
  const warrens = {
    curios: warrensCurioFileSchema.parse(warrensCurio).cards,
    rooms: warrensRoomFileSchema.parse(warrensRoom).cards,
    roomTiles: warrensRoomTileGeometryFileSchema.parse(warrensTiles).tiles,
  };
  const sources = { ...coreQuestSources, warrens };
  expect(sourcesForContentPacks(sources, ["core"]).warrens).toBeUndefined();
  expect(sourcesForContentPacks(sources, ["core", "cove"]).warrens).toBeUndefined();
  const enabled = sourcesForContentPacks(sources, ["core", "warrens"]);
  expect(enabled.warrens?.curios).toHaveLength(16);
  expect(enabled.warrens?.rooms).toHaveLength(9);
  expect(enabled.warrens?.roomTiles).toHaveLength(12);
  expect(enabled.warrens?.rooms?.every((c) => c.id.startsWith("room:warrens:"))).toBe(true);
  expect(cardContentPack(enabled.warrens!.curios![0]!)).toBe("warrens");
});

it("Warrens 普通怪物目录仅在勾选 Warrens 包时进入战役来源", () => {
  const warrensViews = buildWarrensMonsterCatalogViews(warrensMedium, warrensLarge);
  const sources = {
    ...coreQuestSources,
    warrens: { medium: warrensMedium, large: warrensLarge },
    catalog: {
      ...coreQuestSources.catalog,
      monsters: [...coreQuestSources.catalog.monsters, ...warrensViews],
    },
  };
  expect(sourcesForContentPacks(sources, ["core"]).warrens).toBeUndefined();
  const coreWarrensIds = sourcesForContentPacks(sources, ["core"])
    .catalog.monsters.filter((c) => c.id.startsWith("monster_"))
    .map((c) => c.id);
  expect(coreWarrensIds.every((id) => !id.includes(":warrens:"))).toBe(true);
  const enabled = sourcesForContentPacks(sources, ["core", "warrens"]);
  expect(enabled.warrens?.medium).toBe(warrensMedium);
  const warrensIds = enabled.catalog.monsters
    .filter((c) => c.id.includes(":warrens:"))
    .map((c) => c.id);
  expect(warrensIds).toHaveLength(7);
  expect(warrensIds.every((id) => cardContentPack({ id }) === "warrens")).toBe(true);
});

it("Warrens 冲压板目录仅在勾选 Warrens 包时进入战役来源", () => {
  const punchboard = warrensPunchboardFileSchema.parse(warrensPunchboard);
  const sources = { ...coreQuestSources, warrens: { punchboard } };
  expect(sourcesForContentPacks(sources, ["core"]).warrens).toBeUndefined();
  expect(sourcesForContentPacks(sources, ["core", "cove"]).warrens).toBeUndefined();
  const enabled = sourcesForContentPacks(sources, ["core", "warrens"]);
  expect(enabled.warrens?.punchboard?.components).toHaveLength(4);
  expect(
    enabled.warrens?.punchboard?.components.every((c) =>
      c.id.startsWith("punchboard_component:warrens:"),
    ),
  ).toBe(true);
  expect(enabled.warrens?.punchboard?.sheet.geometryVerified).toBe(false);
  expect(cardContentPack(enabled.warrens!.punchboard!.sheet)).toBe("warrens");
});

it("Warrens Boss 房仅在勾选 Warrens 包时进入战役来源", () => {
  const warrens = {
    bossRoomSources: warrensBossRoomFileSchema.parse(warrensBossRooms).cards,
  };
  const sources = { ...coreQuestSources, warrens };
  expect(sourcesForContentPacks(sources, ["core"]).warrens).toBeUndefined();
  const enabled = sourcesForContentPacks(sources, ["core", "warrens"]);
  expect(enabled.warrens?.bossRoomSources).toHaveLength(3);
  expect(enabled.warrens?.bossRoomSources?.every((c) => c.id.startsWith("room:warrens:"))).toBe(
    true,
  );
  expect(enabled.warrens?.bossRoomSources?.every((c) => c.poolEligible === false)).toBe(true);
  expect(cardContentPack(enabled.warrens!.bossRoomSources![0]!)).toBe("warrens");
});

it("Cove Curio、房间与 I 级怪物目录仅在勾选 Cove 包时进入战役来源", () => {
  const monsters = {
    medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
    large: normalizedMonsterLargeFileSchema.parse(coveLarge).cards,
    excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
  };
  const cove = {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters,
  };
  const sources = { ...coreQuestSources, cove };
  expect(sourcesForContentPacks(sources, ["core"]).cove).toBeUndefined();
  expect(sourcesForContentPacks(sources, ["core", "weald"]).cove).toBeUndefined();
  const enabled = sourcesForContentPacks(sources, ["core", "cove"]);
  expect(enabled.cove?.curios).toHaveLength(16);
  expect(enabled.cove?.curios.every((card) => card.id.startsWith("curio:cove:"))).toBe(true);
  expect(enabled.cove?.rooms).toHaveLength(9);
  expect(enabled.cove?.rooms?.every((card) => card.id.startsWith("room:cove:"))).toBe(true);
  expect(enabled.cove?.bossRoomSources).toHaveLength(3);
  expect(enabled.cove?.bossRoomSources.every((card) => card.poolEligible === false)).toBe(true);
  expect(enabled.cove?.monsters.medium).toHaveLength(COVE_LEVEL_ONE_MONSTER_IDENTITIES.length);
  expect(enabled.cove?.monsters.large).toHaveLength(0);
  expect(
    enabled.cove?.monsters.medium.every((card) => card.id.startsWith("monster_medium:cove:")),
  ).toBe(true);
  expect(enabled.cove?.monsters.excludedSources).toHaveLength(15);
  expect(cardContentPack(enabled.cove!.curios[0]!)).toBe("cove");
  expect(cardContentPack(enabled.cove!.rooms[0]!)).toBe("cove");
  expect(cardContentPack(enabled.cove!.monsters.medium[0]!)).toBe("cove");
  expect(
    enabled.cove!.rooms.every(
      (card) => !enabled.cove!.bossRoomSources.some((boss) => boss.id === card.id),
    ),
  ).toBe(true);
  expect(
    sourcesForContentPacks(sources, ["core"]).catalog.monsters.every(
      (card) => !card.id.startsWith("monster_medium:cove:"),
    ),
  ).toBe(true);
});

it("Cove I 级地点牌堆仅在选择 Cove 包时由可信来源登记，不串入 core/weald", () => {
  const monsters = {
    medium: normalizedMonsterMediumFileSchema.parse(coveMedium),
    large: normalizedMonsterLargeFileSchema.parse(coveLarge).cards,
    excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
  };
  const coveSources = {
    medium: monsters.medium,
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
  };
  const input = {
    contentPacks: ["core", "cove"] as const,
    coreMonsterPool: coreQuestSources.monsters,
    coreCurios: coreQuestSources.curios,
    cove: coveSources,
  };
  const decks = buildCoveLevelOneLocationDecks(input);
  expect(decks.monsters.local).toHaveLength(17);
  expect(decks.monsters.common).toHaveLength(31);
  expect(decks.curios).toHaveLength(24);
  expect(decks.rooms).toHaveLength(9);
  expect(() =>
    buildCoveLevelOneLocationDecks({ ...input, contentPacks: ["core", "weald"] }),
  ).toThrow("未启用");
  expect(() => buildCoveLevelOneLocationDecks({ ...input, contentPacks: ["core"] })).toThrow(
    "未启用",
  );
  expect(sourcesForContentPacks(coreQuestSources, ["core"]).cove).toBeUndefined();
});

it("所有非英雄来源在建池前按包过滤，同包条目保序；不修改输入", () => {
  const base = coreQuestSources;
  const marked = <T extends { readonly id: string }>(cards: readonly T[]) => [
    cards[0]!,
    ...(["weald", "warrens", "cove"] as const).map((p) => ({ ...cards[0]!, id: `probe:${p}:001` })),
  ];
  const sources = {
    ...base,
    catalog: {
      ...base.catalog,
      monsters: marked(base.catalog.monsters),
      conditions: {
        ...base.catalog.conditions!,
        diseases: marked(base.catalog.conditions!.diseases),
        quirks: marked(base.catalog.conditions!.quirks),
      },
      trinkets: { ...base.catalog.trinkets!, cards: marked(base.catalog.trinkets!.cards) },
    },
    monsters: marked(base.monsters),
    rooms: marked(base.rooms),
    curios: marked(base.curios),
    resolveCards: marked(base.resolveCards),
  };
  const original = JSON.stringify(sources);
  const filtered = sourcesForContentPacks(sources, ["core", "weald", "cove"]);
  const lists = [
    filtered.catalog.monsters,
    filtered.monsters,
    filtered.rooms,
    filtered.curios,
    filtered.resolveCards,
    filtered.catalog.conditions!.diseases,
    filtered.catalog.conditions!.quirks,
    filtered.catalog.trinkets!.cards,
  ];
  for (const list of lists) {
    expect(list.map((c) => c.id).slice(1)).toEqual(["probe:weald:001", "probe:cove:001"]);
    expect(list).toHaveLength(3);
  }
  expect(JSON.stringify(sources)).toBe(original);
});

it("包选择随命令重放及存档恢复，篡改选择/快照均拒绝；旧档保留原行为", () => {
  const game = campaign(["core", "cove", "weald"]);
  const command = { type: "establishImminentThreat" } as const;
  const result = applyCommand(game, command);
  expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
  const saved = createQuestSave(start, [command], result.state, coreQuestSources);
  expect(saved.start.contentPacks).toEqual(["core", "weald", "cove"]);
  expect(loadQuestSave(saved, coreQuestSources).game).toEqual(result.state);
  const changed = structuredClone(saved);
  changed.start.contentPacks = ["core"];
  expect(() => loadQuestSave(changed, coreQuestSources)).toThrow();
  const stripped = structuredClone(saved);
  delete stripped.start.contentPacks;
  expect(() => loadQuestSave(stripped, coreQuestSources)).toThrow();
  const legacy = createCoreDungeonQuest(
    2,
    start.questId,
    start.mode,
    start.party,
    coreQuestSources,
  );
  const oldSave = createQuestSave(start, [], legacy, coreQuestSources);
  expect(oldSave.start.contentPacks).toBeUndefined();
  expect(loadQuestSave(oldSave, coreQuestSources).game).toEqual(legacy);
  expect(() => campaign([])).toThrow();
  expect(() => campaign(["core", "core"])).toThrow();
  expect(() => campaign(["weald"])).toThrow();
});

it("回村再出征保留包选择和共享英雄目录", () => {
  const prefix = naturalHamletStart(coreQuestSources, 6);
  const d = prefix.game.dungeon!;
  // 明示准备结束夹具，只收束村庄天数，不改变 RNG、英雄或持牌。
  const contentPacks = ["core", "weald", "cove"] as const;
  const state = {
    ...prefix.game,
    dungeon: {
      ...d,
      contentPacks,
      pending: null,
      hamlet: {
        ...d.hamlet!,
        phase: "preparationComplete" as const,
        remainingDays: 0,
        actedHeroes: [],
        visitedBuildings: [],
        heroOrder: [],
        caretaker: null,
        blockedBuildings: d.hamlet!.weekBlockedBuildings ?? [],
        active: null,
      },
    },
  };
  let offered = applyCommand(state, { type: "offerNextQuest" });
  expect(offered.events.some((e) => e.type === "commandRefused")).toBe(false);
  while (offered.state.dungeon!.pending?.id.startsWith("hamlet-quest-draw:")) {
    const draw = offered.state.dungeon!.pending!;
    const ruinsTwo = draw.options.find((o) => o.id === HAMLET_QUEST_DRAW_OPTION.ruinsTwo);
    expect(ruinsTwo).toBeDefined();
    offered = applyCommand(offered.state, {
      type: "resolveChoice",
      choiceId: draw.id,
      optionId: ruinsTwo!.id,
    });
    expect(offered.events.some((e) => e.type === "commandRefused")).toBe(false);
  }
  const choice = offered.state.dungeon!.pending!;
  const embarked = applyCommand(offered.state, {
    type: "resolveChoice",
    choiceId: choice.id,
    optionId: choice.options[0]!.id,
  });
  expect(embarked.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(embarked.state.dungeon!.contentPacks).toEqual(contentPacks);
  expect(embarked.state.dungeon!.battleCatalog!.heroStats).toEqual(d.battleCatalog!.heroStats);
});
