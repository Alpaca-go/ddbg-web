import { CORE_MONSTER_ATTACKS } from "./core-monster-attacks";
import type { RawCard } from "../../shared/card-normalization";
import type { NormalizedMonsterMediumCard, Segment } from "../../shared/schema";

const compact = (text: string) => text.replace(/\s+/g, "");
const isIcon = (part: Segment): part is Extract<Segment, { type: "icon" }> => part.type === "icon";

/** 核心 FRONT p1、p4、p10 的头部与数字行。目标文字底板是装饰。 */
export function attachCoreMonsterAttacks(
  card: NormalizedMonsterMediumCard,
  raw: RawCard,
): NormalizedMonsterMediumCard {
  const entry = CORE_MONSTER_ATTACKS.find(({ id }) => id === card.id);
  if (!entry) return card;
  const fail = () => {
    throw new Error(`核心普通怪物技能卡面漂移：${entry.id} / ${entry.slot}`);
  };
  if (
    !("skills" in card) ||
    card.name !== entry.name ||
    card.level !== 1 ||
    raw.id !== card.id ||
    raw.faces.front.page !== Number(entry.id.slice(-3)) ||
    raw.faces.front.file !==
      "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_monsters_medium_FRONT.pdf" ||
    card.skills.filter((skill) => skill.slot === entry.slot).length !== 1
  )
    return fail();
  const front = new Set(
    raw.faces.front.icons.filter((item) => !item.decor).map(({ iconId }) => iconId),
  );
  const { attack } = entry;
  const matches = (icon: Extract<Segment, { type: "icon" }> | undefined, key: string) =>
    icon !== undefined &&
    front.has(icon.icon.iconId) &&
    (icon.icon.naming === "unverified" || (icon.icon.naming !== "decor" && icon.icon.key === key));
  return {
    ...card,
    skills: card.skills.map((skill) => {
      if (skill.slot !== entry.slot) return skill;
      const [header = [], numbers = []] = skill.lines;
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
        skill.effect_lines.length !== 0 ||
        skill.lines.length !== 2 ||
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
        return fail();
      return { ...skill, rules: { ...skill.rules, coreAttack: attack } };
    }),
  };
}
