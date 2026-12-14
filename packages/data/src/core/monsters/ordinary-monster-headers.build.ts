import type { RawCard } from "../../shared/card-normalization";
import { canonicalSemanticKey } from "../../shared/dictionary/icon-effects";
import { finishVerification } from "../../shared/icons";
import type {
  NormalizedIcon,
  NormalizedMonsterLargeCard,
  NormalizedMonsterMediumCard,
} from "../../shared/schema";
import { MONSTER_POOL_FRONT } from "./monster-pool";
import {
  coreOrdinaryMonsterDefence,
  coreOrdinaryMonsterHeader,
  MAGGOT_MONSTER_ID,
} from "./ordinary-monster-headers";

const LARGE_FRONT = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_140x140_monster_large_FRONT.pdf";

export function attachCoreOrdinaryMonsterHeader<
  T extends NormalizedMonsterMediumCard | NormalizedMonsterLargeCard,
>(card: T, raw: RawCard): T {
  const header = coreOrdinaryMonsterHeader(card.id);
  if (!header) return card;
  const front = raw.faces.front;
  const file = card.id.startsWith("monster_large:") ? LARGE_FRONT : MONSTER_POOL_FRONT;
  const fail = (field: string): never => {
    throw new Error(`核心普通怪物头部字段漂移：${card.id} / ${field}`);
  };
  if (
    raw.id !== card.id ||
    front.page !== card.pages[0] ||
    front.file !== file ||
    !("skills" in card)
  )
    return fail("卡面来源");

  const approvedUnknown = new Map<string, number>();
  const iconIdOf = (icon: NormalizedIcon | null | undefined) =>
    icon && "iconId" in icon && typeof icon.iconId === "string" ? icon.iconId : undefined;
  const matches = (icon: NormalizedIcon, ...keys: string[]): boolean => {
    const iconId = iconIdOf(icon);
    if (
      iconId !== undefined &&
      !front.icons.some((candidate) => !candidate.decor && candidate.iconId === iconId)
    )
      return false;
    if (icon.naming === "confirmed" || icon.naming === "confirmed_rulebook")
      return icon.key !== null && keys.includes(canonicalSemanticKey(icon.key));
    if (icon.naming !== "unverified") return false;
    if (iconId !== undefined) approvedUnknown.set(iconId, (approvedUnknown.get(iconId) ?? 0) + 1);
    return true;
  };

  let resolvedLifeIcon = card.life_icon;
  if (card.id === MAGGOT_MONSTER_ID && card.life_icon.key === "skill_number") {
    // 原始提取把技能编号当作生命，真正的生命数值在心形图标内。
    const lifeNumbers = card.header_unlabeled_numbers.filter(
      ({ anchor }) => anchor.type === "beside_icon" && anchor.inside_icon?.key === "life",
    );
    const life = lifeNumbers[0];
    if (
      lifeNumbers.length !== 1 ||
      life?.numeric !== header.life ||
      life.anchor.type !== "beside_icon" ||
      !life.anchor.inside_icon ||
      !matches(life.anchor.inside_icon, "life")
    )
      return fail("Life");
    resolvedLifeIcon = life.anchor.inside_icon;
  } else if (card.life !== header.life || !matches(card.life_icon, "life")) {
    return fail("Life");
  }

  const dodgeNumbers = card.header_unlabeled_numbers.filter(({ anchor, numeric }) => {
    if (anchor.type !== "beside_icon" || !anchor.inside_icon) return false;
    const icon = anchor.inside_icon;
    return icon.key === "dodge" || (icon.naming === "unverified" && numeric === header.dodge);
  });
  const dodge = dodgeNumbers[0];
  if (
    dodgeNumbers.length !== 1 ||
    dodge?.numeric !== header.dodge ||
    dodge.anchor.type !== "beside_icon" ||
    !dodge.anchor.inside_icon ||
    !matches(dodge.anchor.inside_icon, "dodge") ||
    (card.dodge !== undefined && card.dodge !== header.dodge)
  )
    return fail("Dodge");

  for (const column of ["resistances", "immunities"] as const) {
    const expected = header[column];
    const icons = card[column];
    if (
      icons.length !== expected.length ||
      expected.some((kind, index) => !matches(icons[index]!, kind))
    )
      return fail(column);
  }

  const reasons = new Set(card.verification.reasons);
  for (const [iconId, confirmedCount] of approvedUnknown) {
    if (
      front.icons.filter((icon) => !icon.decor && icon.iconId === iconId).length ===
        confirmedCount &&
      !card.back_icons.some((icon) => iconIdOf(icon) === iconId) &&
      !card.copy_variants.some(({ icon }) => icon && iconIdOf(icon) === iconId)
    )
      reasons.delete("unverified_icon");
  }
  return {
    ...card,
    life: header.life,
    life_icon: resolvedLifeIcon,
    dodge: header.dodge,
    rules: { ...card.rules, ...coreOrdinaryMonsterDefence(header) },
    verification:
      reasons.size === card.verification.reasons.length
        ? card.verification
        : finishVerification(reasons),
  };
}
