import { expect, it } from "vitest";
import { applyCommand } from "../../../src/shared/core/command";
import { resolveHeroSkill } from "../../../src/core/heroes/hero-skill";
import type { SkillCombatState } from "../../../src/core/heroes/hero-skill";
import { coreQuestSources } from "../../helpers/core-quest";
import { trinketBattle } from "../../helpers/trinket-battle";

const reviewed = coreQuestSources.catalog.skills.filter(
  (card) => card.rules?.control !== undefined,
);

it("十二种控制技能各发布 I–III 三张规则", () => {
  expect(reviewed).toHaveLength(36);
  for (const name of new Set(reviewed.map((card) => card.name))) {
    expect(reviewed.filter((card) => card.name === name).map(({ level }) => level)).toEqual([
      1, 2, 3,
    ]);
  }
});

it.each(reviewed)("$id 无印刷数据的命令、方向待选、续接和骰序与旧路径一致", (card) => {
  const { control, ...legacyRules } = card.rules!;
  const rule = control!;
  const { state, command } = trinketBattle([], rule.stances[0]!, card.id, "upright", 7);
  const battle = state.battle!;
  const stat = coreQuestSources.catalog.heroStats.find(
    (entry) => entry.name === card.hero && entry.level === card.level,
  )!;
  const distance = rule.rangeMinimum ?? rule.range;
  const areaId = ["a", "b", "c"][distance]!;
  const areas = [
    { id: "a", adjacent: ["b"], elevation: "normal" as const, capacity: 8 },
    { id: "b", adjacent: ["a", "c"], elevation: "normal" as const, capacity: 8 },
    { id: "c", adjacent: ["b"], elevation: "normal" as const, capacity: 8 },
  ];
  const targetIdList = ["m", "m2", "m3", "m4"].slice(0, rule.monsterTargets);
  const extra = (["support", "ranged"] as const)
    .slice(0, Math.max(0, rule.monsterTargets - 2))
    .map((stance, i) => ({
      ...battle.entities.find((entity) => entity.id === "m")!,
      id: `m${i + 3}`,
      stance,
    }));
  const entities = [...battle.entities, ...extra].map((entity) => {
    if (entity.id === command.actorId)
      return {
        ...entity,
        heroStatId: stat.id,
        heroLevel: stat.level,
        life: stat.life,
        statusStacks: [],
      };
    if (entity.side === "monster") return { ...entity, areaId, statusStacks: [] };
    return entity;
  });
  const stripped = {
    ...card,
    rules: { control: rule },
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
    top_row_icons: [],
    front_icons: [],
    back_icons: [],
    name_row_icons: [],
  };
  const fixture = (skill: typeof card) => ({
    ...state,
    battle: { ...battle, areas, entities, skills: [skill] },
  });
  const play =
    rule.monsterTargets === 1
      ? command
      : {
          type: "playHeroSkillTargets" as const,
          actorId: command.actorId,
          skillId: card.id,
          targetIds: targetIdList,
        };
  let oldResult = applyCommand(fixture({ ...card, rules: legacyRules }), play);
  let current = applyCommand(fixture(stripped), play);
  const compare = () => {
    const oldBattle = oldResult.state.battle!;
    const prefix = oldBattle.skillPrefix;
    expect(current).toEqual({
      ...oldResult,
      state: {
        ...oldResult.state,
        battle: {
          ...oldBattle,
          skills: [stripped],
          ...(prefix
            ? { skillPrefix: { ...prefix, original: { ...prefix.original, skills: [stripped] } } }
            : {}),
        },
      },
    });
    expect(current.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  };
  compare();
  if (rule.targetShuffleChoice) {
    expect(current.pendingChoice?.options.map(({ id }) => id)).toEqual(["push", "pull"]);
    expect(current.state.battle!.rngCursor).toBe(battle.rngCursor);
  }
  for (let step = 0; step < 8; step += 1) {
    const next = oldResult.pendingChoice;
    const oldBattle = oldResult.state.battle!;
    if (!next && !oldBattle.shuffleContinuation && !oldBattle.shuffleIntents.length) break;
    const resume = next
      ? { type: "resolveChoice" as const, choiceId: next.id, optionId: next.options[0]!.id }
      : { type: "resolveShuffles" as const };
    oldResult = applyCommand(oldResult.state, resume);
    current = applyCommand(current.state, resume);
    compare();
  }
  expect(current.pendingChoice).toBeUndefined();
  expect(current.state.battle!.rngCursor).toBe(battle.rngCursor + 1);
  const invalid = fixture({
    ...stripped,
    rules: { control: { ...rule, onHit: [] } },
  });
  const refused = applyCommand(invalid, play);
  expect(refused.state).toBe(invalid);
  expect(refused.events[0]?.type).toBe("commandRefused");

  const legacy = { ...card, rules: legacyRules };
  const combat: SkillCombatState = {
    actor: { id: "hero", stance: rule.stances[0]!, wounds: 0, stress: 4 },
    target: { id: "monster", side: "monster", wounds: 0, dodge: 2, statusStacks: [] },
    areaDistance: distance,
    targetsInArea: rule.monsterTargets,
    light: 4,
  };
  for (const shuffleChoice of ["push", "pull", undefined] as const) {
    const context = shuffleChoice ? { ...combat, shuffleChoice } : combat;
    for (let roll = 1; roll <= 10; roll += 1)
      expect(resolveHeroSkill(stripped, context, roll)).toEqual(
        resolveHeroSkill(legacy, context, roll),
      );
  }
});
