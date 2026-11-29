import { specialSkillSchema } from "../../shared/effects";
import type { NormalizedHeroSkillCard } from "../../shared/schema";
import { HERO_ANNOTATIONS } from "./annotations";
import { lineSignature } from "./annotations/shared";
import type { SpecialEntry } from "./annotations/types";

type Card = NormalizedHeroSkillCard;
const verified = new Set(["confirmed", "confirmed_rulebook"]);

function attachSpecial(card: Card, entry: SpecialEntry): Card {
  const { id, name, level, ...config } = entry;
  const stances = entry.stances.map((stance) => `stance_${stance}_lit`);
  const frontStances = card.top_row_icons.filter(({ key }) => key !== "text_plate");
  const check = (condition: unknown) => {
    if (!condition) throw new Error(`${id} 特殊结算规则与已核卡面不符（R-048）`);
  };
  check(
    card.name === name &&
      card.level === level &&
      !card.verification.unverified &&
      frontStances.map(({ key }) => key).join() === stances.join() &&
      frontStances.every(({ naming }) => verified.has(naming)) &&
      card.effect_lines
        .flat()
        .every((part) => part.type === "text" || verified.has(part.icon.naming)),
  );

  const lines = card.effect_lines.map(lineSignature);
  const rules = card.rules;
  const range = card.unlabeled_numbers.filter(
    ({ anchor }) =>
      anchor.type === "beside_icon" &&
      anchor.left_icon?.key === "range" &&
      verified.has(anchor.left_icon.naming) &&
      anchor.inside_icon === null,
  );

  if (config.kind === "flare") {
    const { acc, targetIcons, hero, ...effect } = config;
    const status = rules?.statuses?.[0];
    const targets = (card.front_icons ?? []).filter(({ key }) => key === "target_hero_or_monster");
    check(
      hero === card.hero &&
        card.printed_labels.length === 1 &&
        card.printed_labels[0]?.label === "Acc" &&
        card.printed_labels[0].value === acc &&
        targets.length === targetIcons &&
        targets.every(({ naming }) => verified.has(naming)) &&
        range.length === 1 &&
        range[0]?.numeric === null &&
        range[0].text === `${effect.rangeMinimum}-${effect.range}` &&
        rules?.range?.min === effect.rangeMinimum &&
        rules.range.max === effect.range &&
        rules.rallyingFlare?.debuffDuration === effect.monsterDebuffDuration &&
        rules.rallyingFlare.cleanupSignature === lines[0] &&
        rules.rallyingFlare.monsterDebuffSignature === lines[1] &&
        lines.length === 2 &&
        rules.statuses?.length === 1 &&
        status?.scope === "target" &&
        status.lineIndex === 1 &&
        status.kind === "debuff" &&
        status.duration === effect.monsterDebuffDuration,
    );
    return {
      ...card,
      rules: {
        ...rules,
        special: specialSkillSchema.parse({
          ...effect,
          hit: { threshold: acc },
          mixedTargets: targetIcons,
        }),
      },
    };
  }
  check(card.printed_labels.length === 0 && card.stats_line === null);
  if (config.kind === "transfer") {
    const mark = config.onUse.find(({ kind }) => kind === "mark")!;
    const buff = config.onUse.find(({ kind }) => kind === "buff")!;
    check(
      JSON.stringify(lines) ===
        JSON.stringify([
          `{range} ${config.range} {target_hero}`,
          "{target_effects} Transfer all {bleed} or {blight}",
          "{stress}",
          `{self_effects} Self {mark} ${mark.duration}t, {buff} ${buff.duration}t`,
          "to the Flagellant.",
        ]) &&
        range.length === 1 &&
        range[0]?.numeric === config.range &&
        rules?.target?.header?.lineIndex === 0 &&
        rules.transfer?.lineIndex === 1 &&
        rules.transfer.signature === lines[1]?.replace(/\s+/g, "") &&
        rules.receipts?.length === 2 &&
        rules.receipts.every(
          (receipt) =>
            (receipt.lineIndex === 2 || receipt.lineIndex === 4) &&
            receipt.signature === lines[receipt.lineIndex],
        ) &&
        rules.statuses?.length === 2 &&
        rules.statuses.every(
          (status, index) =>
            status.scope === "self" &&
            status.lineIndex === 3 &&
            status.kind === config.onUse[index]?.kind &&
            status.duration === config.onUse[index]?.duration,
        ),
    );
  } else {
    const { front, back } = config;
    const frontEffects = `${front.onUseDuration}t, {heal} ${front.selfHeal}`;
    const backSkill = "back_face_skill" in card ? card.back_face_skill : undefined;
    const roman = ["I", "II", "III"][level - 1];
    check(
      JSON.stringify(lines) ===
        JSON.stringify([
          "{range} All Allies",
          "{self_effects} Self Change: Beast",
          `{target_effects} {stress} +${front.alliesStress}`,
          ...(front.selfStress === undefined
            ? [`{buff} ${frontEffects}`]
            : ["{buff}", `${frontEffects} , {stress} +${front.selfStress}`]),
        ]) &&
        backSkill?.name === "Transform to Human" &&
        backSkill.level === card.level &&
        backSkill.lines
          .flat()
          .every((part) => part.type === "text" || verified.has(part.icon.naming)) &&
        JSON.stringify(backSkill.lines.map(lineSignature)) ===
          JSON.stringify([
            stances.map((key) => `{${key}}`).join(" "),
            "{text_plate} Beast Form Only",
            "{banner_ornament}",
            "{skill_art}",
            `Transform to Human ${roman}`,
            "{banner_ornament}",
            "{range} All Allies",
            "{self_effects} Self Change: Human",
            `{target_effects} Allies: {stress} ${back.alliesStress}`,
            `{debuff} ${back.onUseDuration}t, {stress} ${back.selfStress}`,
          ]),
    );
  }
  return { ...card, rules: { ...rules, special: specialSkillSchema.parse(config) } };
}

export function applyHeroSpecial(cards: readonly Card[]): Card[] {
  const reviewed = new Map<string, SpecialEntry>();
  const byId = new Map(cards.map((card) => [card.id, card]));
  if (byId.size !== cards.length) throw new Error("技能目录存在重复 ID（R-048）");
  for (const { hero, entries } of HERO_ANNOTATIONS) {
    for (const entry of entries.special ?? []) {
      const card = byId.get(entry.id);
      if (
        !card ||
        card.hero !== (entry.kind === "transform" ? null : hero) ||
        reviewed.has(entry.id)
      )
        throw new Error(`${entry.id} 特殊技能归属不符、缺卡或重复（R-048）`);
      reviewed.set(entry.id, entry);
    }
  }
  return cards.map((card) => {
    const entry = reviewed.get(card.id);
    return entry ? attachSpecial(card, entry) : card;
  });
}
