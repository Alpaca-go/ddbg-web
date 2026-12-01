import type { RawCard } from "../../../shared/card-normalization";
import type { IconLookup } from "../../../shared/icons";
import type { NormalizedMonsterLargeCard } from "../../../shared/schema";
import {
  BURN_THE_HERETIC,
  isPyreCard,
  PYRE_DODGE,
  PYRE_IMMUNITIES,
  PYRE_SHUFFLE_IMMUNE,
} from "./pyre";

export function verifyPyrePrint(
  card: NormalizedMonsterLargeCard,
  raw: RawCard,
  lookup: IconLookup,
): NormalizedMonsterLargeCard {
  if (!isPyreCard(card.id)) return card;
  const front = raw.faces.front;
  const heading = front.lines.findIndex(({ text }) => /Resistances\s+Immunities/.test(text));
  const rows = front.lines.slice(heading + 1, heading + 3);
  const printed = rows.map(({ text }) =>
    Array.from(text.matchAll(/\{icon:([a-f0-9]{10})\}/g), ([, id]) => lookup.resolve(id!)),
  );
  const expected = [...PYRE_IMMUNITIES, "shuffle"];
  const icons = printed.flat();
  if (
    raw.id !== card.id ||
    front.page !== card.pages[0] ||
    heading < 0 ||
    printed[0]?.length !== 3 ||
    printed[1]?.length !== 2 ||
    icons.some(
      (icon, index) =>
        !front.icons.some((entry) => entry.iconId === icon.iconId && !entry.decor) ||
        (!["confirmed", "confirmed_rulebook"].includes(icon.naming)
          ? icon.naming !== "unverified"
          : icon.key !== expected[index] && icon.key !== `${expected[index]}_resist`),
    )
  )
    throw new Error(`${card.id} Pyre 免疫栏卡面漂移`);
  const rule = BURN_THE_HERETIC;
  const skill = card.skills[0];
  const signature = skill?.effect_lines.map((line) =>
    line
      .map((segment) => (segment.type === "text" ? segment.text : `{${segment.icon.key}}`))
      .join("")
      .replace(/\s+/g, ""),
  );
  const dodges = card.header_unlabeled_numbers.filter(
    ({ anchor }) => anchor.type === "beside_icon" && anchor.inside_icon?.key === "dodge",
  );
  const ranges = skill?.unlabeled_numbers.filter(
    ({ anchor }) =>
      anchor.type === "beside_icon" &&
      anchor.left_icon?.key === "range" &&
      anchor.inside_icon === null,
  );
  if (
    card.verification.unverified ||
    dodges.length !== 1 ||
    dodges[0]?.numeric !== PYRE_DODGE ||
    card.skills.length !== 1 ||
    skill?.slot !== rule.slot ||
    skill.name !== rule.name ||
    skill.target !== rule.target ||
    skill.printed_labels.length !== 0 ||
    ranges?.length !== 1 ||
    ranges[0]?.numeric !== rule.range ||
    skill.lines
      .flat()
      .filter((segment) => segment.type === "icon" && segment.icon.key === "target_hero").length !==
      rule.heroTargets ||
    signature?.length !== 1 ||
    signature[0] !== `{damage}${rule.damage}`
  )
    throw new Error(card.id + " Pyre 射程、伤害或 Dodge 卡面漂移");
  return {
    ...card,
    dodge: PYRE_DODGE,
    rules: {
      ...card.rules,
      resistances: [],
      immunities: [...PYRE_IMMUNITIES],
      shuffleResist: false,
      shuffleImmune: PYRE_SHUFFLE_IMMUNE,
    },
  };
}
