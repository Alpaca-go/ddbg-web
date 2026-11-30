import { CORE_MONSTER_ATTACKS, coreMonsterEffectPlan } from "./core-monster-attacks";
import type { RawCard } from "../../shared/card-normalization";
import type { NormalizedMonsterMediumCard, Segment } from "../../shared/schema";

const compact = (text: string) => text.replace(/\s+/g, "");
const isIcon = (part: Segment): part is Extract<Segment, { type: "icon" }> => part.type === "icon";

function matchesEffectLine(
  line: readonly Segment[],
  expected: string,
  placements: readonly { iconId: string }[],
): boolean {
  const keys = Array.from(expected.matchAll(/\{([^}]+)\}/g), (match) => match[1]);
  let index = 0;
  const actual = line.map((part) => {
    if (part.type === "text") return part.text;
    const key = keys[index];
    const placement = placements[index++];
    const { icon } = part;
    return key &&
      placement?.iconId === icon.iconId &&
      (icon.naming === "unverified" || (icon.naming !== "decor" && icon.key === key))
      ? `{${key}}`
      : "{unexpected}";
  });
  return index === placements.length && compact(actual.join("")) === expected;
}

/** 核心 FRONT p1、p4、p10 的头部、数字行与效果栏。 */
export function attachCoreMonsterAttacks(
  card: NormalizedMonsterMediumCard,
  raw: RawCard,
): NormalizedMonsterMediumCard {
  const entries = CORE_MONSTER_ATTACKS.filter(({ id }) => id === card.id);
  if (!entries.length) return card;
  const fail = (slot: number) => {
    throw new Error(`核心普通怪物技能卡面漂移：${card.id} / ${slot}`);
  };
  if (
    !("skills" in card) ||
    card.name !== entries[0]!.name ||
    card.level !== 1 ||
    raw.id !== card.id ||
    raw.faces.front.page !== Number(card.id.slice(-3)) ||
    raw.faces.front.file !==
      "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_monsters_medium_FRONT.pdf" ||
    entries.some(({ slot }) => card.skills.filter((skill) => skill.slot === slot).length !== 1)
  )
    return fail(entries[0]!.slot);
  const front = new Set(
    raw.faces.front.icons.filter((item) => !item.decor).map(({ iconId }) => iconId),
  );
  const matches = (icon: Extract<Segment, { type: "icon" }> | undefined, key: string) =>
    icon !== undefined &&
    front.has(icon.icon.iconId) &&
    (icon.icon.naming === "unverified" || (icon.icon.naming !== "decor" && icon.icon.key === key));
  return {
    ...card,
    skills: card.skills.map((skill) => {
      const entry = entries.find(({ slot }) => slot === skill.slot);
      if (!entry) return skill;
      const { attack, printEffect } = entry;
      const plan = coreMonsterEffectPlan(entry);
      const [header = [], numbers = [], ...effectLines] = skill.lines;
      const expectedEffect = plan?.signatures[0];
      const placements = printEffect
        ? raw.faces.front.icons
            .filter(({ decor, bbox: [, top, , bottom] }) => {
              const center = (top + bottom) / 2;
              return !decor && center >= printEffect.y[0] && center <= printEffect.y[1];
            })
            .sort((a, b) => a.bbox[0] - b.bbox[0])
        : [];
      const [badge, range, ...targets] = header
        .filter(isIcon)
        .filter(({ icon }) => icon.key !== "target_plate");
      const headerText = compact(
        header.map((part) => (part.type === "text" ? part.text : "")).join(""),
      );
      const [crit, acc, rangeNumber] = skill.unlabeled_numbers;
      const [critLabel, accLabel] = skill.printed_labels;
      const [criticalDamage, normalDamage] = numbers.filter(isIcon);
      const numberText = compact(
        numbers.map((part) => (part.type === "text" ? part.text : "{damage}")).join(""),
      );
      if (
        skill.name !== entry.skill ||
        skill.target !== attack.target ||
        skill.effect_lines.length !== (expectedEffect ? 1 : 0) ||
        effectLines.length !== skill.effect_lines.length ||
        (expectedEffect &&
          (!matchesEffectLine(effectLines[0]!, expectedEffect, placements) ||
            !matchesEffectLine(skill.effect_lines[0]!, expectedEffect, placements))) ||
        headerText !== compact(`${entry.slot} ${entry.skill} ${attack.target} ${attack.range}`) ||
        !matches(badge, "skill_number") ||
        !matches(range, "range") ||
        targets.length !== attack.targets ||
        targets.some((icon) => !matches(icon, "target_hero")) ||
        !matches(criticalDamage, "damage") ||
        !matches(normalDamage, "damage") ||
        numberText !==
          `Crit${attack.crit}{damage}${attack.criticalDamage}Acc${attack.acc}{damage}${attack.damage}` ||
        skill.printed_labels.length !== 2 ||
        critLabel?.label !== "Crit" ||
        critLabel.value !== attack.crit ||
        accLabel?.label !== "Acc" ||
        accLabel.value !== attack.acc ||
        skill.unlabeled_numbers.length !== 3 ||
        crit?.anchor.type !== "printed_label" ||
        crit.anchor.label !== "Crit" ||
        crit.numeric !== attack.criticalDamage ||
        acc?.anchor.type !== "printed_label" ||
        acc.anchor.label !== "Acc" ||
        acc.numeric !== attack.damage ||
        rangeNumber?.anchor.type !== "beside_icon" ||
        rangeNumber.numeric !== attack.range ||
        rangeNumber.anchor.inside_icon !== null ||
        rangeNumber.anchor.left_icon?.iconId !== range?.icon.iconId
      )
        return fail(entry.slot);
      // 保留旧版目录中独立的压力／条件伤害字段，供旧存档严格比较。
      const stress = plan?.effects.find((effect) => effect.type === "stress");
      const bonus = plan?.effects.find((effect) => effect.type === "damageBonus");
      return {
        ...skill,
        rules: {
          ...skill.rules,
          ...(stress && {
            target: {
              ...skill.rules?.target,
              stress: { lineIndex: 0, amount: stress.amount, source: "print_front" },
            },
          }),
          ...(bonus && {
            damage: {
              lineIndex: 0,
              amount: bonus.amount,
              condition: "marked" as const,
              source: "print_front" as const,
            },
          }),
          ...(plan && { effects: plan }),
          coreAttack: attack,
        },
      };
    }),
  };
}
