import { healSupportSchema } from "../../shared/effects";
import type { NormalizedHeroSkillCard } from "../../shared/schema";
import { HERO_ANNOTATIONS } from "./annotations";
import { ABOMINATION_PROJECTIONS } from "./annotations/abomination-projection-data";
import { lineSignature } from "./annotations/shared";
import type { HealSupportEntry } from "./annotations/types";

type ReviewedHeal = Omit<HealSupportEntry, "id" | "name">;

const compactEffect = (text: string) => text.replace(/[\s,]+/g, "");

const STANCES = ["support", "ranged", "defensive", "aggressive"] as const;
const SELF = "{self_effects}Self";
const TARGET = "{target_effects}";
const HEAL_MARKER = "{damage_or_heal_combined_marker}";
const signed = (amount: number) => (amount > 0 ? `+${amount}` : String(amount));

/** R-048：所有效果行都需要能由核准注解和目标栏逐行还原。 */
function assertHealEffectLines(card: NormalizedHeroSkillCard, review: ReviewedHeal): void {
  const rules = card.rules;
  const expected = new Map<number, string>();
  const markerAllowed = new Set<number>();
  const unmarkedRemoval = new Set<number>();
  const add = (index: number, prefix: string, effect: string) => {
    const line = expected.get(index) ?? prefix;
    if (!line.startsWith(prefix)) throw new Error(card.id + " 效果作用范围冲突（R-048）");
    expected.set(index, line + effect);
  };
  if (rules?.target?.header || rules?.target?.support)
    expected.set(0, `{range}${review.range}` + "{target_hero}".repeat(review.heroTargets));

  const selfHeal = rules?.self?.heal;
  if (selfHeal) {
    add(selfHeal.lineIndex, SELF, `{heal}${selfHeal.amount}`);
    markerAllowed.add(selfHeal.lineIndex);
  }
  const selfStress = rules?.self?.stress;
  if (selfStress) add(selfStress.lineIndex, SELF, `{stress}${signed(selfStress.amount)}`);
  const targetHeal = rules?.target?.heal;
  if (targetHeal) add(targetHeal.lineIndex, TARGET, `{heal}${targetHeal.amount}`);
  const targetStress = rules?.target?.stress;
  if (targetStress) add(targetStress.lineIndex, TARGET, `{stress}${signed(targetStress.amount)}`);
  const support = rules?.target?.support;
  if (support)
    add(
      support.lineIndex,
      TARGET,
      `${HEAL_MARKER}{heal}${support.heal}{stress}${signed(support.stress)}` +
        (support.light === undefined ? "" : `{light}${signed(support.light)}`),
    );
  for (const effect of rules?.statuses ?? [])
    add(
      effect.lineIndex,
      effect.scope === "self" ? SELF : TARGET,
      `${effect.amount ?? ""}{${effect.kind}}${effect.duration}t`,
    );
  for (const removal of rules?.removal ?? []) {
    add(removal.lineIndex, removal.scope === "self" ? SELF : TARGET, "Remove{bleed}{blight}");
    unmarkedRemoval.add(removal.lineIndex);
  }
  if (
    card.effect_lines.length !== expected.size ||
    card.effect_lines.some((line, index) => {
      const actual = compactEffect(lineSignature(line));
      const wanted = expected.get(index);
      if (actual === wanted) return false;
      if (markerAllowed.has(index) && wanted?.replace("{heal}", `${HEAL_MARKER}{heal}`) === actual)
        return false;
      return !unmarkedRemoval.has(index) || actual !== "Remove{bleed}{blight}";
    })
  )
    throw new Error(card.id + " 治疗减压效果行与已核注解不符（R-048）");
}

function hasRangeSelf(card: NormalizedHeroSkillCard): boolean {
  const isSelf = (line: NormalizedHeroSkillCard["stats_line"]) =>
    !!line &&
    compactEffect(lineSignature(line)).startsWith("{range}Self") &&
    line.every(
      (part) =>
        part.type === "text" ||
        part.icon.naming === "confirmed" ||
        part.icon.naming === "confirmed_rulebook",
    );
  if (isSelf(card.stats_line)) return true;
  return card.effect_lines.some((line) => isSelf(line));
}

function attachHealSupport(
  card: NormalizedHeroSkillCard,
  review: ReviewedHeal,
): NormalizedHeroSkillCard {
  const projection = ABOMINATION_PROJECTIONS.find(({ id }) => id === card.id);
  if (projection && (projection.name !== card.name || projection.level !== card.level))
    throw new Error(card.id + " 憎恶形态注解身份不符（R-212）");
  const labels = new Map(card.printed_labels.map(({ label, value }) => [label, value]));
  const number = (label: string) =>
    card.unlabeled_numbers.find(
      (entry) => entry.anchor.type === "printed_label" && entry.anchor.label === label,
    )?.numeric;
  const ranges = card.unlabeled_numbers.filter(
    ({ anchor }) =>
      anchor.type === "beside_icon" &&
      anchor.left_icon?.key === "range" &&
      anchor.inside_icon === null,
  );
  const [range] = ranges;
  const interval = card.rules?.range;
  const validRange = review.selfRange
    ? hasRangeSelf(card)
    : review.rangeMinimum === undefined
      ? ranges.length === 1 && !interval && range?.numeric === review.range
      : interval?.min === review.rangeMinimum &&
        interval.max === review.range &&
        range?.numeric === null &&
        range.text === `${review.rangeMinimum}-${review.range}`;
  const printedStances = STANCES.map(
    (stance) => "stance_" + stance + (review.stances.includes(stance) ? "_lit" : "_unlit"),
  );
  const topKeys = card.top_row_icons
    .filter(({ key }) => key !== "text_plate")
    .map(({ key }) => key);
  const selfHeal = card.rules?.self?.heal;
  const selfStress = card.rules?.self?.stress;
  const pairedSelf = Boolean(selfHeal && selfStress);
  const support = card.rules?.target?.support;
  const targetHealRule = card.rules?.target?.heal;
  const targetStressRule = card.rules?.target?.stress;
  const effects = card.rules?.statuses ?? [];
  const statusRules = (scope: "self" | "target") =>
    effects
      .filter((effect) => effect.scope === scope)
      .map(({ kind, amount, duration }) => ({
        kind,
        duration,
        ...(amount === undefined ? {} : { amount }),
      }));
  const onHit = statusRules("target");
  const onUse = statusRules("self");
  const removal = (card.rules?.removal ?? []).map(({ scope, kinds }) => ({ scope, kinds }));
  const namedIcon = (part: { type: string; icon?: { naming: string } }) =>
    part.type === "text" ||
    part.icon?.naming === "confirmed" ||
    part.icon?.naming === "confirmed_rulebook";
  const hasCombined =
    card.stats_line?.some(
      (part) => part.type === "icon" && part.icon.key === "damage_or_heal_combined_marker",
    ) ||
    card.effect_lines.some((line) =>
      line.some(
        (part) => part.type === "icon" && part.icon.key === "damage_or_heal_combined_marker",
      ),
    );
  if (
    card.verification.unverified ||
    !validRange ||
    (review.selfRange
      ? card.rules?.targets?.monster !== 0 && card.rules?.targets !== undefined
      : false) ||
    (!review.selfRange &&
      card.rules?.targets !== undefined &&
      (card.rules.targets.hero !== review.heroTargets ||
        card.rules.targets.monster !== 0 ||
        card.rules.targets.heroOrMonster !== 0)) ||
    (review.effect !== undefined && card.rules?.effect !== review.effect) ||
    (review.effect === undefined && card.rules?.effect !== undefined) ||
    (review.hit ? labels.get("Acc") !== review.hit.threshold : labels.has("Acc")) ||
    (review.critical ? labels.get("Crit") !== review.critical.threshold : labels.has("Crit")) ||
    (review.hit?.heal !== undefined ? number("Acc") !== review.hit.heal : number("Acc") != null) ||
    (review.critical?.heal !== undefined
      ? number("Crit") !== review.critical.heal
      : number("Crit") != null) ||
    topKeys.join() !== printedStances.join() ||
    card.effect_lines.some((line) => !line.every(namedIcon)) ||
    (card.stats_line !== null && !card.stats_line.every(namedIcon))
  ) {
    throw new Error(card.id + " 效果词条与已核卡面不符（R-048）");
  }
  assertHealEffectLines(card, review);
  const packed = healSupportSchema.parse({
    ...review,
    ...(projection?.front.requiredForm ? { requiredForm: projection.front.requiredForm } : {}),
    ...(pairedSelf
      ? { selfHealStress: { heal: selfHeal!.amount, stress: selfStress!.amount } }
      : {
          ...(selfHeal && isPureSelfHealLine(card.effect_lines[selfHeal.lineIndex], selfHeal.amount)
            ? { selfHeal: selfHeal.amount }
            : {}),
          ...(selfStress ? { selfStress: selfStress.amount } : {}),
        }),
    ...(support
      ? {
          targetHeal: support.heal,
          targetStress: support.stress,
          ...(support.light !== undefined ? { targetLight: support.light } : {}),
        }
      : {
          ...(targetHealRule ? { targetHeal: targetHealRule.amount } : {}),
          ...(targetStressRule ? { targetStress: targetStressRule.amount } : {}),
        }),
    ...(hasCombined ? { combinedHealMarker: true } : {}),
    ...(onHit.length ? { onHit } : {}),
    ...(onUse.length ? { onUse } : {}),
    ...(removal.length ? { removal } : {}),
  });
  return { ...card, rules: { ...card.rules, healSupport: packed } };
}

/** R-048：逐英雄规则必须唯一命中所属英雄的 canonical 卡牌。 */
export function applyHealSupport(
  cards: readonly NormalizedHeroSkillCard[],
): NormalizedHeroSkillCard[] {
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  if (cardsById.size !== cards.length) throw new Error("技能目录存在重复 ID（R-048）");
  const reviewedById = new Map<string, ReviewedHeal>();
  for (const { hero, entries } of HERO_ANNOTATIONS) {
    for (const { id, name, ...review } of entries.healSupport ?? []) {
      const card = cardsById.get(id);
      if (card?.hero !== hero || card.name !== name || reviewedById.has(id))
        throw new Error(`${id} 治疗减压注解归属不符、缺卡或重复（R-048）`);
      reviewedById.set(id, review);
    }
  }
  return cards.map((card) => {
    const review = reviewedById.get(card.id);
    return review ? attachHealSupport(card, review) : card;
  });
}
function isPureSelfHealLine(
  line:
    | readonly { type: string; text?: string; icon?: { key: string | null; naming: string } }[]
    | undefined,
  amount: number,
): boolean {
  if (!line) return false;
  let self = 0;
  let heal = 0;
  let marker = 0;
  let sawAmount = false;
  let sawSelfWord = false;
  for (const segment of line) {
    if (segment.type === "text") {
      const text = segment.text?.trim() ?? "";
      if (text === "") continue;
      if (text === "Self") {
        sawSelfWord = true;
        continue;
      }
      if (/^\d+$/.test(text) && Number(text) === amount) {
        sawAmount = true;
        continue;
      }
      return false;
    }
    const key = segment.icon?.key;
    const naming = segment.icon?.naming;
    if (naming !== "confirmed" && naming !== "confirmed_rulebook") return false;
    if (key === "self_effects") {
      self += 1;
      continue;
    }
    if (key === "heal") {
      heal += 1;
      continue;
    }
    if (key === "damage_or_heal_combined_marker") {
      marker += 1;
      continue;
    }
    return false;
  }
  return self === 1 && heal === 1 && marker <= 1 && sawAmount && sawSelfWord;
}
