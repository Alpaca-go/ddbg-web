import { controlSchema } from "../../shared/effects";
import type { NormalizedHeroSkillCard } from "../../shared/schema";
import { HERO_ANNOTATIONS } from "./annotations";
import { statsEffect } from "./annotations/effect-kind";
import { lineSignature } from "./annotations/shared";
import type { ControlEntry } from "./annotations/types";

const STANCES = ["support", "ranged", "defensive", "aggressive"] as const;
const SELF = "{self_effects}Self";
const TARGET = "{target_effects}";

function attachControl(
  card: NormalizedHeroSkillCard,
  review: Omit<ControlEntry, "id" | "name">,
): NormalizedHeroSkillCard {
  const { choiceDistance, ...base } = review;
  const rules = card.rules;
  const ranges = card.unlabeled_numbers.filter(
    ({ anchor }) =>
      anchor.type === "beside_icon" &&
      anchor.left_icon?.key === "range" &&
      anchor.inside_icon === null,
  );
  const range = ranges[0];
  const validRange =
    ranges.length === 1 &&
    (base.rangeMinimum === undefined
      ? !rules?.range && range?.numeric === base.range
      : rules?.range?.min === base.rangeMinimum &&
        rules.range.max === base.range &&
        range?.numeric === null &&
        range.text === `${base.rangeMinimum}-${base.range}`);
  const labels = new Map(card.printed_labels.map(({ label, value }) => [label, value]));
  const expectedStances = STANCES.filter((stance) => base.stances.includes(stance)).map(
    (stance) => `stance_${stance}`,
  );
  if (
    card.verification.unverified ||
    !validRange ||
    rules?.targets?.monster !== base.monsterTargets ||
    rules.targets.hero !== 0 ||
    rules.targets.heroOrMonster !== 0 ||
    rules.effect !== undefined ||
    statsEffect(card) !== null ||
    card.printed_labels.length !== (base.critical ? 2 : 1) ||
    labels.get("Acc") !== base.hit.threshold ||
    (base.critical ? labels.get("Crit") !== base.critical.threshold : labels.has("Crit")) ||
    card.top_row_icons
      .filter((icon) => !("artIgnore" in icon && icon.artIgnore))
      .map(({ key }) => key)
      .join() !== expectedStances.join()
  )
    throw new Error(card.id + " 控制技能准入与已核卡面不符");

  const effects = rules.statuses ?? [];
  const expected = new Map<number, string>();
  for (const { lineIndex, scopeLineIndex, scope, kind, amount, duration } of effects) {
    const prefix = scopeLineIndex !== undefined ? "" : scope === "self" ? SELF : TARGET;
    expected.set(
      lineIndex,
      (expected.get(lineIndex) ?? prefix) + `${amount ?? ""}{${kind}}${duration}t`,
    );
  }
  const shuffles = rules.shuffle ?? [];
  const [shuffle] = shuffles;
  let selfShuffle: { direction: "pull"; distance: number } | undefined;
  let requiredForStatus: true | undefined;
  if (choiceDistance !== undefined) {
    const inherited = effects.find(({ scopeLineIndex }) => scopeLineIndex !== undefined);
    if (inherited) {
      if (
        inherited.scope !== "target" ||
        shuffles.length !== 1 ||
        shuffle?.scope !== "target" ||
        shuffle.lineIndex !== inherited.scopeLineIndex ||
        shuffle.text !== `Push ${choiceDistance} or Pull ${choiceDistance}`
      )
        throw new Error(card.id + " 目标位移续行与已核注解不符");
      expected.set(
        shuffle.lineIndex,
        `${TARGET}{shuffle}Push${choiceDistance}orPull${choiceDistance}`,
      );
    } else {
      const status = effects[0];
      if (!status || status.scope !== "target" || shuffles.length)
        throw new Error(card.id + " 目标位移与已核状态行不符");
      const line = expected.get(status.lineIndex);
      expected.set(
        status.lineIndex,
        `${line}{shuffle}Push${choiceDistance}or{shuffle}Pull${choiceDistance}`,
      );
      requiredForStatus = true;
    }
  } else if (shuffle) {
    const move = /^Pull ([1-9]\d*)$/.exec(shuffle.text);
    const line = expected.get(shuffle.lineIndex);
    if (shuffles.length !== 1 || shuffle.scope !== "self" || !line?.startsWith(SELF) || !move)
      throw new Error(card.id + " 自身位移与已核状态行不符");
    selfShuffle = { direction: "pull", distance: Number(move[1]) };
    expected.set(shuffle.lineIndex, line + `{shuffle}Pull${move[1]}`);
  }

  if (
    card.effect_lines.length !== expected.size ||
    card.effect_lines.some(
      (line, index) =>
        lineSignature(line).replace(/[\s,]+/g, "") !== expected.get(index) ||
        line.some(
          (part) =>
            part.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(part.icon.naming),
        ),
    )
  )
    throw new Error(card.id + " 控制技能效果行与已核注解不符");

  const statusRules = (scope: "self" | "target") =>
    effects
      .filter((effect) => effect.scope === scope)
      .map(({ kind, duration, amount }) => ({
        kind,
        duration,
        ...(amount === undefined ? {} : { amount }),
      }));
  const onUse = statusRules("self");
  const control = controlSchema.parse({
    ...base,
    onHit: statusRules("target"),
    ...(onUse.length ? { onUse } : {}),
    ...(selfShuffle ? { selfShuffle } : {}),
    ...(choiceDistance === undefined
      ? {}
      : {
          targetShuffleChoice: {
            distance: choiceDistance,
            ...(requiredForStatus ? { requiredForStatus } : {}),
          },
        }),
  });
  return { ...card, rules: { ...rules, control } };
}

export function applyHeroControl(
  cards: readonly NormalizedHeroSkillCard[],
): NormalizedHeroSkillCard[] {
  const byId = new Map(cards.map((card) => [card.id, card]));
  if (byId.size !== cards.length) throw new Error("技能目录存在重复 ID");
  const reviewed = new Map<string, Omit<ControlEntry, "id" | "name">>();
  for (const { hero, entries } of HERO_ANNOTATIONS) {
    for (const { id, name, ...review } of entries.control ?? []) {
      const card = byId.get(id);
      if (card?.hero !== hero || card.name !== name || reviewed.has(id))
        throw new Error(`${id} 控制技能归属不符、缺卡或重复`);
      reviewed.set(id, review);
    }
  }
  return cards.map((card) => {
    const review = reviewed.get(card.id);
    return review ? attachControl(card, review) : card;
  });
}
