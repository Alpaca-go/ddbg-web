import { expect, it } from "vitest";
import { basicQuests } from "../../../data/src/shared/quests/basic-quests";
import { WEALD_QUEST_FRONT } from "../../../data/src/weald/quests/quest-cards";
import {
  legacyWealdDistributionSources,
  legacyWealdRoomEffects,
} from "../../src/weald/quests/legacy-save-metadata";
import medium from "../../../data/normalized/extension/weald/monster_medium.json";
import large from "../../../data/normalized/extension/weald/monster_large.json";
import curios from "../../../data/normalized/extension/weald/curio.json";
import { wealdCurioFileSchema } from "../../../data/src/shared/curios/curio";
import { restoreLegacyWealdTargets } from "../../src/weald/monsters/weald-target-compat";
import { applyCommand, type Command, type GameState } from "../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { coreQuestSources } from "../helpers/core-quest";
import { naturalParty, naturalQuest } from "../helpers/natural-quest";
import { currentHamletHero, hamletActionOptions } from "../../src/shared/hamlet/hamlet-actions";
import { createQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { dungeonMonsterPoolThrough } from "../../src/shared/core/monster-pool-runtime";
import { nextExpeditionLocationDecks } from "../../src/shared/hamlet/hamlet-location-embark";
import { recoverHamletPools } from "../../src/shared/hamlet/hamlet-return-pools";

const sources = {
  ...coreQuestSources,
  weald: { medium, large, curios: wealdCurioFileSchema.parse(curios).cards },
};
const packs = ["core", "weald"] as const;

function withLegacyMonsterMetadata<
  T extends {
    id: string;
    skills: readonly { rules?: { wealdAttack?: object } }[];
  },
>(monsters: readonly T[]) {
  return monsters.map((monster) =>
    monster.id === "monster_medium:weald:p015"
      ? { ...monster, verifiedRuleRulings: ["R-244", "R-247", "R-253"] }
      : {
          ...monster,
          skills: monster.skills.map((skill) => {
            const attack = skill.rules?.wealdAttack;
            return attack
              ? { ...skill, rules: { ...skill.rules, wealdAttack: { ...attack, ruling: "R-230" } } }
              : skill;
          }),
        },
  );
}

function withLegacyWealdMetadata(game: GameState) {
  const dungeon = game.dungeon!;
  const questDistribution = dungeon.questDistribution!;
  const roomCards = dungeon.roomCards!;
  const source = legacyWealdDistributionSources[questDistribution.questId];
  if (!source) throw new Error("缺少旧分布夹具");
  return {
    ...game,
    dungeon: {
      ...dungeon,
      questDistribution: { ...questDistribution, source },
      battleCatalog: {
        ...dungeon.battleCatalog!,
        monsters: withLegacyMonsterMetadata(dungeon.battleCatalog!.monsters),
      },
      roomCards: {
        ...roomCards,
        cards: roomCards.cards.map((card) => ({
          ...card,
          verifiedEffect: legacyWealdRoomEffects[card.id] ?? null,
          pendingReview: [],
        })),
      },
    },
  };
}

function journey(questId: "quest:p001" | "quest:weald:p005" = "quest:p001") {
  const start = {
    seed: 2,
    questId,
    mode: "radiant" as const,
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    bossEdgeRooms: true,
    stygianRoomRules: "full" as const,
  };
  let game = createCoreDungeonQuest(
    2,
    questId,
    "radiant",
    naturalParty,
    sources,
    true,
    "full",
    packs,
  );
  const commands: Command[] = [];
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    expect(
      result.events.filter((e) => e.type === "commandRefused"),
      JSON.stringify(result.events),
    ).toEqual([]);
    commands.push(command);
    game = result.state;
  };
  const settle = () => {
    for (let i = 0; game.dungeon?.pending && i < 100; i++) {
      const pending = game.dungeon.pending;
      step({ type: "resolveChoice", choiceId: pending.id, optionId: pending.options[0]!.id });
    }
    expect(game.dungeon?.pending).toBeFalsy();
  };
  const save = () => {
    const saved = createQuestSave(start, commands, game, sources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(saved)), sources);
    expect(restored.game).toEqual(game);
    expect(restored.commands).toEqual(commands);
    game = restored.game;
    return saved;
  };
  const prepareHamlet = () => {
    step({ type: "leaveDungeon" });
    settle();
    step({ type: "summarizeDungeonQuest" });
    step({ type: "beginReturnToHamlet" });
    settle();
    step({ type: "finishReturnToHamlet" });
    step({ type: "drawHamletEvent" });
    settle();
    for (let i = 0; game.dungeon!.hamlet!.phase !== "preparationComplete" && i < 100; i++) {
      if (game.dungeon!.hamlet!.phase === "awaitingCaretaker") {
        step({ type: "rollHamletCaretaker" });
        continue;
      }
      const actorId = currentHamletHero(game)!.id;
      const speech = { type: "useHamletSkill", actorId, skill: "zealousSpeech" } as const;
      if (!applyCommand(game, speech).events.some((e) => e.type === "commandRefused")) step(speech);
      else {
        const service = hamletActionOptions(game)
          .map((o) => o.command)
          .find((c) => c.type === "visitHamletBuilding");
        if (!service) throw new Error(`村庄无可用服务 ${actorId}`);
        step(service);
        settle();
      }
    }
    expect(game.dungeon!.hamlet!.phase).toBe("preparationComplete");
  };
  const embark = (mode: "weald-two" | "ruins-two") => {
    step({ type: "offerNextQuest" });
    save();
    const draw = game.dungeon!.pending!;
    const option = draw.options.find((o) => o.id === `hamlet-quest-draw:${mode}`)!;
    expect(option).toBeDefined();
    step({ type: "resolveChoice", choiceId: draw.id, optionId: option.id });
    save();
    const pending = game.dungeon!.pending!;
    step({ type: "resolveChoice", choiceId: pending.id, optionId: pending.options[0]!.id });
    save();
  };
  return {
    start,
    commands,
    step,
    settle,
    save,
    prepareHamlet,
    embark,
    get game() {
      return game;
    },
    observe(state: typeof game, command: Command) {
      commands.push(command);
      game = state;
    },
  };
}

it("公开日志：遗迹 → Weald → 遗迹，抽法／任务待选与出征补给均可恢复且来源不串池", () => {
  const run = journey();
  run.step({ type: "rollDungeonProvisions" });
  run.settle();
  run.prepareHamlet();
  run.embark("weald-two");
  const d = run.game.dungeon!;
  expect(d.roomCards!.cards.every((c) => c.location === "weald")).toBe(true);
  expect(d.curio!.cards.filter((c) => c.id.includes(":weald:"))).toHaveLength(16);
  expect(dungeonMonsterPoolThrough(d.monsterPool!, 1)).toHaveLength(
    d.monsterPool!.monsterDrawScope ? 14 : 45,
  );
  expect(d.discardedQuests).toContain("quest:p001");
  const embarked = run.save();
  const legacyEmbarked = { ...embarked, snapshot: withLegacyWealdMetadata(run.game) };
  expect(loadQuestSave(JSON.parse(JSON.stringify(legacyEmbarked)), sources).game).toEqual(run.game);
  run.step({ type: "rollDungeonProvisions" });
  run.settle();
  run.save();
  run.prepareHamlet();
  run.embark("ruins-two");
  const back = run.game.dungeon!;
  expect(back.roomCards!.cards.some((c) => c.location === "weald")).toBe(false);
  expect(back.curio!.cards.some((c) => c.id.includes(":weald:"))).toBe(false);
  expect(back.monsterPool!.location).toBeUndefined();
  expect(back.monsterPool!.monsterDrawScope).toBeUndefined();
  expect(back.battleCatalog!.monsters.some((c) => c.id.includes(":weald:"))).toBe(false);
  const saved = run.save();
  const forged = JSON.parse(JSON.stringify(saved));
  forged.snapshot.dungeon.monsterPool.location = "weald";
  expect(() => loadQuestSave(forged, sources)).toThrow();
  const disabled = JSON.parse(JSON.stringify(saved));
  disabled.start.contentPacks = ["core"];
  expect(() => loadQuestSave(disabled, sources)).toThrow();
}, 120000);

it("Weald 探索与真实战斗创建停点可保存恢复，日志不得注入房间或怪物", () => {
  const run = journey("quest:weald:p005");
  const stop = new Error("已到达首场真实战斗");
  expect(() =>
    naturalQuest(2, "quest:weald:p005", false, sources, 4, {
      continueFrom: run.game,
      observe: (state, command) => {
        run.observe(state, command);
        if (state.battle) throw stop;
      },
    }),
  ).toThrow(stop);
  expect(run.game.dungeon!.phase).toBe("inBattle");
  run.save();
  run.step({ type: "startBattle" });
  run.save();
  run.step({ type: "drawInitiative" });
  const saved = run.save();
  const battle = run.game.battle!;
  const old = {
    ...saved,
    snapshot: {
      ...withLegacyWealdMetadata(run.game),
      battle: { ...battle, monsters: withLegacyMonsterMetadata(battle.monsters!) },
    },
  };
  expect(loadQuestSave(JSON.parse(JSON.stringify(old)), sources).game).toEqual(run.game);
  const badRules = JSON.parse(JSON.stringify(old));
  const skill = badRules.snapshot.dungeon.battleCatalog.monsters
    .flatMap((monster: { skills: { rules?: { wealdAttack?: object } }[] }) => monster.skills)
    .find((row: { rules?: { wealdAttack?: object } }) => row.rules?.wealdAttack);
  expect(skill).toBeDefined();
  skill.rules.wealdAttack.damage++;
  expect(() => loadQuestSave(badRules, sources)).toThrow(/快照与回放不一致/);
  const forged = JSON.parse(JSON.stringify(saved));
  forged.snapshot.battle.rngCursor++;
  expect(() => loadQuestSave(forged, sources)).toThrow();
}, 120000);

it("Purge 的当地专用范围不传入其它任务；旁置目标房回村守恒", () => {
  const run = journey();
  for (const questId of [
    "quest:weald:p001",
    "quest:weald:p002",
    "quest:weald:p003",
    "quest:weald:p004",
    "quest:weald:p005",
  ] as const) {
    const created = createCoreDungeonQuest(
      2,
      questId,
      "radiant",
      naturalParty,
      sources,
      true,
      "full",
      packs,
    );
    expect(recoverHamletPools(created.dungeon!, 2).status).toBe("resolved");
    const decks = nextExpeditionLocationDecks(
      {
        ...created.dungeon!,
        monsterPool: { ...created.dungeon!.monsterPool!, monsterDrawScope: "wealdLocalOnly" },
      },
      "quest:weald:p005",
    )!;
    expect((decks.monsterPool as { monsterDrawScope?: string }).monsterDrawScope).toBeUndefined();
    expect(dungeonMonsterPoolThrough(decks.monsterPool, 1)).toHaveLength(45);
  }
  expect(nextExpeditionLocationDecks(run.game.dungeon!, "quest:p001")).toBeNull();
});

it("R-275 旧 Weald 存档严格保留原目录，续玩后按四目标目录保存", () => {
  const start = {
    seed: 2,
    questId: "quest:weald:p005" as const,
    mode: "radiant" as const,
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    bossEdgeRooms: true,
    stygianRoomRules: "full" as const,
  };
  const initial = createCoreDungeonQuest(
    2,
    start.questId,
    start.mode,
    naturalParty,
    sources,
    true,
    "full",
    packs,
  );
  const original = createQuestSave(start, [], initial, sources);
  const snapshot = restoreLegacyWealdTargets(initial);
  expect(snapshot).not.toEqual(initial);
  const old = {
    ...original,
    rulesVersion: "core-quest-r225-r227",
    snapshot: withLegacyWealdMetadata(snapshot),
  };
  const restored = loadQuestSave(old, sources);
  expect(restored.game).toEqual(snapshot);
  expect(restored.start.legacyWealdTargetCommandCount).toBe(0);
  const command = { type: "rollDungeonProvisions" } as const;
  const next = applyCommand(restored.game, command);
  expect(next.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  const saved = createQuestSave(restored.start, [command], next.state, sources);
  expect(saved.rulesVersion).toBe("core-quest-r275");
  expect(loadQuestSave(saved, sources).game).toEqual(next.state);
  expect(next.state.dungeon?.battleCatalog?.monsters).toEqual(
    initial.dungeon?.battleCatalog?.monsters,
  );
  expect(() =>
    loadQuestSave({ ...old, snapshot: withLegacyWealdMetadata(initial) }, sources),
  ).toThrow("存档快照与回放不一致");
});

it("15 张 Weald 任务的完整旧分布逐张严格恢复，保留已展开的随机槽", () => {
  const weald = basicQuests.filter((quest) => quest.expeditionRegion === "weald");
  expect(weald).toHaveLength(15);
  for (const quest of weald) {
    const seed = 0;
    const start = {
      seed,
      questId: quest.id,
      mode: "radiant" as const,
      party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      contentPacks: [...packs],
      bossEdgeRooms: true,
      stygianRoomRules: "full" as const,
      ...(quest.level > 1 ? { wealdHigherQuestOffers: "tasks-v1" as const } : {}),
    };
    const initial = createCoreDungeonQuest(
      seed,
      start.questId,
      start.mode,
      naturalParty,
      sources,
      true,
      "full",
      packs,
      undefined,
      undefined,
      start.wealdHigherQuestOffers,
    );
    const saved = createQuestSave(start, [], initial, sources);
    const old = withLegacyWealdMetadata(initial);
    const restored = loadQuestSave(
      JSON.parse(JSON.stringify({ ...saved, snapshot: old })),
      sources,
    );
    const distribution = restored.game.dungeon!.questDistribution!;
    expect(restored.game).toEqual(initial);
    expect(distribution.source).toBe(WEALD_QUEST_FRONT + " p" + Number(quest.id.slice(-3)));
    if (quest.id !== "quest:weald:p008") continue;
    expect(distribution.counts.reduce((total, row) => total + row.count, 0)).toBe(8);
    expect(distribution.randomizeNonObjective).toBeUndefined();
    const command = { type: "rollDungeonProvisions" } as const;
    const next = applyCommand(restored.game, command);
    expect(next.events.some((event) => event.type === "commandRefused")).toBe(false);
    const resaved = createQuestSave(restored.start, [command], next.state, sources);
    expect(loadQuestSave(resaved, sources).game).toEqual(next.state);
    expect(resaved.snapshot).toEqual(next.state);
  }
}, 60000);

it("拒绝部分旧房卡、改写审阅字段和伪造任务分布", () => {
  const run = journey("quest:weald:p005");
  const saved = run.save();
  const snapshot = withLegacyWealdMetadata(run.game);
  const { dungeon } = snapshot;
  const { questDistribution, roomCards } = dungeon;
  const first = roomCards.cards[0]!;
  const originalFirst = run.game.dungeon!.roomCards!.cards[0]!;
  for (const changed of [
    {
      ...dungeon,
      questDistribution: { ...questDistribution, source: questDistribution.source + "!" },
    },
    {
      ...dungeon,
      questDistribution: {
        ...questDistribution,
        source: run.game.dungeon!.questDistribution!.source + "; forged",
      },
    },
    {
      ...dungeon,
      questDistribution: {
        ...questDistribution,
        counts: questDistribution.counts.map((row, index) =>
          index === 0 ? { ...row, count: row.count + 1 } : row,
        ),
      },
    },
    {
      ...dungeon,
      roomCards: { ...roomCards, cards: [originalFirst, ...roomCards.cards.slice(1)] },
    },
    {
      ...dungeon,
      roomCards: {
        ...roomCards,
        cards: [{ ...first, pendingReview: ["伪造审阅"] }, ...roomCards.cards.slice(1)],
      },
    },
    {
      ...dungeon,
      roomCards: {
        ...roomCards,
        cards: [{ ...first, verifiedEffect: null }, ...roomCards.cards.slice(1)],
      },
    },
    {
      ...dungeon,
      roomCards: {
        ...roomCards,
        cards: [{ ...first, printedLines: ["伪造印刷"] }, ...roomCards.cards.slice(1)],
      },
    },
  ]) {
    const forged = { ...saved, snapshot: { ...snapshot, dungeon: changed } };
    expect(() => loadQuestSave(forged, sources)).toThrow(/快照与回放不一致/);
  }
});
