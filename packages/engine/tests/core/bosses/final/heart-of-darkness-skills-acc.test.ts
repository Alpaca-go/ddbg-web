import { expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { nextBattleRoll } from "../../../../src/shared/battle/battle-roll";
import { distance } from "../../../../src/shared/battle/battle";
import { readPrintedRange } from "../../../../src/core/heroes/hero-skill";
import { readMonsterAttackView } from "../../../../src/shared/core/monster-skill";
import { selectMonsterTarget } from "../../../../src/shared/core/monster-target";
import { readFinalFormSequence } from "../../../../src/core/bosses/final/final-form-sequence";
import { finalPreparationFixture } from "../../../helpers/final-preparation";
import { HEART_OF_DARKNESS_MONSTER_CARD_ID } from "../../../../src/core/bosses/final/heart-of-darkness-impending-doom";
import {
  applyHeartOfDarknessDissolution,
  applyHeartOfDarknessKnowThis,
  applyHeartOfDarknessPuncture,
  DISSOLUTION_SKILL_SLOT,
  KNOW_THIS_SKILL_SLOT,
  PUNCTURE_SKILL_SLOT,
} from "../../../../src/core/bosses/final/heart-of-darkness-skills-acc";

const HERO_SUPPORT = "C";
const HERO_RANGED = "K";
/** R-165 生产几何：`F` 与怪物区 `E` 相邻、容量 3。 */
const HERO_CROWDED = "F";

function prepared(questId: "quest:p016" | "quest:p017" | "quest:p018" = "quest:p016") {
  const base = finalPreparationFixture(questId);
  const begun = applyCommand(base, { type: "beginFinalPreparation" }).state;
  const state: GameState = {
    ...begun,
    dungeon: {
      ...begun.dungeon!,
      finalBattleProvisions: "ready",
      hamlet: { ...begun.dungeon!.hamlet!, phase: "preparationComplete", remainingDays: 0, day: 4 },
    },
  };
  return applyCommand(applyCommand(state, { type: "prepareFinalBattleForms" }).state, {
    type: "deployFinalBattleForm",
  }).state;
}

function killCurrentBoss(game: GameState): GameState {
  const sequence = readFinalFormSequence(game)!;
  return {
    ...game,
    battle: {
      ...game.battle!,
      entities: game.battle!.entities.map((entity) =>
        entity.monsterCardId === sequence.current!.actor.cardId
          ? { ...entity, dead: true }
          : entity,
      ),
      encounter: {
        round: 4,
        deck: [],
        actedIds: [],
        turn: { type: "finished", outcome: "victory" },
      },
    },
  };
}

function advanceFinalForm(game: GameState): GameState {
  const fought = applyCommand(game, { type: "startBattle" }).state;
  const finished = applyCommand(killCurrentBoss(fought), { type: "finishDungeonBattle" }).state;
  return applyCommand(finished, { type: "deployFinalBattleForm" }).state;
}

function heartOfDarknessDeployed(): GameState {
  let game = prepared("quest:p016");
  game = advanceFinalForm(game);
  game = advanceFinalForm(game);
  return game;
}

function heartOfDarknessFighting(): GameState {
  const deployed = heartOfDarknessDeployed();
  expect(readFinalFormSequence(deployed)!.current!.id).toBe("heartOfDarkness");
  return applyCommand(deployed, { type: "startBattle" }).state;
}

function heart(state: GameState) {
  return state.battle!.entities.find(
    (entity) => entity.monsterCardId === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
}

function onHeartTurn(state: GameState): GameState {
  const actor = heart(state);
  return {
    ...state,
    battle: {
      ...state.battle!,
      encounter: {
        round: 1,
        deck: ["hero", "monster"],
        actedIds: [],
        turn: { type: "monster", actorId: actor.id },
      },
    },
  };
}

function withHeroAreas(state: GameState, patch: Readonly<Record<string, string>>): GameState {
  return {
    ...state,
    battle: {
      ...state.battle!,
      entities: state.battle!.entities.map((entity) =>
        entity.side === "hero" && patch[entity.id]
          ? { ...entity, areaId: patch[entity.id]! }
          : entity,
      ),
    },
  };
}

function heroTargetRows(state: GameState) {
  const battle = state.battle!;
  const actor = heart(state);
  return battle.entities
    .filter((entry) => entry.side === "hero" && !entry.dead)
    .map((hero) => ({
      id: hero.id,
      areaId: hero.areaId,
      areaDistance: distance(battle.areas, actor.areaId, hero.areaId),
    }));
}

it("heartOfDarkness 形态 combatReady 已批准为 true", () => {
  expect(readFinalFormSequence(heartOfDarknessDeployed())!.current!.combatReady).toBe(true);
});

it("三招从结构化攻击读取 0–10 区间射程", () => {
  const card = heartOfDarknessDeployed().battle!.monsters!.find(
    ({ id }) => id === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
  for (const skill of card.skills) {
    const rules = { ...skill.rules };
    delete rules.range;
    const attack = readMonsterAttackView(
      {
        ...card,
        skills: [
          {
            ...skill,
            lines: [],
            unlabeled_numbers: [],
            rules,
          },
        ],
      },
      skill.slot,
    );
    expect(attack.status).toBe("ready");
    if (attack.status === "ready")
      expect(readPrintedRange(attack.view)).toEqual({ kind: "interval", min: 0, max: 10 });
  }
});

it("Know This · Crowded 选最拥挤区英雄 · 命中 +3 压力与光照 −1", () => {
  const fighting = heartOfDarknessFighting();
  const heroes = fighting.battle!.entities.filter((entity) => entity.side === "hero");
  const card = fighting.dungeon!.battleCatalog!.monsters.find(
    (entry) => entry.id === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
  expect(
    card.skills.find((skill) => skill.slot === KNOW_THIS_SKILL_SLOT)?.rules?.effects?.effects,
  ).toEqual([
    { type: "stress", scope: "target", amount: 3 },
    { type: "light", scope: "target", amount: -1 },
  ]);

  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 5) cursor += 1;
  const crowdedArea = HERO_SUPPORT;
  const patch = Object.fromEntries(
    heroes.map((hero, index) => [hero.id, index < 2 ? crowdedArea : HERO_RANGED]),
  );
  let game = onHeartTurn(withHeroAreas(fighting, patch));
  const rows = heroTargetRows(game);
  const picked = selectMonsterTarget(
    {
      verification: card.verification,
      skills: card.skills.map((skill) => ({ slot: skill.slot, target: skill.target ?? null })),
    },
    KNOW_THIS_SKILL_SLOT,
    rows.map((row) => {
      const heroEntity = game.battle!.entities.find((entity) => entity.id === row.id)!;
      return {
        id: row.id,
        areaId: row.areaId,
        stance: heroEntity.stance!,
        areaDistance: row.areaDistance!,
        wounds: heroEntity.wounds,
        stress: heroEntity.stress!,
        markStacks: heroEntity.markStacks ?? 0,
        guard: heroEntity.guard,
        dead: heroEntity.dead,
      };
    }),
  );
  expect(picked.status).toBe("selected");
  expect(
    game.battle!.entities.filter(
      (entity) => entity.side === "hero" && entity.areaId === crowdedArea,
    ).length,
  ).toBe(2);
  const crowdedHeroes = game.battle!.entities.filter(
    (entity) => entity.side === "hero" && entity.areaId === crowdedArea,
  );
  const stressBefore = Object.fromEntries(crowdedHeroes.map((hero) => [hero.id, hero.stress ?? 0]));
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      light: 5,
      entities: game.battle!.entities.map((entity) =>
        crowdedHeroes.some((hero) => hero.id === entity.id)
          ? { ...entity, dodge: 0, stress: stressBefore[entity.id]! }
          : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessKnowThis(game, heart(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(result.events.some((event) => event.type === "monsterSkillTargetsResolved")).toBe(true);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillTargetsResolved");
  expect(skillEvent?.type).toBe("monsterSkillTargetsResolved");
  if (skillEvent?.type === "monsterSkillTargetsResolved") {
    expect(skillEvent.resolutions.every((resolution) => resolution.outcome === "hit")).toBe(true);
    for (const resolution of skillEvent.resolutions) {
      expect(resolution.targetStress).toBe(3);
      expect(resolution.targetLightDelta).toBe(-1);
    }
  }
  for (const hero of crowdedHeroes) {
    expect(result.state.battle!.entities.find((entity) => entity.id === hero.id)!.stress).toBe(
      stressBefore[hero.id]! + 3,
    );
  }
  expect(result.state.battle!.light).toBe(3);
  expect(
    result.events.some(
      (event) => event.type === "dungeonUpdated" && event.message.includes("选定目标"),
    ),
  ).toBe(true);
});

it("Know This · 落空无压力/光照", () => {
  const fighting = heartOfDarknessFighting();
  const heroes = fighting.battle!.entities.filter((entity) => entity.side === "hero");
  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 10) cursor += 1;
  const crowdedArea = HERO_SUPPORT;
  const patch = Object.fromEntries(
    heroes.map((hero, index) => [hero.id, index < 2 ? crowdedArea : HERO_RANGED]),
  );
  let game = onHeartTurn(withHeroAreas(fighting, patch));
  const crowdedHeroes = game.battle!.entities.filter(
    (entity) => entity.side === "hero" && entity.areaId === crowdedArea,
  );
  const stressBefore = Object.fromEntries(crowdedHeroes.map((hero) => [hero.id, hero.stress ?? 0]));
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      light: 5,
      entities: game.battle!.entities.map((entity) =>
        crowdedHeroes.some((hero) => hero.id === entity.id)
          ? { ...entity, dodge: 30, stress: stressBefore[entity.id]! }
          : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessKnowThis(game, heart(game).id);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillTargetsResolved");
  expect(skillEvent?.type).toBe("monsterSkillTargetsResolved");
  if (skillEvent?.type === "monsterSkillTargetsResolved") {
    expect(skillEvent.resolutions.every((resolution) => resolution.outcome === "miss")).toBe(true);
    for (const resolution of skillEvent.resolutions) {
      expect(resolution.targetStress).toBe(0);
      expect(resolution.targetLightDelta ?? 0).toBe(0);
    }
  }
  expect(result.state.battle!.light).toBe(5);
  for (const hero of crowdedHeroes) {
    expect(result.state.battle!.entities.find((entity) => entity.id === hero.id)!.stress).toBe(
      stressBefore[hero.id]!,
    );
  }
});

it("Puncture · Closest 须同区 · 命中 3 流血 3t + 1 压力", () => {
  const fighting = heartOfDarknessFighting();
  const hero = fighting.battle!.entities.find((entity) => entity.side === "hero")!;
  const card = fighting.dungeon!.battleCatalog!.monsters.find(
    (entry) => entry.id === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
  expect(
    card.skills.find((skill) => skill.slot === PUNCTURE_SKILL_SLOT)?.rules?.effects?.effects,
  ).toEqual([
    { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
    { type: "stress", scope: "target", amount: 1 },
  ]);

  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 5) cursor += 1;
  let game = onHeartTurn(withHeroAreas(fighting, { [hero.id]: heart(fighting).areaId }));
  const placed = game.battle!.entities.find((entity) => entity.id === hero.id)!;
  expect(distance(game.battle!.areas, heart(game).areaId, placed.areaId)).toBe(0);
  const stressBefore = placed.stress ?? 0;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === hero.id ? { ...entity, dodge: 0, stress: stressBefore } : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessPuncture(game, heart(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillResolved");
  expect(skillEvent?.type).toBe("monsterSkillResolved");
  if (skillEvent?.type === "monsterSkillResolved") {
    expect(skillEvent.resolution.targetId).toBe(hero.id);
    expect(skillEvent.resolution.outcome).toBe("hit");
    expect(skillEvent.resolution.targetStatusEffects ?? []).toEqual([
      { kind: "bleed", amount: 3, duration: 3 },
    ]);
    expect(skillEvent.resolution.targetStress).toBe(1);
  }
  expect(
    result.state.battle!.entities.find((entity) => entity.id === hero.id)!.statusStacks,
  ).toEqual([{ kind: "bleed", amount: 3, remaining: 3 }]);
  expect(result.state.battle!.entities.find((entity) => entity.id === hero.id)!.stress).toBe(
    stressBefore + 1,
  );
  expect(
    result.events.some(
      (event) => event.type === "dungeonUpdated" && event.message.includes("选定目标"),
    ),
  ).toBe(true);
});

it("Puncture · 落空无流血/压力", () => {
  const fighting = heartOfDarknessFighting();
  const hero = fighting.battle!.entities.find((entity) => entity.side === "hero")!;
  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 10) cursor += 1;
  let game = onHeartTurn(withHeroAreas(fighting, { [hero.id]: heart(fighting).areaId }));
  const stressBefore = hero.stress ?? 0;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === hero.id ? { ...entity, dodge: 30, stress: stressBefore } : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessPuncture(game, heart(game).id);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillResolved");
  expect(skillEvent?.type).toBe("monsterSkillResolved");
  if (skillEvent?.type === "monsterSkillResolved") {
    expect(skillEvent.resolution.outcome).toBe("miss");
    expect(skillEvent.resolution.targetStatusEffects ?? []).toEqual([]);
    expect(skillEvent.resolution.targetStress).toBe(0);
  }
  expect(
    result.state.battle!.entities.find((entity) => entity.id === hero.id)!.statusStacks ?? [],
  ).toEqual([]);
  expect(result.state.battle!.entities.find((entity) => entity.id === hero.id)!.stress).toBe(
    stressBefore,
  );
});

it("Dissolution · Furthest 选最远英雄 · 命中 Stun 1t + 3 Blight 3t + 1 压力", () => {
  const fighting = heartOfDarknessFighting();
  const heroes = fighting.battle!.entities.filter((entity) => entity.side === "hero");
  const card = fighting.dungeon!.battleCatalog!.monsters.find(
    (entry) => entry.id === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
  expect(
    card.skills.find((skill) => skill.slot === DISSOLUTION_SKILL_SLOT)?.rules?.effects?.effects,
  ).toEqual([
    { type: "status", scope: "target", kind: "stun", duration: 1 },
    { type: "status", scope: "target", kind: "blight", amount: 3, duration: 3 },
    { type: "stress", scope: "target", amount: 1 },
  ]);

  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 5) cursor += 1;
  // Hellion（hero-1）在 `K`（距 `E` 2）成为唯一最远目标；余人靠近 `F`（距 1）。
  // 该目标不带卡面 Stun 抗性，才能验收 Dissolution 的 1t Stun；抗性抵消另测（R-033）。
  const patch = Object.fromEntries(
    heroes.map((hero, index) => [hero.id, index === 1 ? HERO_RANGED : HERO_CROWDED]),
  );
  let game = onHeartTurn(withHeroAreas(fighting, patch));
  const furthestDistance = Math.max(...heroTargetRows(game).map((row) => row.areaDistance ?? -1));
  const expected = heroTargetRows(game).filter((row) => row.areaDistance === furthestDistance)[0]!;
  const targetBefore = game.battle!.entities.find((entity) => entity.id === expected.id)!;
  const stressBefore = targetBefore.stress ?? 0;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === expected.id ? { ...entity, dodge: 0, stress: stressBefore } : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessDissolution(game, heart(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillResolved");
  expect(skillEvent?.type).toBe("monsterSkillResolved");
  if (skillEvent?.type === "monsterSkillResolved") {
    expect(skillEvent.resolution.targetId).toBe(expected.id);
    expect(skillEvent.resolution.outcome).toBe("hit");
    expect(skillEvent.resolution.targetStatusEffects ?? []).toEqual([
      { kind: "stun", duration: 1 },
      { kind: "blight", amount: 3, duration: 3 },
    ]);
    expect(skillEvent.resolution.targetStress).toBe(1);
  }
  expect(
    result.state.battle!.entities.find((entity) => entity.id === expected.id)!.statusStacks,
  ).toEqual([
    { kind: "stun", remaining: 1 },
    { kind: "blight", amount: 3, remaining: 3 },
  ]);
  expect(result.state.battle!.entities.find((entity) => entity.id === expected.id)!.stress).toBe(
    stressBefore + 1,
  );
  expect(
    result.events.some(
      (event) => event.type === "dungeonUpdated" && event.message.includes("选定目标"),
    ),
  ).toBe(true);
});

it("Dissolution · 目标带卡面 Stun 抗性时 1t Stun 不放代币（R-033）", () => {
  const fighting = heartOfDarknessFighting();
  const heroes = fighting.battle!.entities.filter((entity) => entity.side === "hero");
  const crusader = heroes.find((hero) => hero.heroStatId === "hero_stat:core:h01:p001:front")!;
  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 5) cursor += 1;
  // 唯一最远目标仍是 Crusader；其卡面条件抗性为 Stun（1t − 1 = 0，R-033）。
  const patch = Object.fromEntries(
    heroes.map((hero) => [hero.id, hero.id === crusader.id ? HERO_RANGED : HERO_CROWDED]),
  );
  let game = onHeartTurn(withHeroAreas(fighting, patch));
  const expected = heroTargetRows(game).find((row) => row.id === crusader.id)!;
  expect(expected.areaDistance).toBe(2);
  const stressBefore =
    game.battle!.entities.find((entity) => entity.id === expected.id)!.stress ?? 0;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === expected.id ? { ...entity, dodge: 0, stress: stressBefore } : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessDissolution(game, heart(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(
    result.state.battle!.entities.find((entity) => entity.id === expected.id)!.statusStacks,
  ).toEqual([{ kind: "blight", amount: 3, remaining: 3 }]);
  expect(result.state.battle!.entities.find((entity) => entity.id === expected.id)!.stress).toBe(
    stressBefore + 1,
  );
});

it("Dissolution · 落空无 Stun/Blight/压力", () => {
  const fighting = heartOfDarknessFighting();
  const heroes = fighting.battle!.entities.filter((entity) => entity.side === "hero");
  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 10) cursor += 1;
  const patch = Object.fromEntries(heroes.map((hero) => [hero.id, HERO_RANGED]));
  let game = onHeartTurn(withHeroAreas(fighting, patch));
  const near = heroes[0]!;
  game = withHeroAreas(game, { [near.id]: HERO_SUPPORT });
  const furthestDistance = Math.max(...heroTargetRows(game).map((row) => row.areaDistance ?? -1));
  const expected = heroTargetRows(game).filter((row) => row.areaDistance === furthestDistance)[0]!;
  const stressBefore =
    game.battle!.entities.find((entity) => entity.id === expected.id)!.stress ?? 0;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === expected.id ? { ...entity, dodge: 30, stress: stressBefore } : entity,
      ),
    },
  };

  const result = applyHeartOfDarknessDissolution(game, heart(game).id);
  const skillEvent = result.events.find((event) => event.type === "monsterSkillResolved");
  expect(skillEvent?.type).toBe("monsterSkillResolved");
  if (skillEvent?.type === "monsterSkillResolved") {
    expect(skillEvent.resolution.targetId).toBe(expected.id);
    expect(skillEvent.resolution.outcome).toBe("miss");
    expect(skillEvent.resolution.targetStatusEffects ?? []).toEqual([]);
    expect(skillEvent.resolution.targetStress).toBe(0);
  }
  expect(
    result.state.battle!.entities.find((entity) => entity.id === expected.id)!.statusStacks ?? [],
  ).toEqual([]);
  expect(result.state.battle!.entities.find((entity) => entity.id === expected.id)!.stress).toBe(
    stressBefore,
  );
});

it("Acc 失手：高 Dodge + 低骰可复现", () => {
  const fighting = heartOfDarknessFighting();
  const hero = fighting.battle!.entities.find((entity) => entity.side === "hero")!;
  let cursor = 0;
  while (nextBattleRoll(fighting.seed, cursor) !== 10) cursor += 1;
  let game = onHeartTurn(
    withHeroAreas(fighting, {
      [hero.id]: heart(fighting).areaId,
    }),
  );
  game = {
    ...game,
    battle: {
      ...game.battle!,
      rngCursor: cursor,
      entities: game.battle!.entities.map((entity) =>
        entity.id === hero.id ? { ...entity, dodge: 30 } : entity,
      ),
    },
  };
  const woundsBefore = hero.wounds;
  const a = applyHeartOfDarknessPuncture(game, heart(game).id);
  const b = applyHeartOfDarknessPuncture(game, heart(game).id);
  expect(a.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(b.events.some((event) => event.type === "commandRefused")).toBe(false);
  const eventA = a.events.find((event) => event.type === "monsterSkillResolved");
  const eventB = b.events.find((event) => event.type === "monsterSkillResolved");
  expect(eventA?.type).toBe("monsterSkillResolved");
  expect(eventB?.type).toBe("monsterSkillResolved");
  if (eventA?.type === "monsterSkillResolved" && eventB?.type === "monsterSkillResolved") {
    expect(eventA.resolution.outcome).toBe("miss");
    expect(eventB.resolution.outcome).toBe(eventA.resolution.outcome);
    expect(eventA.roll).toBe(10);
  }
  const after = a.state.battle!.entities.find((entity) => entity.id === hero.id)!;
  expect(after.wounds).toBe(woundsBefore);
});

it("非 heartOfDarkness 形态或非 Heart 回合拒绝", () => {
  const onTurn = onHeartTurn(heartOfDarknessFighting());
  const wrongForm: GameState = {
    ...onTurn,
    dungeon: {
      ...onTurn.dungeon!,
      finalFormSequence: {
        completedForms: ["heartOfDarkness"],
        status: "fighting",
      },
    },
  };
  expect(
    applyHeartOfDarknessKnowThis(wrongForm, heart(wrongForm).id).events.some(
      (event) => event.type === "commandRefused",
    ),
  ).toBe(true);

  const heroTurn: GameState = {
    ...onTurn,
    battle: {
      ...onTurn.battle!,
      encounter: {
        ...onTurn.battle!.encounter!,
        turn: {
          type: "hero",
          actorId: onTurn.battle!.entities.find((entity) => entity.side === "hero")!.id,
          actions: 2,
          usedSkillIds: [],
        },
      },
    },
  };
  expect(
    applyHeartOfDarknessPuncture(heroTurn, heart(heroTurn).id).events.some(
      (event) => event.type === "commandRefused",
    ),
  ).toBe(true);
});

it("显式命令经 applyCommand 接线", () => {
  const fighting = heartOfDarknessFighting();
  const hero = fighting.battle!.entities.find((entity) => entity.side === "hero")!;
  const state = onHeartTurn(withHeroAreas(fighting, { [hero.id]: heart(fighting).areaId }));
  const result = applyCommand(state, {
    type: "applyHeartOfDarknessPuncture",
    actorId: heart(state).id,
  });
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
});

it("回归：finishTurn 仍触发 Impending Doom 落骰", () => {
  const fighting = heartOfDarknessFighting();
  const hero = fighting.battle!.entities.find((entity) => entity.side === "hero")!;
  const cursor = fighting.battle!.rngCursor;
  let game = onHeartTurn(withHeroAreas(fighting, { [hero.id]: heart(fighting).areaId }));
  const expectedDie = nextBattleRoll(fighting.seed, cursor + 1);
  game = { ...game, battle: { ...game.battle!, rngCursor: cursor } };
  const result = applyHeartOfDarknessPuncture(game, heart(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(result.state.battle!.encounter!.turn.type).not.toBe("monster");
  expect(result.state.battle!.impendingDoomDie).toBe(expectedDie);
  expect(result.state.battle!.rngCursor).toBeGreaterThanOrEqual(cursor + 2);
});

it("卡面 slot 常量与 monster_large:p020 一致", () => {
  const card = heartOfDarknessDeployed().dungeon!.battleCatalog!.monsters.find(
    (entry) => entry.id === HEART_OF_DARKNESS_MONSTER_CARD_ID,
  )!;
  expect(card.skills.find((skill) => skill.slot === KNOW_THIS_SKILL_SLOT)?.name).toBe("Know This");
  expect(card.skills.find((skill) => skill.slot === PUNCTURE_SKILL_SLOT)?.name).toBe("Puncture");
  expect(card.skills.find((skill) => skill.slot === DISSOLUTION_SKILL_SLOT)?.name).toBe(
    "Dissolution",
  );
});
