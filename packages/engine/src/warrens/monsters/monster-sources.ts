import warrensMedium from "../../../../data/normalized/extension/warrens/monster_medium.json";
import warrensLarge from "../../../../data/normalized/extension/warrens/monster_large.json";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { buildWarrensMonsterCatalogViews } from "./monster-catalog";
import { WARRENS_MONSTER_PROFILES } from "../../../../data/src/warrens/monsters/monster-profiles";
import { WARRENS_MONSTER_ATTACK_RULES } from "../../../../data/src/warrens/monsters/monster-rules";
import { sameJsonValue } from "../../shared/core/stable-json";
import { readWarrensMonsterAttack } from "./monster-attack";

const warrensCatalogViews = buildWarrensMonsterCatalogViews(warrensMedium, warrensLarge);

/** 旧战斗目录升级只接受与本地发布目录完全一致的新增卡。 */
export function matchesWarrensCatalogCard(card: { readonly id: string }): boolean {
  const published = warrensCatalogViews.find((entry) => entry.id === card.id);
  return !!published && sameJsonValue(card, published);
}

/** 正式 I 级视图由已复核的印刷战斗字段生成。沙盒目录仍可重放旧存档。 */
export function buildWarrensLevelOneCombatCatalog() {
  return WARRENS_MONSTER_PROFILES.filter((profile) => profile.level === 1).map(approvedCombatCard);
}

export function approvedWarrensCombatCard(cardId: string) {
  const profile = WARRENS_MONSTER_PROFILES.find((entry) => entry.cardId === cardId);
  if (!profile) throw new Error(`Warrens 怪物缺少核准战斗档案：${cardId}`);
  return approvedCombatCard(profile);
}

function approvedCombatCard(profile: (typeof WARRENS_MONSTER_PROFILES)[number]) {
  const cards = warrensCatalogViews.filter((card) => card.id === profile.cardId);
  const source = cards[0];
  const printed = [...warrensMedium.cards, ...warrensLarge.cards].find(
    (card) => card.id === profile.cardId,
  );
  const attacks = WARRENS_MONSTER_ATTACK_RULES.filter((attack) => attack.cardId === profile.cardId);
  if (
    cards.length !== 1 ||
    !source ||
    !printed ||
    source.level !== profile.level ||
    source.name !== profile.name ||
    source.life !== profile.life ||
    source.dodge !== profile.dodge ||
    source.speed !== profile.speed ||
    printed.copies !== profile.pages.length ||
    !sameJsonValue(printed.pages, profile.pages) ||
    !sameJsonValue(source.stanceGroups, profile.stanceGroups) ||
    !sameJsonValue(source.rules?.resistances, profile.resistances) ||
    !sameJsonValue(source.rules?.immunities, profile.immunities) ||
    source.rules?.shuffleResist !== profile.shuffleResist ||
    source.rules?.shuffleImmune !== profile.shuffleImmune ||
    source.skills.length !== attacks.length ||
    new Set(source.skills.map((skill) => skill.slot)).size !== attacks.length
  )
    throw new Error(`Warrens 怪物缺少匹配的核准战斗字段：${profile.cardId}`);

  const defenceIcon = (kind: string) => ({ key: `${kind}_resist`, naming: "confirmed" });
  const card = {
    ...source,
    verification: { unverified: false },
    pages: profile.pages,
    resistances: profile.resistances.map(defenceIcon),
    immunities: profile.immunities.map(defenceIcon),
  };
  for (const skill of card.skills) {
    const attack = readWarrensMonsterAttack(card, skill);
    if (attack.status === "refused")
      throw new Error(`${profile.cardId} / ${skill.slot}：${attack.reason}`);
  }
  return card;
}

export const warrensMonsterQuestSources = {
  medium: warrensMedium,
  large: warrensLarge,
} as const;

/** 在可信来源上追加 Warrens 战斗目录；包过滤仍由 sourcesForContentPacks 处理。 */
export function withWarrensMonsterSources(sources: CoreQuestSources): CoreQuestSources {
  return {
    ...sources,
    warrens: { ...sources.warrens, ...warrensMonsterQuestSources },
    catalog: {
      ...sources.catalog,
      monsters: [...sources.catalog.monsters, ...warrensCatalogViews],
    },
  };
}
