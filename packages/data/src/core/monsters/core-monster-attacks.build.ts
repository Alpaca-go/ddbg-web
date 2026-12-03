import { HEART_OF_DARKNESS } from "../bosses/final/heart-of-darkness";
import { GESTATING_HEART } from "../bosses/final/gestating-heart";
import {
  ANCESTOR_FIRST_FORM,
  ANCESTOR_FIRST_FORM_SKILLS,
  ANCESTOR_SECOND_FORM,
  REFLECTION_REPRINTS,
  TIME_HEALS_ALL,
} from "../bosses/ancestor/ancestor";
import { SHUFFLING_HORROR } from "../bosses/shuffling-horror/shuffling-horror";
import {
  MAMMOTH_CYST,
  REVIVIFY_SLOT,
  TELEPORT_SLOT,
  WHITE_CELL_STALK,
} from "../bosses/mammoth-cyst/mammoth-cyst";
import { TEMPLARS, hasTemplarPitToss } from "../bosses/templars/templars";
import { FANATIC_COMBAT } from "../bosses/fanatic/fanatic";
import { COLLECTOR_HEADERS } from "../bosses/collector/collector";
import { CORE_MONSTER_ATTACKS } from "./core-monster-attacks";
import { PROPHET_COMBAT } from "../bosses/prophet/prophet";
import { NECROMANCER_COMBAT } from "../bosses/necromancer/necromancer";
import { CORE_MONSTER_NO_ACC, coreMonsterNoAccPrint } from "./core-monster-no-acc";
import type { RawCard } from "../../shared/card-normalization";
import { finishVerification } from "../../shared/icons";
import { monsterEffectLines } from "../../shared/monsters/monster-effect-line";
import type {
  NormalizedMonsterLargeCard,
  NormalizedMonsterMediumCard,
  Segment,
} from "../../shared/schema";

const compact = (text: string) => text.replace(/\s+/g, "");
type IconSegment = Extract<Segment, { type: "icon" }>;
const isIcon = (part: Segment): part is IconSegment => part.type === "icon";

function projectEffectSignatures(
  lines: readonly (readonly Segment[])[],
  expected: string,
  matches: (part: IconSegment, key: string) => boolean,
  shuffleResistVariant = false,
  splitHealGlyph = false,
): string[] | undefined {
  if (lines.some((line) => !line.length)) return;
  const keys = Array.from(expected.matchAll(/\{([^}]+)\}/g), (match) => match[1]);
  let index = 0;
  const signatures = lines.map((line) =>
    compact(
      line
        .map((part) => {
          if (part.type === "text") return part.text;
          if (part.icon.key === "self_plate") return "{self_plate}";
          // 绿色治疗图样在这些卡的 PDF 文本中可能拆成两段。
          if (
            splitHealGlyph &&
            keys[index - 1] === "heal" &&
            keys[index] !== "heal" &&
            part.icon.key === "heal"
          )
            return matches(part, "heal") ? "{heal}" : "{unexpected}";
          const key = keys[index++];
          const printed =
            shuffleResistVariant && key === "shuffle" && part.icon.key === "shuffle_resist"
              ? "shuffle_resist"
              : key;
          return printed && matches(part, printed) ? `{${printed}}` : "{unexpected}";
        })
        .join(""),
    ),
  );
  const combined = signatures.join("").replaceAll("{self_plate}", "");
  let comparable = shuffleResistVariant
    ? combined.replaceAll("{shuffle_resist}", "{shuffle}")
    : combined;
  if (splitHealGlyph)
    comparable = comparable.replace(/\{heal\}(?:\{heal\})?(\d+)(?:\{heal\})?/g, "{heal}$1");
  return comparable === expected ? signatures : undefined;
}

/** 核对提取器已分好的技能头部、数字行与效果栏。 */
export function attachCoreMonsterAttacks<
  T extends NormalizedMonsterMediumCard | NormalizedMonsterLargeCard,
>(card: T, raw: RawCard): T {
  const entries = [...CORE_MONSTER_ATTACKS, ...CORE_MONSTER_NO_ACC].filter(
    ({ id }) => id === card.id,
  );
  if (!entries.length) return card;
  const fail = (slot: number) => {
    throw new Error(`核心怪物技能卡面漂移：${card.id} / ${slot}`);
  };
  const reprint = Object.hasOwn(REFLECTION_REPRINTS, card.id);
  const printFile = reprint
    ? "00_ADD_014_CORE/DD_EN_COREBOX_CARDS_70_120_monsters_medium_FRONT_ADD.pdf"
    : card.id.startsWith("monster_large:")
      ? "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_140x140_monster_large_FRONT.pdf"
      : "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_monsters_medium_FRONT.pdf";
  if (
    !("skills" in card) ||
    card.name !== entries[0]!.name ||
    entries.some(({ level }) => card.level !== (level ?? 1)) ||
    raw.id !== card.id ||
    raw.faces.front.page !== card.pages[0] ||
    raw.faces.front.file !== printFile ||
    entries.some(({ slot }) => card.skills.filter((skill) => skill.slot === slot).length !== 1)
  )
    return fail(entries[0]!.slot);
  const front = new Map<string, number>();
  for (const { iconId, decor } of raw.faces.front.icons) {
    if (!decor) front.set(iconId, (front.get(iconId) ?? 0) + 1);
  }
  const approvedOccurrences = new Map<string, number>();
  const matches = (part: IconSegment | undefined, key: string) => {
    if (!part || !front.has(part.icon.iconId)) return false;
    const { iconId, naming } = part.icon;
    if (naming !== "unverified") return naming !== "decor" && part.icon.key === key;
    approvedOccurrences.set(iconId, (approvedOccurrences.get(iconId) ?? 0) + 1);
    return true;
  };
  const collector = COLLECTOR_HEADERS.find(({ id }) => id === card.id);
  const boss =
    collector ??
    [ANCESTOR_FIRST_FORM, ANCESTOR_SECOND_FORM, GESTATING_HEART, HEART_OF_DARKNESS].find(
      ({ cardId }) => cardId === card.id,
    ) ??
    [MAMMOTH_CYST, WHITE_CELL_STALK].find(({ id }) => id === card.id) ??
    (SHUFFLING_HORROR.id === card.id ? SHUFFLING_HORROR : undefined) ??
    Object.values(TEMPLARS).find(({ id }) => id === card.id) ??
    FANATIC_COMBAT.find(({ id }) => id === card.id) ??
    PROPHET_COMBAT.find(({ id }) => id === card.id) ??
    Object.values(NECROMANCER_COMBAT).find(({ cardId }) => cardId === card.id);
  if (boss) {
    const dodgeNumbers = card.header_unlabeled_numbers.filter(
      ({ numeric, anchor }) =>
        anchor.type === "beside_icon" &&
        anchor.inside_icon &&
        (anchor.inside_icon.key === "dodge" ||
          (anchor.inside_icon.naming === "unverified" && numeric === boss.dodge)),
    );
    const dodge = dodgeNumbers[0];
    if (
      dodgeNumbers.length !== 1 ||
      dodge?.numeric !== boss.dodge ||
      dodge.anchor.type !== "beside_icon" ||
      !dodge.anchor.inside_icon ||
      !matches({ type: "icon", icon: dodge.anchor.inside_icon }, "dodge")
    )
      throw new Error(`核心 Boss Dodge 卡面漂移：${card.id}`);
  }
  const result = {
    ...card,
    ...(boss && { dodge: boss.dodge }),
    skills: card.skills.map((skill) => {
      const entry = entries.find(({ slot }) => slot === skill.slot);
      if (!entry) return skill;
      if (skill.name !== entry.skill) return fail(entry.slot);
      if ("rule" in entry) {
        const { rule, effects } = entry;
        const [header = [], ...effectLines] = skill.lines;
        const signature = coreMonsterNoAccPrint(entry);
        const signatures = projectEffectSignatures(
          effectLines,
          signature,
          matches,
          false,
          Boolean(collector) || entry === TIME_HEALS_ALL,
        );
        const [badge, range, ...targets] = header
          .filter(isIcon)
          .filter(({ icon }) => icon.naming !== "decor" && icon.key !== "target_plate");
        const text = compact(
          header.map((part) => (part.type === "text" ? part.text : "")).join(""),
        );
        const start = compact(`${entry.slot}${entry.skill}`);
        const number = skill.unlabeled_numbers[0];
        const revivify = entry.id === MAMMOTH_CYST.id && entry.slot === REVIVIFY_SLOT;
        const selfRangeIcon = entry.id === "monster_medium:p069" || revivify;
        if (
          skill.target !== rule.target ||
          skill.printed_labels.length !== 0 ||
          !matches(badge, "skill_number") ||
          effectLines.length !== 1 ||
          JSON.stringify(effectLines) !== JSON.stringify(skill.effect_lines) ||
          !signatures ||
          (rule.side === "summon"
            ? text !== start ||
              range !== undefined ||
              targets.length !== 0 ||
              skill.unlabeled_numbers.length !== 0
            : rule.side === "self"
              ? text !== start + rule.target + (revivify ? rule.target : "") ||
                (range !== undefined && !(selfRangeIcon && matches(range, "range"))) ||
                targets.length !== 0 ||
                skill.unlabeled_numbers.length !== 0
              : (text !== start + rule.target.replace(/\s/g, "") + rule.range &&
                  text !== start + rule.range + rule.target.replace(/\s/g, "")) ||
                !matches(range, "range") ||
                targets.length !== (rule.side === "hero" ? rule.targets : 1) ||
                targets.some(
                  (icon) => !matches(icon, rule.side === "hero" ? "target_hero" : "target_monster"),
                ) ||
                skill.unlabeled_numbers.length !== 1 ||
                number?.numeric !== rule.range ||
                number.anchor.type !== "beside_icon" ||
                number.anchor.inside_icon !== null ||
                number.anchor.left_icon?.iconId !== range?.icon.iconId)
        )
          return fail(entry.slot);
        return {
          ...skill,
          rules: {
            ...skill.rules,
            ...(effects && {
              effects: { source: "print_front" as const, effects, signatures },
            }),
            coreNoAcc: rule,
          },
        };
      }
      const { attack, effects } = entry;
      const ancestorReplication = entry.id === ANCESTOR_FIRST_FORM.cardId;
      const perfectReplication =
        ancestorReplication && entry.slot === ANCESTOR_FIRST_FORM_SKILLS.perfectReplication.slot;
      // 转录把属性栏的两个免疫图标附在第一招前面。
      const lines = perfectReplication ? skill.lines.slice(1) : skill.lines;
      const [header = [], numbers = [], ...effectLines] = lines;
      const effectLinesFromRules = effects
        ? monsterEffectLines(effects, `${entry.id} / ${entry.slot}`)
        : [];
      if (entry.summonName) {
        const target = "{target_effects}";
        const summon = `${target}{summon}${compact(entry.summonName)}`;
        if (effectLinesFromRules[1]?.startsWith(target))
          effectLinesFromRules[1] = effectLinesFromRules[1].replace(target, summon);
        else effectLinesFromRules.push(summon);
      }
      let expectedEffects = effectLinesFromRules.join("");
      if (perfectReplication)
        expectedEffects = `{target_effects}{light}${ANCESTOR_FIRST_FORM_SKILLS.perfectReplication.lightDelta},{summon}PerfectReflection`;
      else if (ancestorReplication) expectedEffects += ",{summon}ImperfectReflection";
      if (entry.id === WHITE_CELL_STALK.id && entry.slot === TELEPORT_SLOT)
        expectedEffects += ",Teleport";
      if (hasTemplarPitToss(attack)) expectedEffects += ",PitToss";
      if ("shufflingHorrorEffect" in attack) {
        if (attack.shufflingHorrorEffect === "rearrangeHeroStances")
          expectedEffects = "{target_effects}RearrangeHeroStances";
        if (attack.shufflingHorrorEffect === "summonMissingSupports")
          expectedEffects += ",{summon}";
      }
      const signatures = projectEffectSignatures(
        effectLines,
        expectedEffects,
        matches,
        entry.id === "monster_medium:p066" && entry.slot === 3,
        Boolean(collector),
      );
      const [badge, range, ...targets] = header
        .filter(isIcon)
        .filter(({ icon }) => icon.naming !== "decor" && icon.key !== "target_plate");
      const headerText = compact(
        header.map((part) => (part.type === "text" ? part.text : "")).join(""),
      );
      const headerStart = compact(`${entry.slot} ${entry.skill}`);
      const rangeInterval =
        attack.target !== "Special" && attack.rangeMinimum !== undefined
          ? { min: attack.rangeMinimum, max: attack.range, source: "print_front" as const }
          : undefined;
      const rangeText = rangeInterval
        ? `${rangeInterval.min}-${rangeInterval.max}`
        : "range" in attack
          ? String(attack.range)
          : "";
      const validTargetHeader =
        attack.target === "Special"
          ? headerText === headerStart + attack.target && !range && targets.length === 0
          : (headerText === headerStart + compact(`${attack.target}${rangeText}`) ||
              headerText === headerStart + compact(`${rangeText}${attack.target}`)) &&
            matches(range, "range") &&
            targets.length === attack.targets &&
            targets.every((icon) => matches(icon, "target_hero"));
      const [crit, acc] = skill.unlabeled_numbers;
      const rangeNumber = skill.unlabeled_numbers.at(-1);
      const [critLabel, accLabel] = skill.printed_labels;
      const [criticalDamage, normalDamage] = numbers.filter(isIcon);
      const numberText = compact(
        numbers.map((part) => (part.type === "text" ? part.text : "{damage}")).join(""),
      );
      const validNumbers =
        "crit" in attack
          ? matches(criticalDamage, "damage") &&
            matches(normalDamage, "damage") &&
            numberText ===
              `Crit${attack.crit}{damage}${attack.criticalDamage}Acc${attack.acc}{damage}${attack.damage}` &&
            skill.printed_labels.length === 2 &&
            critLabel?.label === "Crit" &&
            critLabel.value === attack.crit &&
            accLabel?.label === "Acc" &&
            accLabel.value === attack.acc &&
            skill.unlabeled_numbers.length === (attack.target === "Special" ? 2 : 3) &&
            crit?.anchor.type === "printed_label" &&
            crit.anchor.label === "Crit" &&
            crit.numeric === attack.criticalDamage &&
            acc?.anchor.type === "printed_label" &&
            acc.anchor.label === "Acc" &&
            acc.numeric === attack.damage
          : numberText === `Acc${attack.acc}` &&
            skill.printed_labels.length === 1 &&
            critLabel?.label === "Acc" &&
            critLabel.value === attack.acc &&
            skill.unlabeled_numbers.length === 1;
      if (
        skill.target !== attack.target ||
        !signatures ||
        JSON.stringify(effectLines) !== JSON.stringify(skill.effect_lines) ||
        !validTargetHeader ||
        !matches(badge, "skill_number") ||
        !validNumbers ||
        (attack.target !== "Special" &&
          (rangeNumber?.anchor.type !== "beside_icon" ||
            (rangeInterval
              ? rangeNumber.numeric !== null || rangeNumber.text !== rangeText
              : rangeNumber.numeric !== attack.range) ||
            rangeNumber.anchor.inside_icon !== null ||
            rangeNumber.anchor.left_icon?.iconId !== range?.icon.iconId))
      )
        return fail(entry.slot);
      // 保留旧版目录中独立的压力／条件伤害字段，供旧存档严格比较。
      const legacyEffects = entry.legacyEffectProjection ? effects : undefined;
      const stress = legacyEffects?.find((effect) => effect.type === "stress");
      const bonus = legacyEffects?.find((effect) => effect.type === "damageBonus");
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
          ...(rangeInterval && { range: rangeInterval }),
          ...(effects && { effects: { source: "print_front" as const, signatures, effects } }),
          coreAttack: attack,
        },
      };
    }),
  };
  const reasons = new Set(card.verification.reasons);
  // 同一图样若还出现在未核准位置，该位置仍需复核。
  for (const [iconId, count] of approvedOccurrences) {
    if (
      front.get(iconId) === count &&
      !card.back_icons.some((icon) => icon.iconId === iconId) &&
      !card.copy_variants.some(({ icon }) => icon.iconId === iconId)
    )
      reasons.delete(`icon:${iconId}`);
  }
  return reasons.size === card.verification.reasons.length
    ? result
    : { ...result, verification: finishVerification(reasons) };
}
