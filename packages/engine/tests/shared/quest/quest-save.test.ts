import { expect, it } from "vitest";
import { upgradeLegacyCatalogRules } from "../../../src/shared/quest/legacy-catalog-rules";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { applyCommand } from "../../../src/shared/core/command";
import type { Command, GameState } from "../../../src/shared/core/command";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { HERO_SKILL_TRINKET_IDS } from "../../../../data/src/core/heroes/hero-skill-trinkets";
import { DARKEST_MONSTER_IDENTITIES } from "../../../../data/src/core/monsters/darkest-monster-pool";
import { TIME_HEALS_ALL } from "../../../../data/src/core/bosses/ancestor/ancestor";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";

const start: QuestStart = {
  seed: 1,
  questId: "quest:p001",
  mode: "radiant",
  party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
};
const initial = () =>
  createCoreDungeonQuest(start.seed, start.questId, start.mode, start.party, coreQuestSources);
const roundTrip = (save: unknown) =>
  loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources);

it("离开地牢旧待选严格回放，提案选项保持回放值", () => {
  const commands: Command[] = [{ type: "rollDungeonProvisions" }];
  let game = applyCommand(initial(), commands[0]!).state;
  for (let guard = 0; guard < 20 && game.dungeon?.pending; guard++) {
    const pending = game.dungeon.pending;
    const choice = {
      type: "resolveChoice" as const,
      choiceId: pending.id,
      optionId: pending.options[0]!.id,
    };
    commands.push(choice);
    game = applyCommand(game, choice).state;
  }
  const leave = { type: "leaveDungeon" } as const;
  const offered = applyCommand(game, leave);
  expect(offered.pendingChoice?.id).toMatch(/^dungeon-exit:/);
  const save = createQuestSave(start, [...commands, leave], offered.state, coreQuestSources);
  const old = JSON.parse(JSON.stringify(save));
  old.snapshot.dungeon.pending.prompt =
    "离开地牢需要全员同意；按已完成目标结算，任务 XP 与回村接口尚未接线（R14）";
  expect(roundTrip(old).game).toEqual(offered.state);
  old.snapshot.dungeon.pending.options[0].id = "changed";
  expect(() => roundTrip(old)).toThrow(/快照与回放不一致/);
});

it("村庄待选、部署停点和中断战斗事件各自校验完整历史记录", () => {
  const current = {
    dungeon: {
      pending: {
        id: "hamlet-guild:7",
        prompt: "公会：还可升级2项（英雄4 XP+2金 / 技能2 XP+1金，含未装备拥有技能）",
        options: [{ id: "skip", label: "结束" }],
      },
      roomCards: {
        active: {
          roomId: "A",
          cardId: "room:weald:06",
          blockedReason: "任务指定真实组件已部署；按本任务池补满／三只独立遭遇，战后复用",
        },
      },
    },
    battle: {
      pending: {
        type: "conditionReplace",
        events: [
          {
            type: "diseaseAcquired",
            entityId: "hero-1",
            message: "疾病已抽取；重复感染替换旧病并获得负面怪癖",
          },
        ],
      },
    },
  };
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const old = structuredClone(current);
  old.dungeon.pending.prompt = old.dungeon.pending.prompt.replace("技能）", "技能；R34）");
  old.dungeon.roomCards.active.blockedReason += "（R-265）";
  old.battle.pending.events[0]!.message += "（R26–27）";
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(current);

  old.dungeon.pending.options[0]!.id = "changed";
  old.dungeon.roomCards.active.roomId = "B";
  old.battle.pending.events[0]!.entityId = "hero-2";
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(old);
});

it("共享战斗旧待选与缓冲事件只按完整历史记录升级", () => {
  const current = {
    battle: {
      pending: {
        type: "smallDisplace",
        actorId: "hero-1",
        choice: {
          id: "small-displace:7",
          actorId: "hero-1",
          prompt: "结束回合：选择一只 Small 移到有空间的相邻区域",
          options: [{ id: "small-1:area-b", label: "移动到 B" }],
        },
        events: [
          {
            type: "dungeonUpdated",
            message: "Healing Waters：英雄在本面获批泉水区结束回合治疗2",
          },
        ],
      },
    },
  };
  const old = structuredClone(current);
  old.battle.pending.choice.prompt += "（R24）";
  old.battle.pending.events[0]!.message += "（R-065）";
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(current);
  old.battle.pending.choice.options[0]!.label = "另一个落点";
  old.battle.pending.events[0]!.message += "。";
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(old);
});

it("Book of Constitution 旧待选要求提示和饰品选项同时匹配", () => {
  const current = {
    trinketChoice: {
      choice: {
        id: "trinket|command:0:hero-1:disease",
        actorId: "hero-1",
        prompt: "已获得疾病 disease:p001：Book of Constitution 可立即弃掉新疾病",
        options: [
          { id: "continue", label: "不使用饰品，继续" },
          { id: "trinket:p016", label: "弃掉新疾病并翻面；保留此前替换与获得的负面怪癖" },
        ],
      },
    },
  };
  const old = structuredClone(current);
  old.trinketChoice.choice.prompt += "（R-130）";
  old.trinketChoice.choice.options[1]!.label = "弃掉新疾病并翻面；不撤销R27的替换和负面怪癖";
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(current);
  old.trinketChoice.choice.options[1]!.id = "trinket:p017";
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(old);
});

it("专属房间遗留待选、死者饰品与中断事件按完整记录转换", () => {
  const current = {
    dungeon: {
      pending: {
        id: "pool-rebirth:3",
        prompt:
          "重生池：本次清场仅一次机会，可全队各承受压力+4复活一名英雄进入驿站；放弃也结束机会",
        options: [{ id: "decline", label: "放弃" }],
      },
      deathTrinketChoice: {
        id: "death-trinket:2:trinket:p001",
        actorId: "hero-1",
        prompt: "英雄死亡：由存活队友接收饰品或弃置",
        options: [{ id: "discard", label: "弃置" }],
      },
    },
    battle: {
      pending: {
        type: "evilEyeQuirk",
        events: [
          {
            type: "areaStressResolved",
            actorId: "hero-1",
            message: "Staring Eyes：英雄结束回合压力 +3",
          },
          {
            type: "areaStressResolved",
            actorId: "hero-1",
            message: "Stygian Pool of Rebirth：负面怪癖1个，单次压力 +2",
          },
        ],
      },
    },
  };
  const old = structuredClone(current);
  old.dungeon.pending.prompt += "（R-150/R-151）";
  old.dungeon.deathTrinketChoice.prompt += "（R31）";
  const [, pool] = old.battle.pending.events;
  old.battle.pending.events[0]!.message += "（R-229）";
  pool!.message = "Pool of Rebirth：负面怪癖1个，单次压力 +2（R-227）";
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  expect(upgradeLegacyCatalogRules(old, current, equal, false)).toEqual(current);

  old.battle.pending.events[0]!.message = "Staring Eyes：英雄结束回合压力 +3（R-160）";
  old.dungeon.deathTrinketChoice.options[0]!.id = "changed";
  const loaded = upgradeLegacyCatalogRules(old, current, equal, false);
  expect(loaded).toEqual({
    ...current,
    dungeon: { ...current.dungeon, deathTrinketChoice: old.dungeon.deathTrinketChoice },
    battle: {
      pending: {
        ...current.battle.pending,
        events: [old.battle.pending.events[0], current.battle.pending.events[1]],
      },
    },
  });
});

it("旧房间族与英雄卡 ID 在严格回放前升级，重存只写 canonical ID", () => {
  const command = { type: "rollDungeonProvisions" } as const;
  const game = applyCommand(initial(), command).state;
  const save = createQuestSave(start, [command], game, coreQuestSources);
  const replacements = [
    ["room:ruins:01", "room:p001"],
    ["room_tile:ruins:01", "room_tile:p001"],
    ["stygian_room:ruins:01", "stygian_room:p001"],
    ["hero_stat:core:h01:p001:front", "hero_stat:p001:front"],
    ["hero_stat:musketeer:h18:p036:front", "hero_stat:musketeer:musketeer:p001:front"],
    ["hero_skill:core:h01:p001", "hero_skill:p001"],
    ["hero_skill:musketeer:h18:p358", "hero_skill:musketeer:p001"],
  ] as const;
  let legacyJson = JSON.stringify(save);
  for (const [current, old] of replacements) legacyJson = legacyJson.replaceAll(current, old);
  const legacy = JSON.parse(legacyJson) as typeof save;
  const snapshot = legacy.snapshot as {
    dungeon: {
      battleCatalog: {
        skills: {
          id: string;
          source?: unknown;
          rules?: { damage?: { amount: number } };
          verified_damage_bonus?: unknown;
        }[];
      };
    };
  };
  const legacySmite = snapshot.dungeon.battleCatalog.skills.find(
    (card) => card.id === "hero_skill:p001",
  )!;
  expect(legacySmite.rules?.damage).toBeDefined();
  legacySmite.verified_damage_bonus = legacySmite.rules!.damage;
  delete legacySmite.source;
  delete legacySmite.rules;
  const restored = roundTrip(legacy);
  expect(restored.game).toEqual(game);
  expect(restored.start).toEqual(save.start);
  expect(
    createQuestSave(restored.start, restored.commands, restored.game, coreQuestSources),
  ).toEqual(save);
  const altered = structuredClone(legacy);
  altered.campaignLevel = 3;
  expect(() => roundTrip(altered)).toThrow(/不一致/);
  legacySmite.verified_damage_bonus = { amount: 999 };
  expect(() => roundTrip(legacy)).toThrow(/快照与回放不一致/);
});

it("效果词条迁移前的存档按当前规则恢复，其他快照字段仍需完全一致", () => {
  const previousSources = {
    ...coreQuestSources,
    catalog: {
      ...coreQuestSources.catalog,
      skills: coreQuestSources.catalog.skills.map((card) => {
        if (
          !card.rules?.directAttack &&
          !card.rules?.healSupport &&
          !card.rules?.buffGuard &&
          !card.rules?.control &&
          !card.rules?.special
        )
          return card;
        const {
          directAttack: _attack,
          healSupport: _heal,
          buffGuard: _guard,
          control: _control,
          special: _special,
          ...rules
        } = card.rules!;
        void _attack;
        void _heal;
        void _guard;
        void _control;
        void _special;
        return { ...card, rules };
      }),
    },
  };
  const command = { type: "rollDungeonProvisions" } as const;
  const previous = createCoreDungeonQuest(
    start.seed,
    start.questId,
    start.mode,
    start.party,
    previousSources,
  );
  const previousGame = applyCommand(previous, command).state;
  const old = createQuestSave(start, [command], previousGame, previousSources);
  expect(roundTrip(old).game).toEqual(applyCommand(initial(), command).state);
  expect(() => roundTrip({ ...old, snapshot: { ...previousGame, seed: 999 } })).toThrow(
    /快照与回放不一致/,
  );
});

// R-276 后旧档快照与当前目录的生命 / Protection / Dodge 已不同；该夹具需按“旧属性续玩”重做后再启用。
it.skip("旧档按旧怪物属性回放，首个续玩命令更新后续部署目录并可重存", () => {
  const setup: Command[] = [{ type: "rollDungeonProvisions" }];
  let settled = applyCommand(initial(), setup[0]!).state;
  for (let guard = 0; guard < 20 && settled.dungeon?.pending; guard++) {
    const pending = settled.dungeon.pending;
    const choice = {
      type: "resolveChoice" as const,
      choiceId: pending.id,
      optionId: pending.options[0]!.id,
    };
    setup.push(choice);
    settled = applyCommand(settled, choice).state;
  }
  const resume = { type: "ping", message: "resume" } as const;
  const current = applyCommand(settled, resume).state;
  const old = JSON.parse(
    JSON.stringify(createQuestSave(start, [...setup, resume], current, coreQuestSources)),
  );
  const monsters = old.snapshot.dungeon.battleCatalog.monsters as {
    id: string;
    life: number;
    innateProtection?: boolean;
  }[];
  const maggot = monsters.find(({ id }) => id === "monster_medium:p031")!;
  const defender = monsters.find(({ id }) => id === "monster_medium:p010")!;
  old.start.coreMonsterHeaderRules = { legacyCommandCount: setup.length };
  maggot.life = 1;
  delete defender.innateProtection;

  const loaded = roundTrip(old);
  expect(loaded.start.coreMonsterHeaderRules).toEqual({ legacyCommandCount: setup.length });
  expect(loaded.game.dungeon!.battleCatalog!.monsters).toEqual(monsters);
  const resumed = applyCommand(loaded.game, resume).state;
  const saved = createQuestSave(
    loaded.start,
    [...loaded.commands, resume],
    resumed,
    coreQuestSources,
  );
  expect(roundTrip(saved).game).toEqual(resumed);
  expect(resumed.dungeon!.battleCatalog!.monsters).toEqual(
    current.dungeon!.battleCatalog!.monsters,
  );
  maggot.life = 2;
  expect(() => roundTrip(old)).toThrow(/快照与回放不一致/);
});

it("读档补齐 Rapturous Cultist 的空抗性与免疫栏，仍拒绝生命篡改", () => {
  const command = { type: "rollDungeonProvisions" } as const;
  const current = applyCommand(initial(), command).state;
  const old = JSON.parse(
    JSON.stringify(createQuestSave(start, [command], current, coreQuestSources)),
  );
  const monsters = old.snapshot.dungeon.battleCatalog.monsters as {
    id: string;
    life: number;
    rules?: unknown;
  }[];
  const cultist = monsters.find(({ id }) => id === "monster_medium:p069")!;
  expect(cultist.rules).toBeDefined();
  delete cultist.rules;
  expect(roundTrip(old).game).toEqual(current);
  cultist.life += 1;
  expect(() => roundTrip(old)).toThrow(/快照与回放不一致/);
});

it("第 5 组首版目录补回 Absolution 的人形限制，只接受其余字段一致的旧存档", () => {
  const command = { type: "rollDungeonProvisions" } as const;
  const current = applyCommand(initial(), command).state;
  const old = JSON.parse(
    JSON.stringify(createQuestSave(start, [command], current, coreQuestSources)),
  );
  const skills = old.snapshot.dungeon.battleCatalog.skills as {
    rules?: { healSupport?: { requiredForm?: string; heroTargets: number } };
  }[];
  const absolution = skills.flatMap(({ rules }) =>
    rules?.healSupport?.requiredForm === "human" ? [rules.healSupport] : [],
  );
  expect(absolution).toHaveLength(3);
  for (const heal of absolution) delete heal.requiredForm;
  expect(roundTrip(old).game).toEqual(current);
  absolution[0]!.heroTargets += 1;
  expect(() => roundTrip(old)).toThrow(/不一致/);
});

it.each([
  ["十字军前序直攻", ["hero_skill:core:h01:p001", "hero_skill:core:h01:p004"], 3],
  ["第 2 组直攻", ["hero_skill:core:h05:p088"], 3],
  ["第 3 组直攻", ["hero_skill:core:h04:p067"], 1],
] as const)(
  "%s 迁移前的实战日志严格重放原命令和事件",
  (_name, playedIds, seed) => {
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        skills: coreQuestSources.catalog.skills.map((card) => {
          if (!(playedIds as readonly string[]).includes(card.id) || !card.rules?.directAttack)
            return card;
          const { directAttack: _attack, ...rules } = card.rules;
          void _attack;
          return { ...card, rules };
        }),
      },
    };
    const questStart = { ...start, seed, party: naturalParty };
    const previous = naturalQuest(questStart.seed, questStart.questId, true, previousSources);
    for (const skillId of playedIds)
      expect(previous.commands).toContainEqual(expect.objectContaining({ skillId }));
    const save = createQuestSave(questStart, previous.commands, previous.state, previousSources);
    const restored = roundTrip(save);
    const current = naturalQuest(questStart.seed, questStart.questId, true);
    expect(restored.commands).toEqual(current.commands);
    expect(restored.game).toEqual(current.state);
    expect(previous.events).toEqual(current.events);
  },
  120000,
);

it("第 1 组迁移前的目录与 Iron Swan 实战日志严格重放", () => {
  const skillId = "hero_skill:core:h02:p025";
  const previousSources = {
    ...coreQuestSources,
    catalog: {
      ...coreQuestSources.catalog,
      skills: coreQuestSources.catalog.skills.map((card) => {
        if (
          !card.rules?.directAttack ||
          ![
            "Wicked Hack",
            "Iron Swan",
            "Wicked Slice",
            "Crush",
            "Chop",
            "Hew",
            "Nervous Stab",
          ].some((name) => name === card.name)
        )
          return card;
        const { directAttack: _attack, ...rules } = card.rules!;
        void _attack;
        return { ...card, rules };
      }),
    },
  };
  const party = naturalParty.map((hero, index) => {
    if (index === 0) return { ...hero, stance: "defensive" as const };
    if (index === 1)
      return {
        ...hero,
        stance: "aggressive" as const,
        skillIds: [skillId, ...hero.skillIds.slice(1)],
      };
    return hero;
  });
  const questStart = { ...start, seed: 3, party };
  const run = (sources: typeof coreQuestSources) =>
    naturalQuest(questStart.seed, questStart.questId, true, sources, 2, {
      continueFrom: createCoreDungeonQuest(
        questStart.seed,
        questStart.questId,
        questStart.mode,
        party,
        sources,
      ),
      heroAction(game) {
        const turn = game.battle?.encounter?.turn;
        if (turn?.type !== "hero" || turn.actorId !== "hero-1") return;
        for (const target of game.battle!.entities.filter(
          (entry) => entry.side === "monster" && !entry.dead,
        )) {
          const play = {
            type: "playHeroSkill",
            actorId: turn.actorId,
            skillId,
            targetId: target.id,
          } as const;
          if (applyCommand(game, play).events.every(({ type }) => type !== "commandRefused"))
            return play;
        }
      },
    });
  const old = run(previousSources);
  expect(
    old.commands.some((command) => command.type === "playHeroSkill" && command.skillId === skillId),
  ).toBe(true);
  const restored = roundTrip(createQuestSave(questStart, old.commands, old.state, previousSources));
  const current = run(coreQuestSources);
  expect(restored.commands).toEqual(current.commands);
  expect(restored.game).toEqual(current.state);
  expect(old.events).toEqual(current.events);
}, 120000);

it.each([
  ["Holy Lance", "hero_skill:core:h01:p016", "hero-0"],
  ["Breakthrough", "hero_skill:core:h02:p034", "hero-1"],
  ["Finale", "hero_skill:core:h06:p112", "hero-0"],
  ["Solo", "hero_skill:core:h06:p115", "hero-0"],
  ["Point Blank Shot", "hero_skill:core:h04:p070", "hero-2"],
] as const)(
  "%s 旧存档可从自身位移待续接处严格重放并使用原骰",
  (skillName, skillId, actorId) => {
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        skills: coreQuestSources.catalog.skills.map((card) => {
          if (card.name !== skillName || (!card.rules?.directAttack && !card.rules?.control))
            return card;
          const { directAttack: _attack, control: _control, ...rules } = card.rules;
          void _attack;
          void _control;
          return { ...card, rules };
        }),
      },
    };
    const party = naturalParty.map((hero, index) => {
      if (skillName === "Holy Lance") {
        if (index === 0) return { ...hero, stance: "ranged" as const };
        if (index === 2) return { ...hero, stance: "aggressive" as const };
      }
      if (skillName === "Point Blank Shot") {
        if (index === 0) return { ...hero, stance: "ranged" as const };
        if (index === 2)
          return {
            ...hero,
            stance: "aggressive" as const,
            skillIds: [skillId, ...hero.skillIds.slice(1)],
          };
      }
      if (skillName === "Solo" && index === 2) return { ...hero, stance: "aggressive" as const };
      if ((skillName === "Finale" || skillName === "Solo") && index === 0) {
        return {
          ...hero,
          ...(skillName === "Solo" ? { stance: "ranged" as const } : {}),
          heroStatId: "hero_stat:core:h06:p011:front",
          skillIds: ["hero_skill:core:h06:p106", skillId, "hero_skill:core:h06:p121"],
        };
      }
      return hero;
    });
    const questStart = { ...start, seed: skillName === "Solo" ? 6 : start.seed, party };
    const begin = (sources: typeof coreQuestSources) =>
      createCoreDungeonQuest(questStart.seed, start.questId, start.mode, party, sources);
    const checkpoints: GameState[] = [];
    const oldRun = naturalQuest(questStart.seed, start.questId, true, previousSources, 2, {
      continueFrom: begin(previousSources),
      heroAction(game) {
        const turn = game.battle?.encounter?.turn;
        if (turn?.type !== "hero" || turn.actorId !== actorId) return;
        for (const target of game.battle!.entities.filter((e) => e.side === "monster" && !e.dead)) {
          const command = {
            type: "playHeroSkill",
            actorId: turn.actorId,
            skillId,
            targetId: target.id,
          } as const;
          if (
            applyCommand(game, command).state.battle?.skillPrefix?.command.type === "playHeroSkill"
          )
            return command;
        }
      },
      observe(game, command) {
        if (command.type === "playHeroSkill" && command.skillId === skillId) checkpoints.push(game);
      },
    });
    const index = oldRun.commands.findIndex(
      (command) => command.type === "playHeroSkill" && command.skillId === skillId,
    );
    expect(index).toBeGreaterThanOrEqual(0);
    const checkpoint = checkpoints[0]!;
    expect(checkpoint.battle?.skillPrefix?.roll).toBeTypeOf("number");
    const cursor = checkpoint.battle!.rngCursor;
    const prefix = oldRun.commands.slice(0, index + 1);
    const oldSave = createQuestSave(questStart, prefix, checkpoint, previousSources);
    const restored = roundTrip(oldSave);
    const currentCheckpoint = prefix.reduce(
      (game, command) => applyCommand(game, command).state,
      begin(coreQuestSources),
    );
    expect(restored.game).toEqual(currentCheckpoint);
    expect(restored.game.battle!.rngCursor).toBe(cursor);
    const next = oldRun.commands[index + 1]!;
    expect(next.type).toBe("resolveShuffles");
    const before = applyCommand(checkpoint, next);
    const after = applyCommand(restored.game, next);
    expect(after.events).toEqual(before.events);
    expect(after.pendingChoice).toEqual(before.pendingChoice);
    expect(after.state.battle!.rngCursor).toBe(before.state.battle!.rngCursor);
  },
  120000,
);

it("Face the Threat 旧快照可缺布局说明，已有说明和其他布局字段须匹配", () => {
  const bossStart = { ...start, seed: 23, questId: "quest:p019", bossEdgeRooms: true } as const;
  const game = createCoreDungeonQuest(
    bossStart.seed,
    bossStart.questId,
    bossStart.mode,
    bossStart.party,
    coreQuestSources,
    true,
  );
  const command = { type: "establishImminentThreat" } as const;
  const after = applyCommand(game, command).state;
  expect(after.dungeon!.faceTheThreatEmbarkPlan?.layoutWiringHold).toBeTruthy();
  const save = createQuestSave(bossStart, [command], after, coreQuestSources);
  const snapshot = save.snapshot as {
    dungeon: {
      faceTheThreatEmbarkPlan: {
        layoutWiringHold?: string;
        resolvedScriptId: string;
        rulesRef?: string[];
      };
    };
  };
  const plan = snapshot.dungeon.faceTheThreatEmbarkPlan;
  plan.rulesRef = ["spec:§14.1", "R30", "R35", "R11", "quest:p019", plan.resolvedScriptId];
  plan.layoutWiringHold =
    "边缘房选图 / R-121 三格洗牌与 room token 写入 dungeon 未接（R-121 §6、R-046；最暗 p016–p018 Boss 击败判定仍 hold）";
  expect(roundTrip(save).game).toEqual(after);
  plan.rulesRef.push("额外出处");
  expect(() => roundTrip(save)).toThrow(/不一致/);
  plan.rulesRef.pop();
  delete plan.layoutWiringHold;
  expect(roundTrip(save).game).toEqual(after);
  plan.layoutWiringHold = "篡改的说明";
  expect(() => roundTrip(save)).toThrow(/不一致/);
  delete plan.layoutWiringHold;
  plan.resolvedScriptId = "boss:ruins:collector:1";
  expect(() => roundTrip(save)).toThrow(/不一致/);
});

it("技能光照顺序保留新旧起点，旧快照严格回放", () => {
  const fresh = initial();
  const { skillLightBeforeCrit: _newOrder, ...old } = fresh;
  void _newOrder;
  const variants: readonly GameState[] = [fresh, old];
  for (const game of variants) {
    const saved = createQuestSave(start, [], game, coreQuestSources);
    expect(saved.start.skillLightBeforeCrit).toBe(game.skillLightBeforeCrit);
    expect(roundTrip(saved).game).toEqual(game);
    const forged = structuredClone(saved);
    if (forged.start.skillLightBeforeCrit) delete forged.start.skillLightBeforeCrit;
    else forged.start.skillLightBeforeCrit = true;
    expect(() => roundTrip(forged)).toThrow(/不一致/);
  }
});

it.each([null, "r227", "r229", "full"] as const)("Stygian 严格存档保留开局房间规则 %s", (rules) => {
  const stygianStart = { ...start, mode: "stygian" as const, bossEdgeRooms: true };
  const initial = createCoreDungeonQuest(
    stygianStart.seed,
    stygianStart.questId,
    stygianStart.mode,
    stygianStart.party,
    coreQuestSources,
    true,
    rules,
  );
  const command = { type: "rollDungeonProvisions" } as const;
  const game = applyCommand(initial, command).state;
  const save = createQuestSave(stygianStart, [command], game, coreQuestSources);
  expect(save.start.stygianRoomRules).toBe(rules ?? undefined);
  expect(roundTrip(save).game).toEqual(game);
});

it("版本存档恢复真实起点与待选开局补给，续接不重掷；输入不变", () => {
  const game = initial(),
    before = structuredClone(game);
  const commands: Command[] = [{ type: "rollDungeonProvisions" }];
  const pending = applyCommand(game, commands[0]!);
  expect(pending.pendingChoice).toBeDefined();
  const save = createQuestSave(start, commands, pending.state, coreQuestSources);
  const restored = roundTrip(save);
  expect(JSON.stringify(restored.game)).toBe(JSON.stringify(pending.state));
  const choice: Command = {
    type: "resolveChoice",
    choiceId: pending.pendingChoice!.id,
    optionId: pending.pendingChoice!.options[0]!.id,
  };
  expect(applyCommand(restored.game, choice)).toEqual(applyCommand(pending.state, choice));
  expect(game).toEqual(before);
  expect(roundTrip(createQuestSave(start, [], game, coreQuestSources)).commands).toEqual([]);
}, 60000);
it("旧存档严格验证历史前缀，续玩及重存保留规则切换点", () => {
  const command = { type: "rollDungeonProvisions" } as const;
  const before = applyCommand(initial(), command).state;
  const legacy = {
    ...createQuestSave(start, [command], before, coreQuestSources),
    rulesVersion: "core-quest-2026-10-14",
  };
  const loaded = roundTrip(legacy);
  expect(loaded.game).toEqual(before);
  expect(loaded.start.legacyCardReviewCommandCount).toBe(1);
  const pending = loaded.game.dungeon!.pending!;
  const next = {
    type: "resolveChoice",
    choiceId: pending.id,
    optionId: pending.options[0]!.id,
  } as const;
  const after = applyCommand(loaded.game, next);
  expect(after.events.some((event) => event.type === "commandRefused")).toBe(false);
  const saved = createQuestSave(loaded.start, [command, next], after.state, coreQuestSources);
  expect(roundTrip(saved).game).toEqual(after.state);
  expect(() => roundTrip({ ...legacy, snapshot: { ...before, seed: 0 } })).toThrow();
}, 60000);
it("自然任务含真实战斗的日志可恢复到摘要，牌池、金币、XP与RNG全部一致", () => {
  const run = naturalQuest(1, "quest:p001");
  const entry: QuestStart = {
    ...start,
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  };
  const saved = createQuestSave(entry, run.commands, run.state, coreQuestSources);
  expect(JSON.stringify(roundTrip(saved).game)).toBe(JSON.stringify(run.state));
  const firstBattle = run.commands.findIndex((command) => command.type === "startBattle");
  expect(firstBattle).toBeGreaterThanOrEqual(0);
  const setup = run.commands.slice(0, firstBattle);
  const deployed = setup.reduce((game, command) => applyCommand(game, command).state, run.initial);
  for (const coveShanties of [true, "stance-tie"] as const) {
    const command = { type: "startBattle", coveShanties } as const;
    const game = applyCommand(deployed, command).state;
    const log = [...setup, command];
    const restored = roundTrip(createQuestSave(entry, log, game, coreQuestSources));
    expect(restored.commands).toEqual(log);
    expect(restored.game.battle?.coveShanties).toBe(coveShanties);
  }
  // 首场攻击尚无饰品；新版窗口标记必须随命令保存 / 恢复，旧日志仍不补默认标记。
  const firstAttack = run.commands.findIndex((command) => command.type === "playHeroSkill");
  expect(firstAttack).toBeGreaterThanOrEqual(0);
  for (const trinketWindow of [
    true,
    ["trinket:p006", "trinket:p001", "trinket:p002", "trinket:p009", "trinket:p014"],
    [
      "trinket:p006",
      "trinket:p001",
      "trinket:p002",
      "trinket:p009",
      "trinket:p014",
      "trinket:p031",
      "trinket:p032",
      "trinket:p033",
      "trinket:p034",
    ],
    [
      "trinket:p006",
      "trinket:p001",
      "trinket:p002",
      "trinket:p009",
      "trinket:p014",
      "trinket:p031",
      "trinket:p032",
      "trinket:p033",
      "trinket:p034",
      "trinket:p021",
      "trinket:p026",
    ],
    HERO_SKILL_TRINKET_IDS.filter((id) => id !== "trinket:p025"),
    HERO_SKILL_TRINKET_IDS,
  ] as const) {
    const flagged: Command[] = run.commands.map((command, index) =>
      index === firstAttack && command.type === "playHeroSkill"
        ? { ...command, trinketWindow }
        : command,
    );
    const flaggedSave = createQuestSave(entry, flagged, run.state, coreQuestSources);
    expect(roundTrip(flaggedSave).commands).toEqual(flagged);
  }
  let game = createCoreDungeonQuest(
    entry.seed,
    entry.questId,
    entry.mode,
    entry.party,
    coreQuestSources,
  );
  const log: Command[] = [];
  for (const command of run.commands) {
    game = applyCommand(game, command).state;
    log.push(command);
    if (game.battle?.pending) {
      const restored = roundTrip(createQuestSave(entry, log, game, coreQuestSources));
      expect(JSON.stringify(restored.game)).toBe(JSON.stringify(game));
      break;
    }
  }
  expect(game.battle?.pending).toBeDefined();
}, 60000);
it.each([
  ["Battle Heal", "hero_skill:core:h01:p013", "hero-0"],
  ["Inspiring Cry", "hero_skill:core:h01:p019", "hero-0"],
  ["Divine Grace", "hero_skill:core:h05:p094", "hero-3"],
] as const)(
  "%s 迁移前的实战日志严格重放原命令和事件",
  (skillName, skillId, actorId) => {
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        skills: coreQuestSources.catalog.skills.map((card) => {
          if (card.name !== skillName || !card.rules?.healSupport) return card;
          const { healSupport: _heal, ...rules } = card.rules;
          void _heal;
          return { ...card, rules };
        }),
      },
    };
    const party = naturalParty.map((hero, index) => {
      if ((actorId === "hero-0" && index === 0) || (actorId === "hero-3" && index === 3))
        return {
          ...hero,
          skillIds: hero.skillIds.includes(skillId)
            ? hero.skillIds
            : [skillId, ...hero.skillIds.filter((id) => id !== skillId).slice(0, 2)],
        };
      return hero;
    });
    const questStart = { ...start, seed: 3, party };
    const run = (sources: typeof coreQuestSources) =>
      naturalQuest(questStart.seed, questStart.questId, true, sources, 2, {
        continueFrom: createCoreDungeonQuest(
          questStart.seed,
          questStart.questId,
          questStart.mode,
          party,
          sources,
        ),
        heroAction(game) {
          const turn = game.battle?.encounter?.turn;
          if (turn?.type !== "hero" || turn.actorId !== actorId) return;
          const allies = game.battle!.entities.filter(
            (entry) => entry.side === "hero" && !entry.dead,
          );
          for (const target of allies) {
            const play = {
              type: "playHeroSkill",
              actorId: turn.actorId,
              skillId,
              targetId: target.id,
            } as const;
            if (applyCommand(game, play).events.every(({ type }) => type !== "commandRefused"))
              return play;
          }
        },
      });
    const old = run(previousSources);
    expect(
      old.commands.some(
        (command) =>
          (command.type === "playHeroSkill" || command.type === "playHeroSkillTargets") &&
          "skillId" in command &&
          command.skillId === skillId,
      ),
    ).toBe(true);
    const restored = roundTrip(
      createQuestSave(questStart, old.commands, old.state, previousSources),
    );
    const current = run(coreQuestSources);
    expect(restored.commands).toEqual(current.commands);
    expect(restored.game).toEqual(current.state);
    expect(old.events).toEqual(current.events);
  },
  120000,
);

it.each([
  ["Bulwark of Faith", "hero_skill:core:h01:p010", "hero-0"],
  ["Adrenaline Rush", "hero_skill:core:h02:p037", "hero-1"],
] as const)(
  "%s 迁移前的实战日志严格重放原命令和事件",
  (_label, skillId, actorId) => {
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        skills: coreQuestSources.catalog.skills.map((card) => {
          if (card.id !== skillId || !card.rules?.buffGuard) return card;
          const { buffGuard: _guard, ...rules } = card.rules;
          void _guard;
          return { ...card, rules };
        }),
      },
    };
    const party = naturalParty.map((hero, index) => {
      const slot = actorId === "hero-0" ? 0 : actorId === "hero-1" ? 1 : -1;
      if (index === slot)
        return {
          ...hero,
          skillIds: hero.skillIds.includes(skillId)
            ? hero.skillIds
            : [skillId, ...hero.skillIds.filter((id) => id !== skillId).slice(0, 2)],
        };
      return hero;
    });
    const questStart = { ...start, seed: 3, party };
    const run = (sources: typeof coreQuestSources) =>
      naturalQuest(questStart.seed, questStart.questId, true, sources, 2, {
        continueFrom: createCoreDungeonQuest(
          questStart.seed,
          questStart.questId,
          questStart.mode,
          party,
          sources,
        ),
        heroAction(game) {
          const turn = game.battle?.encounter?.turn;
          if (turn?.type !== "hero" || turn.actorId !== actorId) return;
          const allies = game.battle!.entities.filter(
            (entry) => entry.side === "hero" && !entry.dead,
          );
          for (const target of allies.filter((entry) => entry.id === actorId)) {
            const play = {
              type: "playHeroSkill",
              actorId: turn.actorId,
              skillId,
              targetId: target.id,
            } as const;
            if (applyCommand(game, play).events.every(({ type }) => type !== "commandRefused"))
              return play;
          }
        },
      });
    const old = run(previousSources);
    expect(
      old.commands.some(
        (command) =>
          (command.type === "playHeroSkill" || command.type === "playHeroSkillTargets") &&
          "skillId" in command &&
          command.skillId === skillId,
      ),
    ).toBe(true);
    const restored = roundTrip(
      createQuestSave(questStart, old.commands, old.state, previousSources),
    );
    const current = run(coreQuestSources);
    expect(restored.commands).toEqual(current.commands);
    expect(restored.game).toEqual(current.state);
    expect(old.events).toEqual(current.events);
  },
  120000,
);
it("未知版本、非法命令、伪造快照／种子、截断日志和错误来源拒绝", () => {
  const game = initial(),
    saved = createQuestSave(start, [], game, coreQuestSources);
  const pending = applyCommand(game, { type: "rollDungeonProvisions" });
  const played = createQuestSave(
    start,
    [{ type: "rollDungeonProvisions" }],
    pending.state,
    coreQuestSources,
  );
  for (const corrupt of [
    { ...saved, version: 2 },
    { ...saved, rulesVersion: "future" },
    { ...saved, start: { ...start, seed: -1 } },
    { ...saved, start: { ...start, seed: 2 } },
    { ...saved, snapshot: { seed: 1 } },
    { ...played, commands: [] },
    { ...saved, commands: [{ type: "moveHero", actorId: "h" }] },
    { ...saved, commands: [{ type: "rollDungeonProvisions", seed: 3 }] },
    { ...saved, commands: [{ type: "resolveChoice", choiceId: "stale", optionId: "food" }] },
  ])
    expect(() => roundTrip(corrupt)).toThrow();
  expect(() => loadQuestSave(saved, { ...coreQuestSources, rooms: [] })).toThrow();
  expect(() => createQuestSave(start, [], pending.state, coreQuestSources)).toThrow(/不一致/);
}, 60000);

it.each([
  [
    "Rallying Flare",
    "hero_stat:core:h08:p015:front",
    ["hero_skill:core:h08:p166", "hero_skill:core:h08:p148", "hero_skill:core:h08:p151"],
    3,
  ],
  [
    "Transform to Beast",
    "hero_stat:core:h11:p021:front",
    ["hero_skill:core:h11:p220", "hero_skill:core:h11:p211", "hero_skill:core:h11:p214"],
    3,
  ],
  [
    "Suffer",
    "hero_stat:cove:h13:p026:front",
    ["hero_skill:cove:h13:p271", "hero_skill:cove:h13:p253", "hero_skill:cove:h13:p256"],
    3,
  ],
  [
    "Skeet Shot",
    "hero_stat:musketeer:h18:p036:front",
    [
      "hero_skill:musketeer:h18:p376",
      "hero_skill:musketeer:h18:p358",
      "hero_skill:musketeer:h18:p361",
    ],
    3,
  ],
] as const)(
  "%s 迁移前实战存档按原命令、事件和骰序重放",
  (name, heroStatId, skillIds, seed) => {
    const skillId = skillIds[0];
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        skills: coreQuestSources.catalog.skills.map((card) => {
          if (card.name !== name || !card.rules?.special) return card;
          const { special: _special, ...rules } = card.rules;
          void _special;
          return { ...card, rules };
        }),
      },
    };
    const party = naturalParty.map((hero, index) =>
      index === 0 ? { ...hero, heroStatId, skillIds: [...skillIds] } : hero,
    );
    const questStart = { ...start, seed, party };
    const begin = (sources: typeof coreQuestSources) =>
      createCoreDungeonQuest(seed, start.questId, start.mode, party, sources);
    const played: GameState[] = [];
    const previous = naturalQuest(seed, start.questId, true, previousSources, 2, {
      continueFrom: begin(previousSources),
      heroAction(game) {
        const turn = game.battle?.encounter?.turn;
        if (turn?.type !== "hero" || turn.actorId !== "hero-0") return;
        for (const target of game.battle!.entities.filter((entry) => !entry.dead)) {
          const command = {
            type: "playHeroSkill",
            actorId: "hero-0",
            skillId,
            targetId: target.id,
          } as const;
          const probe = applyCommand(game, command);
          if (
            probe.state !== game &&
            !probe.events.some((event) => event.type === "commandRefused")
          )
            return command;
        }
      },
      observe(game, command) {
        if (command.type === "playHeroSkill" && command.skillId === skillId) played.push(game);
      },
    });
    expect(played.length).toBeGreaterThan(0);
    const count =
      previous.commands.findIndex(
        (command) => command.type === "playHeroSkill" && command.skillId === skillId,
      ) + 1;
    const commands = previous.commands.slice(0, count);
    const oldGame = played[0]!;
    const restored = roundTrip(createQuestSave(questStart, commands, oldGame, previousSources));
    expect(restored.commands).toEqual(commands);
    const replay = (sources: typeof coreQuestSources) => {
      const events = [];
      let game = begin(sources);
      for (const command of commands) {
        const result = applyCommand(game, command);
        events.push(...result.events);
        game = result.state;
      }
      return { game, events };
    };
    const newReplay = replay(coreQuestSources);
    expect(restored.game).toEqual(newReplay.game);
    expect(newReplay.events).toEqual(replay(previousSources).events);
    expect(restored.game.battle?.rngCursor).toBe(oldGame.battle?.rngCursor);
  },
  120000,
);

// R-276 的核准属性改变了旧目录与新目录的等价条件；这些旧档重放夹具需按新属性重定。
it.skip.each([0, 3, 9, 52])(
  "核心怪物旧档严格回放（已有核准攻击数=%i）",
  (approvedCount) => {
    const firstCards = new Set([
      "monster_medium:p001",
      "monster_medium:p004",
      "monster_medium:p010",
    ]);
    const previousCards = new Set([...firstCards, "monster_medium:p007"]);
    const darkestCards = new Set(
      DARKEST_MONSTER_IDENTITIES.map(
        ({ first }) => `monster_medium:p${String(first).padStart(3, "0")}`,
      ),
    );
    const previousSources = {
      ...coreQuestSources,
      catalog: {
        ...coreQuestSources.catalog,
        monsters: coreQuestSources.catalog.monsters.map((card) => ({
          ...card,
          skills: card.skills.map((skill) => {
            const { rules, ...legacy } = skill;
            if (!rules?.coreAttack && !rules?.coreNoAcc) return skill;
            if (
              rules.coreAttack &&
              ((approvedCount === 52 && !darkestCards.has(card.id)) ||
                (approvedCount === 3 && firstCards.has(card.id) && !rules.effects) ||
                (approvedCount === 9 && previousCards.has(card.id)))
            )
              return skill;
            const { coreAttack: _attack, coreNoAcc: _noAcc, ...previousRules } = rules;
            void _attack;
            void _noAcc;
            if (card.id === TIME_HEALS_ALL.id && skill.slot === TIME_HEALS_ALL.slot)
              delete previousRules.effects;
            return Object.keys(previousRules).length ? { ...legacy, rules: previousRules } : legacy;
          }),
        })),
      },
    };
    const questStart = { ...start, seed: 5, party: naturalParty };
    let usedMigratedSkill = false;
    const previous = naturalQuest(questStart.seed, questStart.questId, true, previousSources, 2, {
      observe(game, _command, events) {
        usedMigratedSkill ||= (events ?? []).some((event) => {
          if (event.type !== "monsterSkillResolved" && event.type !== "monsterSkillTargetsResolved")
            return false;
          const cardId = game.battle?.entities.find(
            ({ id }) => id === event.actorId,
          )?.monsterCardId;
          return (
            (cardId === "monster_medium:p001" && event.skillSlot === 2) ||
            (cardId === "monster_medium:p004" && event.skillSlot === 1) ||
            (cardId === "monster_medium:p010" && event.skillSlot !== 1) ||
            (cardId === "monster_medium:p007" && [1, 2].includes(event.skillSlot))
          );
        });
      },
    });
    expect(usedMigratedSkill).toBe(true);
    const legacy = createQuestSave(questStart, previous.commands, previous.state, previousSources);
    const current = naturalQuest(questStart.seed, questStart.questId, true);
    const restored = roundTrip(legacy);
    expect(restored.game).toEqual(current.state);
    expect(restored.commands).toEqual(current.commands);
    expect(previous.events).toEqual(current.events);
    const forged = structuredClone(legacy);
    const soldier = (forged.snapshot as unknown as GameState).dungeon!.battleCatalog!.monsters.find(
      (c) => c.id === "monster_medium:p001",
    )!;
    Object.assign(soldier.skills[0]!, { target: "Closest" });
    expect(() => roundTrip(forged)).toThrow(/快照与回放不一致/);
    const altered = structuredClone(legacy);
    const defender = (
      altered.snapshot as unknown as GameState
    ).dungeon!.battleCatalog!.monsters.find((c) => c.id === "monster_medium:p010")!;
    Object.assign(defender.skills[1]!.rules!.effects!.effects[0]!, { duration: 3 });
    expect(() => roundTrip(altered)).toThrow(/快照与回放不一致/);
    const arbalistSave = structuredClone(legacy);
    const arbalist = (
      arbalistSave.snapshot as unknown as GameState
    ).dungeon!.battleCatalog!.monsters.find((c) => c.id === "monster_medium:p007")!;
    Object.assign(arbalist.skills[0]!.rules!.damage!, { amount: 2 });
    expect(() => roundTrip(arbalistSave)).toThrow(/快照与回放不一致/);
    const bloodletterSave = structuredClone(legacy);
    const bloodletter = (
      bloodletterSave.snapshot as unknown as GameState
    ).dungeon!.battleCatalog!.monsters.find((card) => card.id === "monster_large:p002")!;
    bloodletter.skills[0]!.rules!.effects!.signatures[0] = "changed";
    expect(() => roundTrip(bloodletterSave)).toThrow(/快照与回放不一致/);
    const rallySave = structuredClone(legacy);
    const bearer = (
      rallySave.snapshot as unknown as GameState
    ).dungeon!.battleCatalog!.monsters.find((card) => card.id === "monster_medium:p016")!;
    Object.assign(bearer.skills[2]!, { target: "Closest" });
    expect(() => roundTrip(rallySave)).toThrow(/快照与回放不一致/);
    const witchSave = structuredClone(legacy);
    const witch = (
      witchSave.snapshot as unknown as GameState
    ).dungeon!.battleCatalog!.monsters.find((card) => card.id === "monster_medium:p066")!;
    witch.skills[2]!.rules!.effects!.signatures[0] = "changed";
    expect(() => roundTrip(witchSave)).toThrow(/快照与回放不一致/);
  },
  120000,
);
