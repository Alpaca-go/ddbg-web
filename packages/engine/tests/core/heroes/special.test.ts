import { expect, it } from "vitest";
import type { SpecialSkill } from "../../../../data/src/shared/effects";
import { resolveHeroSkillEffects } from "../../../src/core/heroes/hero-skill";
import type { HeroSkillCardView, SkillCombatState } from "../../../src/core/heroes/hero-skill";
import { applyCommand } from "../../../src/shared/core/command";
import { coreQuestSources } from "../../helpers/core-quest";
import { trinketBattle } from "../../helpers/trinket-battle";

const reviewed = coreQuestSources.catalog.skills.filter(
  (card) => card.rules?.special !== undefined,
);
const woundStatus = [
  { kind: "bleed", remaining: 2, amount: 3 },
  { kind: "blight", remaining: 3, amount: 2 },
  { kind: "mark", remaining: 2 },
] as const;

it("四种特殊技能各发布 I–III 三张规则", () => {
  expect(reviewed).toHaveLength(12);
  for (const name of ["Transform to Beast", "Rallying Flare", "Suffer", "Skeet Shot"]) {
    expect(reviewed.filter((card) => card.name === name).map(({ level }) => level)).toEqual([
      1, 2, 3,
    ]);
  }
});

it.each(reviewed)("$id 无印刷数据的实战命令和每个骰面与旧路径一致", (card) => {
  const { special, ...legacyRules } = card.rules!;
  const rule = special!;
  const isTransform = rule.kind === "transform";
  const { state, command } = trinketBattle(
    [],
    rule.stances[0]!,
    isTransform ? "hero_skill:core:h11:p217" : card.id,
    "upright",
    7,
  );
  const battle = state.battle!;
  const stat = coreQuestSources.catalog.heroStats.find(
    (entry) =>
      entry.name === (isTransform ? "ABOMINATION" : card.hero) && entry.level === card.level,
  )!;
  const legacy = { ...card, rules: legacyRules };
  const { back_face_skill: _back, ...front } = card as HeroSkillCardView;
  void _back;
  const stripped = {
    ...front,
    rules: { special: rule },
    printed_labels: [],
    unlabeled_numbers: [],
    stats_line: null,
    effect_lines: [],
    top_row_icons: [],
    front_icons: [],
    back_icons: [],
    name_row_icons: [],
  };
  const invalid: SpecialSkill =
    rule.kind === "transform"
      ? { ...rule, back: { ...rule.back, onUseDuration: 0 } }
      : rule.kind === "transfer"
        ? { ...rule, onUse: [rule.onUse[0], rule.onUse[0]] }
        : { ...rule, rangeMinimum: rule.range + 1 };
  for (const face of (isTransform ? ["front", "back"] : ["front"]) as ("front" | "back")[]) {
    const entities = battle.entities.map((entity) => {
      if (entity.id === command.actorId)
        return {
          ...entity,
          heroStatId: stat.id,
          heroLevel: stat.level,
          life: stat.life,
          skillIds: [card.id],
          wounds: 4,
          ...(isTransform
            ? { form: face === "back" ? ("beast" as const) : ("human" as const) }
            : {}),
          statusStacks: [],
        };
      if (entity.id === "h1")
        return {
          ...entity,
          areaId: "b",
          statusStacks:
            rule.kind === "transfer" ? [...woundStatus] : [{ kind: "mark" as const, remaining: 2 }],
        };
      return { ...entity, statusStacks: [] };
    });
    const fixture = (skill: HeroSkillCardView) => ({
      ...state,
      battle: { ...battle, entities, skills: [skill] },
    });
    const actor = entities.find((entry) => entry.id === command.actorId)!;
    const targetIds = isTransform ? [actor.id] : rule.kind === "transfer" ? ["h1"] : ["m", "h1"];
    const play =
      rule.kind === "flare"
        ? {
            type: "playHeroSkillTargets" as const,
            actorId: actor.id,
            skillId: card.id,
            targetIds,
          }
        : {
            ...command,
            skillId: card.id,
            targetId: targetIds[0]!,
            ...(isTransform && face === "front" ? { face } : {}),
          };
    const before = applyCommand(fixture(legacy), play);
    const current = applyCommand(fixture(stripped), play);
    expect(before.events.find(({ type }) => type === "commandRefused")).toBeUndefined();
    expect(current).toEqual({
      ...before,
      state: { ...before.state, battle: { ...before.state.battle!, skills: [stripped] } },
    });
    expect(current.state.battle!.rngCursor).toBe(battle.rngCursor + Number(rule.kind === "flare"));

    for (const skill of [
      { ...stripped, rules: { special: invalid } },
      { ...stripped, rules: {} },
    ]) {
      const invalidState = fixture(skill);
      const refusal = applyCommand(invalidState, play);
      expect(refusal.state).toBe(invalidState);
      expect(refusal.events[0]?.type).toBe("commandRefused");
    }

    for (const targetId of targetIds) {
      const { life, ...target } = entities.find((entry) => entry.id === targetId)!;
      void life;
      const combat: SkillCombatState = {
        actor,
        target: { ...target, dodge: 2 },
        face,
        areaDistance: isTransform ? 0 : 1,
        targetsInArea: targetIds.length,
        allies: entities
          .filter((entry) => entry.side === "hero" && entry.id !== actor.id)
          .map((entry) => ({ id: entry.id, stress: entry.stress! })),
        light: 1,
      };
      for (let roll = 1; roll <= 10; roll += 1) {
        const old = resolveHeroSkillEffects(legacy, combat, roll);
        expect(old.resolution.status).toBe("resolved");
        expect(resolveHeroSkillEffects(stripped, combat, roll)).toEqual(old);
      }
    }
  }
});
