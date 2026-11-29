import { expect, it } from "vitest";
import { resolveHeroSkill } from "../../../src/core/heroes/hero-skill";
import type { SkillCombatState } from "../../../src/core/heroes/hero-skill";
import { applyCommand } from "../../../src/shared/core/command";
import { nextBattleRoll } from "../../../src/shared/dungeon/encounter";
import { trinketBattle } from "../../helpers/trinket-battle";
import { coreQuestSources } from "../../helpers/core-quest";

const reviewed = coreQuestSources.catalog.skills.filter((card) => card.rules?.directAttack);
const basicAttacks = reviewed.filter(({ name }) =>
  ["Wicked Hack", "Iron Swan", "Wicked Slice", "Crush", "Chop", "Hew", "Nervous Stab"].includes(
    name!,
  ),
);

it("七组基础直攻各发布三个等级的独立规则", () => {
  expect(basicAttacks).toHaveLength(21);
  for (const name of new Set(basicAttacks.map((card) => card.name))) {
    expect(basicAttacks.filter((card) => card.name === name).map((card) => card.level)).toEqual([
      1, 2, 3,
    ]);
  }
});

it.each(reviewed)("$id 的公开命令只需核准规则，非法规则原子拒绝", (card) => {
  const { directAttack: attack, ...legacyRules } = card.rules!;
  const { state, command } = trinketBattle(
    ["trinket:p001"],
    attack!.stances.at(-1),
    card.id,
    "upright",
    7,
    "monster_medium:p024",
  );
  const battle = state.battle!;
  const conditions = new Set([
    attack!.damageBonus?.condition,
    ...(attack!.damageBonuses ?? []).map(({ condition }) => condition),
  ]);
  const stat = coreQuestSources.catalog.heroStats.find(
    (entry) => entry.name === card.hero && entry.level === card.level,
  )!;
  const extraTargets = (["support", "ranged"] as const)
    .slice(0, Math.max(0, attack!.monsterTargets - 2))
    .map((stance, index) => ({
      ...battle.entities.find((entry) => entry.id === "m")!,
      id: `m${index + 3}`,
      stance,
    }));
  const entities = [...battle.entities, ...extraTargets].map((entity) => {
    if (entity.id === command.actorId)
      return {
        ...entity,
        heroStatId: stat.id,
        heroLevel: stat.level,
        life: stat.life,
        wounds: 5,
        ...(attack!.damageWithOwnBleedOrBlight
          ? { statusStacks: [{ kind: "bleed" as const, remaining: 1, amount: 1 }] }
          : {}),
        ...(attack!.requiredForm ? { form: attack!.requiredForm } : {}),
      };
    if (entity.side === "monster")
      return {
        ...entity,
        areaId: attack!.range === 0 ? "a" : attack!.range === 2 ? "c" : entity.areaId,
        statusStacks: [
          ...(conditions.has("stunned") ? [{ kind: "stun" as const, remaining: 1 }] : []),
          ...(conditions.has("blighted")
            ? [{ kind: "blight" as const, remaining: 1, amount: 1 }]
            : []),
          ...(conditions.has("marked") ? [{ kind: "mark" as const, remaining: 1 }] : []),
          ...(attack!.ignoresProtection ? [{ kind: "protection" as const, remaining: 1 }] : []),
        ],
      };
    return entity;
  });
  const moves = attack!.selfShuffle || attack!.targetShuffle;
  const areas =
    attack!.range === 2 || moves
      ? [
          ...battle.areas.map((area) =>
            area.id === "b" ? { ...area, adjacent: [...area.adjacent, "c"] } : area,
          ),
          { id: "c", adjacent: ["b"], elevation: "normal" as const, capacity: 8 },
        ]
      : battle.areas;
  const fixture = (skill: typeof card) => ({
    ...state,
    battle: {
      ...battle,
      areas,
      entities,
      skills: battle.skills.map((entry) => (entry.id === card.id ? skill : entry)),
    },
  });
  const stripped = {
    ...card,
    rules: { directAttack: attack! },
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
    top_row_icons: [],
    name_row_icons: [],
    front_icons: [],
    back_icons: [],
  };
  const play =
    attack!.monsterTargets === 1
      ? command
      : {
          type: "playHeroSkillTargets" as const,
          actorId: command.actorId,
          trinketWindow: command.trinketWindow!,
          skillId: card.id,
          targetIds: ["m", "m2", ...extraTargets.map(({ id }) => id)].slice(
            0,
            attack!.monsterTargets,
          ),
        };
  // Q-174 restores a previously skipped effect; compare against the corrected card.
  const referenceSkill = card.name === "Exsanguinate" ? card : { ...card, rules: legacyRules };
  const legacy = applyCommand(fixture(referenceSkill), play);
  const migrated = applyCommand(fixture(stripped), play);
  expect(legacy.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  expect(legacy.pendingChoice?.options.map(({ id }) => id)).toContain("trinket:p001");
  const migratedCatalog = fixture(stripped).battle.skills;
  const compare = (oldResult: typeof legacy, newResult: typeof migrated) => {
    const oldBattle = oldResult.state.battle!;
    const prefix = oldBattle.skillPrefix;
    expect(newResult).toEqual({
      ...oldResult,
      state: {
        ...oldResult.state,
        battle: {
          ...oldBattle,
          skills: migratedCatalog,
          ...(prefix
            ? {
                skillPrefix: {
                  ...prefix,
                  original: { ...prefix.original, skills: migratedCatalog },
                },
              }
            : {}),
        },
      },
    });
  };
  compare(legacy, migrated);
  const choice = {
    type: "resolveChoice",
    choiceId: legacy.pendingChoice!.id,
    optionId: "trinket:p001",
  } as const;
  let oldResolved = applyCommand(legacy.state, choice);
  let resolved = applyCommand(migrated.state, choice);
  compare(oldResolved, resolved);
  expect(resolved.events.some(({ type }) => type === "commandRefused")).toBe(false);
  expect(resolved.state.battle!.rngCursor).toBe(battle.rngCursor + 1);
  for (let step = 0; step < 8; step += 1) {
    const pendingBattle = oldResolved.state.battle;
    if (
      !pendingBattle?.shuffleContinuation &&
      !pendingBattle?.shuffleIntents.length &&
      !pendingBattle?.skillPrefix
    )
      break;
    const pending = oldResolved.pendingChoice;
    const next = pending
      ? ({
          type: "resolveChoice",
          choiceId: pending.id,
          optionId: pending.options[0]!.id,
        } as const)
      : ({ type: "resolveShuffles" } as const);
    oldResolved = applyCommand(oldResolved.state, next);
    resolved = applyCommand(resolved.state, next);
    expect(resolved.events.some(({ type }) => type === "commandRefused")).toBe(false);
    compare(oldResolved, resolved);
    expect(resolved.state.battle!.rngCursor).toBe(battle.rngCursor + 1);
  }
  expect(resolved.state.battle?.shuffleContinuation).toBeFalsy();
  expect(resolved.state.battle?.skillPrefix).toBeFalsy();
  expect(resolved.state.battle?.shuffleIntents).toHaveLength(0);
  const { hit: _hit, ...missingHit } = attack!;
  const { onHit: _onHit, ...missingOnHit } = attack!;
  void _hit;
  void _onHit;
  for (const directAttack of [
    missingHit as typeof attack,
    missingOnHit as typeof attack,
    { ...attack!, range: -1 },
    { ...attack!, rangeMinimum: attack!.range + 1 },
    { ...attack!, onUse: [{ kind: "bleed" as const, duration: 2 }] },
    { ...attack!, targetShuffle: { direction: "push" as const, distance: 0 } },
  ]) {
    const invalid = fixture({ ...stripped, rules: { directAttack: directAttack! } });
    const refused = applyCommand(invalid, play);
    expect(refused.events.some(({ type }) => type === "commandRefused")).toBe(true);
    expect(refused.state).toEqual(invalid);
    expect(refused.pendingChoice).toBeUndefined();
  }
  if (attack!.requiredForm) {
    const wrongForm = attack!.requiredForm === "human" ? "beast" : "human";
    const wrong = fixture(stripped);
    const invalid = {
      ...wrong,
      battle: {
        ...wrong.battle,
        entities: wrong.battle.entities.map((entity) =>
          entity.id === command.actorId
            ? { ...entity, form: wrongForm as "human" | "beast" }
            : entity,
        ),
      },
    };
    const refused = applyCommand(invalid, play);
    expect(refused.events.some(({ type }) => type === "commandRefused")).toBe(true);
    expect(refused.state).toEqual(invalid);
  }
});

it("直接攻击在空区域仍掷骰，且保留 Accuracy Stone 的使用窗口", () => {
  const skillId = "hero_skill:core:h02:p031";
  const { state, command } = trinketBattle(
    ["trinket:p001"],
    "aggressive",
    skillId,
    "upright",
    7,
    "monster_medium:p024",
  );
  const battle = state.battle!;
  const withNoPrint = {
    ...state,
    battle: {
      ...battle,
      skills: battle.skills.map((card) =>
        card.id === skillId
          ? { ...card, printed_labels: [], stats_line: null, effect_lines: [] }
          : card,
      ),
    },
  };
  const expected = applyCommand(state, command);
  expect(expected.pendingChoice?.options.map(({ id }) => id)).toContain("trinket:p001");
  expect(applyCommand(withNoPrint, command).pendingChoice).toEqual(expected.pendingChoice);

  const emptyArea = {
    ...withNoPrint,
    battle: {
      ...withNoPrint.battle,
      areas: [
        ...battle.areas.map((area) =>
          area.id === "a" ? { ...area, adjacent: [...area.adjacent, "c"] } : area,
        ),
        { id: "c", adjacent: ["a"], elevation: "normal" as const, capacity: 4 },
      ],
    },
  };
  const resolved = applyCommand(emptyArea, {
    type: "playHeroSkillEmptyArea",
    actorId: "h0",
    skillId,
    areaId: "c",
  });
  expect(resolved.events.some(({ type }) => type === "commandRefused")).toBe(false);
  expect(resolved.state.battle?.rngCursor).toBe(battle.rngCursor + 1);
});

it.each([
  ["hero_skill:core:h01:p001", ["m"]],
  ["hero_skill:core:h01:p004", ["m", "m2"]],
  ["hero_skill:core:h01:p007", ["m"]],
] as const)("%s 脱离卡面后沿用旧命令的饰品待选、结算和 RNG", (skillId, targetIds) => {
  const { state, command } = trinketBattle(
    ["trinket:p001"],
    "aggressive",
    skillId,
    "upright",
    7,
    "monster_medium:p024",
  );
  const battle = state.battle!;
  const card = battle.skills.find((entry) => entry.id === skillId)!;
  const { directAttack, ...legacyRules } = card.rules!;
  const stripped = {
    ...card,
    rules: { directAttack: directAttack! },
    top_row_icons: [],
    front_icons: [],
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
  };
  const entities = battle.entities.map((entity) =>
    entity.id === "m" && targetIds.length === 1 ? { ...entity, areaId: "a" } : entity,
  );
  const oldSkills = battle.skills.map((entry) =>
    entry.id === skillId ? { ...entry, rules: legacyRules } : entry,
  );
  const newSkills = battle.skills.map((entry) => (entry.id === skillId ? stripped : entry));
  const attack =
    targetIds.length === 1
      ? command
      : {
          type: "playHeroSkillTargets" as const,
          actorId: command.actorId,
          trinketWindow: command.trinketWindow!,
          skillId,
          targetIds,
        };
  const original = applyCommand(
    { ...state, battle: { ...battle, entities, skills: oldSkills } },
    attack,
  );
  const migrated = applyCommand(
    { ...state, battle: { ...battle, entities, skills: newSkills } },
    attack,
  );
  expect(original.pendingChoice?.options.map(({ id }) => id)).toContain("trinket:p001");
  expect(migrated.pendingChoice).toEqual(original.pendingChoice);
  const choice = {
    type: "resolveChoice",
    choiceId: original.pendingChoice!.id,
    optionId: "trinket:p001",
  } as const;
  const expected = applyCommand(original.state, choice);
  const resolved = applyCommand(migrated.state, choice);
  expect(expected.events.some(({ type }) => type === "commandRefused")).toBe(false);
  expect(resolved).toEqual({
    ...expected,
    state: { ...expected.state, battle: { ...expected.state.battle!, skills: newSkills } },
  });
  expect(resolved.state.battle!.rngCursor).toBe(battle.rngCursor + 1);
});

it.each(reviewed)("$id 十种骰面和目标限制与核准效果一致", (card) => {
  const { directAttack, ...legacyRules } = card.rules!;
  const attack = directAttack!;
  const legacy = { ...card, rules: legacyRules };
  const onlyRules = {
    ...card,
    rules: { directAttack: attack },
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
    top_row_icons: [],
    front_icons: [],
  };
  const combat: SkillCombatState = {
    actor: {
      id: "hero",
      stance: attack.stances[0]!,
      wounds: 4,
      stress: 4,
      ...(attack.requiredForm ? { form: attack.requiredForm } : {}),
    },
    target: {
      id: "monster",
      side: "monster",
      wounds: 0,
      dodge: 2,
      monsterTypeTags: ["Unholy"],
      statusStacks: [],
    },
    areaDistance: attack.range,
    targetsInArea: attack.monsterTargets,
    light: 4,
  };
  expect(resolveHeroSkill(legacy, combat, 1).status).toBe("resolved");
  const missingAmount = {
    ...onlyRules,
    rules: {
      directAttack: { ...attack, onHit: [{ kind: "bleed" as const, duration: 2 }] },
    },
  };
  expect(resolveHeroSkill(missingAmount, combat, 1).status).toBe("refused");
  for (let roll = 1; roll <= 10; roll += 1) {
    const previous = resolveHeroSkill(legacy, combat, roll);
    const expected =
      card.name === "Exsanguinate"
        ? { ...previous, actorWounds: Math.max(0, combat.actor!.wounds - attack.selfHeal!) }
        : previous;
    expect(resolveHeroSkill(onlyRules, combat, roll)).toEqual(expected);
  }
  for (const rejected of [
    { ...combat, areaDistance: attack.range + 1 },
    { ...combat, targetsInArea: attack.monsterTargets + 1 },
  ]) {
    expect(resolveHeroSkill(onlyRules, rejected, 1)).toEqual(resolveHeroSkill(legacy, rejected, 1));
    expect(resolveHeroSkill(onlyRules, rejected, 1).status).toBe("refused");
  }
});

it.each(reviewed.filter((card) => card.rules!.directAttack!.damageBonus?.condition === "unholy"))(
  "$id 条件伤害沿用目标分类、防护和缺类型拒绝",
  (card) => {
    const { directAttack, ...legacyRules } = card.rules!;
    const attack = directAttack!;
    const legacy = { ...card, rules: legacyRules };
    const stripped = {
      ...card,
      rules: { directAttack: attack },
      printed_labels: [],
      unlabeled_numbers: [],
      stats_line: null,
      effect_lines: [],
      top_row_icons: [],
    };
    const combat: SkillCombatState = {
      actor: { id: "hero", stance: attack.stances[0]!, wounds: 0, stress: 4 },
      target: { id: "monster", side: "monster", wounds: 0, dodge: 0, protection: true },
      areaDistance: attack.range,
      light: 4,
    };
    const resolveAs = (tags: readonly string[]) => {
      const target = { ...combat.target!, monsterTypeTags: tags };
      const context = { ...combat, target };
      const resolved = resolveHeroSkill(stripped, context, 1);
      expect(resolved).toEqual(resolveHeroSkill(legacy, context, 1));
      return resolved;
    };
    expect(resolveAs(["Unholy"]).damageDealt).toBe(
      Math.ceil((attack.critical.damage + attack.damageBonus!.amount) / 2),
    );
    expect(resolveAs(["Human"]).damageDealt).toBe(Math.ceil(attack.critical.damage / 2));
    expect(resolveAs([]).status).toBe("refused");
    const invalid = {
      ...stripped,
      rules: {
        directAttack: { ...attack, damageBonus: { condition: "unholy" as const, amount: 0 } },
      },
    };
    expect(resolveHeroSkill(invalid, combat, 1).reason).toContain("参数无效");
  },
);

it.each(
  reviewed.filter(({ rules }) => {
    const attack = rules!.directAttack!;
    return (
      attack.damageBonus ||
      attack.damageBonuses ||
      attack.damageWithOwnBleedOrBlight ||
      attack.ignoresProtection
    );
  }),
)("$id 按原有状态、怪物分类和防护顺序计算伤害", (card) => {
  const { directAttack, ...legacyRules } = card.rules!;
  const attack = directAttack!;
  const legacy = { ...card, rules: legacyRules };
  const stripped = {
    ...card,
    rules: { directAttack: attack },
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
    top_row_icons: [],
    front_icons: [],
  };
  for (const active of [false, true]) {
    const combat: SkillCombatState = {
      actor: {
        id: "hero",
        stance: attack.stances[0]!,
        wounds: 2,
        stress: 4,
        statusStacks: active ? [{ kind: "bleed", remaining: 1, amount: 1 }] : [],
      },
      target: {
        id: "monster",
        side: "monster",
        wounds: 0,
        dodge: 0,
        markStacks: Number(active),
        protection: true,
        monsterTypeTags: active ? ["Unholy", "Human", "Eldritch"] : ["Beast"],
        statusStacks: active
          ? [
              { kind: "stun", remaining: 1 },
              { kind: "blight", remaining: 1, amount: 1 },
            ]
          : [],
      },
      areaDistance: attack.range,
      light: 4,
    };
    const original = resolveHeroSkill(legacy, combat, 1);
    expect(original.status).toBe("resolved");
    expect(resolveHeroSkill(stripped, combat, 1)).toEqual(original);
    const invalid = {
      ...stripped,
      rules: {
        directAttack: {
          ...attack,
          ...(attack.damageBonuses
            ? { damageBonuses: attack.damageBonuses.slice(0, 1) }
            : { damageWithOwnBleedOrBlight: 0 }),
        },
      },
    };
    expect(resolveHeroSkill(invalid, combat, 1).reason).toContain("参数无效");
  }
});

it.each([
  ["hero_skill:cove:h13:p259", 3, 2, 3, 4, 7],
  ["hero_skill:cove:h13:p260", 5, 3, 3, 6, 9],
  ["hero_skill:cove:h13:p261", 7, 3, 4, 8, 12],
] as const)("%s 按 Q-174 结算自疗、减益和命中流血", (id, heal, bleed, turns, hit, critical) => {
  const card = reviewed.find((entry) => entry.id === id)!;
  const attack = card.rules!.directAttack!;
  const skill = {
    ...card,
    rules: { directAttack: attack },
    effect_lines: [],
    stats_line: null,
    printed_labels: [],
    unlabeled_numbers: [],
    top_row_icons: [],
    name_row_icons: [],
    front_icons: [],
    back_icons: [],
  };
  const stat = coreQuestSources.catalog.heroStats.find(
    (entry) => entry.name === card.hero && entry.level === card.level,
  )!;
  for (const roll of [1, 5, 10]) {
    const seed = Array.from({ length: 100 }, (_, index) => index).find(
      (index) => nextBattleRoll(index, 0) === roll,
    )!;
    const { state, command } = trinketBattle(
      [],
      "defensive",
      id,
      "upright",
      seed,
      "monster_medium:p056",
    );
    const battle = state.battle!;
    const ready = {
      ...state,
      battle: {
        ...battle,
        skills: [skill],
        entities: battle.entities.map((entity) => {
          if (entity.id === command.actorId)
            return {
              ...entity,
              heroStatId: stat.id,
              heroLevel: stat.level,
              life: stat.life,
              wounds: 8,
            };
          if (entity.id === command.targetId) return { ...entity, dodge: 3, statusStacks: [] };
          return entity;
        }),
      },
    };
    const result = applyCommand(ready, command);
    expect(result.pendingChoice).toBeUndefined();
    expect(result.events).toContainEqual(
      expect.objectContaining({
        type: "heroHealthResolved",
        entityId: command.actorId,
        effect: { type: "heal", amount: heal },
      }),
    );
    expect(result.state.battle!.rngCursor).toBe(battle.rngCursor + 1);
    expect(
      result.state.battle!.entities.find((entity) => entity.id === command.actorId),
    ).toMatchObject({
      wounds: 8 - heal,
      statusStacks: [{ kind: "debuff", remaining: 1 }],
    });
    expect(
      result.state.battle!.entities.find((entity) => entity.id === command.targetId),
    ).toMatchObject({
      wounds: roll === 1 ? critical : roll === 5 ? hit : 0,
      statusStacks: roll === 10 ? [] : [{ kind: "bleed", remaining: turns, amount: bleed }],
    });
  }
});
