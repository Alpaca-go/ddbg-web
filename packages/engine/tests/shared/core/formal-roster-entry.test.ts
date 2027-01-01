import { expect, it } from "vitest";
import { battleDataPlugin } from "../../../../../apps/web/battle-data-plugin";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import type { CoreQuestSources, QuestParty } from "../../../src/shared/dungeon/dungeon-quest-entry";
import {
  FORMAL_HERO_NAMES,
  FORMAL_HEROES_WITH_UNWIRED_COMBAT_SKILLS,
  heroHasUnwiredCombatSkills,
  isFormalHeroName,
} from "../../../src/core/heroes/formal-heroes";
import {
  embarkSkillAllowed,
  formalRosterLevel1ArtSkillIds,
  isFormalHeroRosterPendingAttributes,
} from "../../../src/shared/core/formal-roster-catalog";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { applyCommand } from "../../../src/shared/core/command";
import {
  createCompactQuestSave,
  createQuestReplaySession,
  createQuestSave,
  loadQuestSave,
  replayQuestLog,
} from "../../../src/shared/quest/quest-save";
import { replacementHeroCandidates } from "../../../src/core/heroes/hero-death-estate";
import { readHeroPassiveDefence } from "../../../src/shared/battle/battle-skill-status";

function webQuestSources(): CoreQuestSources {
  const load = battleDataPlugin().load as (id: string) => string;
  const code = load("\0virtual:quest-battle-data");
  const catalog = JSON.parse(code.slice("export const battleData = ".length, -1));
  return {
    ...coreQuestSources,
    catalog: { ...catalog, trinkets: coreQuestSources.catalog.trinkets },
    resolveCards: catalog.resolveCards,
  };
}

function partyFromNames(names: readonly string[], sources: CoreQuestSources): QuestParty {
  return names.map((name, index) => {
    const stat = sources.catalog.heroStats.find((s) => s.name === name && s.level === 1)!;
    const skills = sources.catalog.skills.filter(
      (s) => embarkSkillAllowed(name, s) && s.level === 1,
    );
    return {
      heroStatId: stat.id,
      stance: (["aggressive", "defensive", "ranged", "support"] as const)[index]!,
      skillIds: skills.slice(0, 3).map((s) => s.id),
    };
  });
}

const sources = webQuestSources();

it("旧版卡在奇物预检的存档只移除无效果的末尾重试，保留原牌并可继续存取", () => {
  const start = {
    seed: 1,
    mode: "standard" as const,
    questId: "quest:p001" as const,
    party: partyFromNames(["HOUNDMASTER", "SHIELDBREAKER", "HIGHWAYMAN", "VESTAL"], sources).map(
      (h) => ({ ...h, skillIds: [...h.skillIds] }),
    ),
  };
  const prefix = [
    { type: "rollDungeonProvisions" },
    { type: "resolveChoice", choiceId: "dungeon-starting-provisions:0", optionId: "food" },
    { type: "beginDungeonExploration" },
    { type: "resolveChoice", choiceId: "dungeon-route:2", optionId: "G" },
    { type: "rollDungeonExploration" },
    { type: "resolveChoice", choiceId: "dungeon-die:3", optionId: "hero-0:1" },
    { type: "resolveChoice", choiceId: "dungeon-hazard:4:hero-0:1", optionId: "draw" },
  ] as const;
  const settle = { type: "resolveDungeonCurio" } as const;
  const before = replayQuestLog(start, prefix, sources).game;
  expect(before.dungeon!.curio!.active).toMatchObject({ cardId: "curio:p016", heroId: "hero-0" });
  const commands = [...prefix, settle, settle];
  const v1 = createQuestSave(start, prefix, before, sources);
  // 旧版只写入停点文案，精简快照按约定不含该字段。
  const snapshot = v1.snapshot as unknown as typeof before;
  Object.assign(snapshot.dungeon!.curio!.active!, {
    blockedReason: "Curio状态需要获批完整英雄抗性 / 免疫，尚未结算本卡",
  });
  const v2 = createCompactQuestSave(start, prefix, before, sources);
  const session = createQuestReplaySession(sources);
  for (const save of [v1, v2]) {
    const loaded = session.load({ ...save, commands });
    expect(loaded.commands).toEqual(prefix);
    expect(loaded.game).toEqual(before);
    const next = applyCommand(loaded.game, settle).state;
    expect(next.dungeon!.curio).toMatchObject({ active: null, discard: ["curio:p016"] });
    expect(next.dungeon!.gold).toBe(before.dungeon!.gold + 5);
    const saved = createCompactQuestSave(loaded.start, [...loaded.commands, settle], next, sources);
    expect(session.load(saved).game).toEqual(next);
    const forged = structuredClone(save.snapshot) as unknown as typeof before;
    Object.assign(forged.dungeon!, { gold: 100 });
    expect(() => session.load({ ...save, commands, snapshot: forged })).toThrow();
  }
  expect(() =>
    session.load({ ...v2, commands, stateDigest: "sha256:" + "0".repeat(64) }),
  ).toThrow();
  expect(() =>
    session.load({
      ...v2,
      commands: [...prefix, settle, { ...settle, shriekerProvisionSkipRolls: true }],
    }),
  ).toThrow();
  const other = { ...start, party: coreParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })) };
  const normal = createCompactQuestSave(
    other,
    prefix,
    replayQuestLog(other, prefix, sources).game,
    sources,
  );
  expect(() => session.load({ ...normal, commands })).toThrow();
});

it("正式目录十八名英雄的三张属性面均能按卡号读取防御，无须印刷来源", () => {
  const { heroStats } = sources.catalog;
  for (const name of FORMAL_HERO_NAMES) {
    const stats = heroStats.filter((card) => card.name === name);
    expect(stats.map((card) => card.level).sort(), name).toEqual([1, 2, 3]);
    for (const stat of stats) {
      const target = { heroStatId: stat.id };
      const defence = readHeroPassiveDefence(sources.catalog, target);
      expect(defence, stat.id).toBeDefined();
      const { id, level, attributesVerified, life, rules } = stat;
      const card = { id, name, level, attributesVerified, life, ...(rules && { rules }) };
      expect(readHeroPassiveDefence({ heroStats: [card] }, target), id).toEqual(defence);
      const wrong = { ...stat, id: stats.find((c) => c.level !== level)!.id };
      expect(
        readHeroPassiveDefence({ heroStats: [wrong] }, { heroStatId: wrong.id }),
        id,
      ).toBeUndefined();
    }
  }
});

it("正式名录列出十八名英雄；战斗技能未接线名单已空", () => {
  expect(FORMAL_HERO_NAMES).toHaveLength(18);
  expect(FORMAL_HERO_NAMES.every(isFormalHeroName)).toBe(true);
  expect(FORMAL_HEROES_WITH_UNWIRED_COMBAT_SKILLS).toEqual([]);
  expect(isFormalHeroName("CRUSADER")).toBe(true);
  expect(isFormalHeroName("MUSKETEER")).toBe(true);
  expect(heroHasUnwiredCombatSkills("JESTER")).toBe(false);
  expect(heroHasUnwiredCombatSkills("ABOMINATION")).toBe(false);
  expect(heroHasUnwiredCombatSkills("CRUSADER")).toBe(false);
  expect(
    sources.catalog.heroStats
      .filter((s) => s.level === 1)
      .map((s) => s.name)
      .sort(),
  ).toEqual([...FORMAL_HERO_NAMES].sort());
  expect(sources.catalog.heroStats).toHaveLength(54);
});

it("开局可编入赏金猎人与瘟疫医生；存档往返一致", () => {
  const party = partyFromNames(["BOUNTY HUNTER", "PLAGUE DOCTOR", "CRUSADER", "VESTAL"], sources);
  const game = createCoreDungeonQuest(21, "quest:p001", "radiant", party, sources);
  expect(
    game.dungeon!.heroes.map(
      (h) => sources.catalog.heroStats.find((s) => s.id === h.heroStatId)!.name,
    ),
  ).toEqual(["BOUNTY HUNTER", "PLAGUE DOCTOR", "CRUSADER", "VESTAL"]);
  expect(replacementHeroCandidates(game.dungeon!).map((s) => s.name)).toEqual(
    expect.arrayContaining(["ABOMINATION", "HELLION", "HIGHWAYMAN", "GRAVE ROBBER", "OCCULTIST"]),
  );
  const start = {
    seed: 21,
    questId: "quest:p001" as const,
    mode: "radiant" as const,
    party: party.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
  };
  const save = createQuestSave(start, [], game, sources);
  const loaded = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
  expect(loaded.game).toEqual(game);
  expect(loaded.start.party).toEqual(start.party);
});

it("开局可编入 Jester（已核实属性 + 已转录 I 级技能）；attributesVerified 为 true", () => {
  const party = partyFromNames(["JESTER", "CRUSADER", "HELLION", "HIGHWAYMAN"], sources);
  const game = createCoreDungeonQuest(23, "quest:p001", "standard", party, sources);
  expect(game.dungeon!.heroes[0]!.attributesVerified).toBe(true);
  expect(game.dungeon!.heroes[0]!.heroStatId).toBe("hero_stat:core:h06:p011:front");
  expect(isFormalHeroRosterPendingAttributes("JESTER")).toBe(false);
  expect(heroHasUnwiredCombatSkills("JESTER")).toBe(false);
});

it("开局可编入 Musketeer（已核实属性 + I 级技能）；存档往返一致", () => {
  const party = partyFromNames(["MUSKETEER", "VESTAL", "HELLION", "HIGHWAYMAN"], sources);
  const game = createCoreDungeonQuest(24, "quest:p002", "standard", party, sources);
  expect(
    game.dungeon!.heroes.map(
      (h) => sources.catalog.heroStats.find((s) => s.id === h.heroStatId)!.name,
    ),
  ).toEqual(["MUSKETEER", "VESTAL", "HELLION", "HIGHWAYMAN"]);
  expect(game.dungeon!.heroes[0]!.attributesVerified).toBe(true);
  expect(game.dungeon!.heroes[0]!.heroStatId).toBe("hero_stat:musketeer:h18:p036:front");
  expect(formalRosterLevel1ArtSkillIds("MUSKETEER")).toHaveLength(0);
  expect(isFormalHeroRosterPendingAttributes("MUSKETEER")).toBe(false);
  const start = {
    seed: 24,
    questId: "quest:p002" as const,
    mode: "standard" as const,
    party: party.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
  };
  expect(loadQuestSave(createQuestSave(start, [], game, sources), sources).game).toEqual(game);
});

it("拒绝目录外身份与重复正式英雄；原四核心开局仍可用", () => {
  expect(
    createCoreDungeonQuest(1, "quest:p001", "standard", coreParty, sources).dungeon!.heroes,
  ).toHaveLength(4);
  const outside = partyFromNames(["CRUSADER", "HELLION", "HIGHWAYMAN", "VESTAL"], sources).map(
    (h, i) => (i ? h : { ...h, heroStatId: "hero_stat:jester-not-in-catalog" }),
  );
  expect(() => createCoreDungeonQuest(1, "quest:p001", "standard", outside, sources)).toThrow(
    /正式目录/,
  );
  const duplicate = partyFromNames(
    ["BOUNTY HUNTER", "BOUNTY HUNTER", "CRUSADER", "VESTAL"],
    sources,
  );
  expect(() => createCoreDungeonQuest(1, "quest:p001", "standard", duplicate, sources)).toThrow();
});
