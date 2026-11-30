import type { GameState } from "../../shared/core/command";
import type { MonsterCardView } from "../../shared/core/monster-skill";

function ectoplasmTargets<T extends MonsterCardView>(
  cards: readonly T[],
  targets: 3 | 4,
): readonly T[] {
  const index = cards.findIndex((card) => card.id === "monster_medium:weald:p001");
  const card = cards[index];
  const slot = card?.skills.findIndex((skill) => skill.slot === 3) ?? -1;
  const skill = card?.skills[slot];
  const attack = skill?.rules?.wealdAttack;
  if (
    !card ||
    !skill ||
    !attack ||
    (attack.targets !== 3 && attack.targets !== 4) ||
    attack.targets === targets
  )
    return cards;
  const skills = [...card.skills];
  skills[slot] = { ...skill, rules: { ...skill.rules, wealdAttack: { ...attack, targets } } };
  const updated = [...cards];
  updated[index] = { ...card, skills };
  return updated;
}

/** R-275：续玩时更新后续遭遇的目录，已部署战斗保留其原始技能口径。 */
export function upgradeWealdExpeditionTargets(state: GameState): GameState {
  const dungeon = state.dungeon;
  const catalog = dungeon?.battleCatalog;
  if (!dungeon?.contentPacks?.includes("weald") || !catalog) return state;
  const monsters = ectoplasmTargets(catalog.monsters, 4);
  return monsters === catalog.monsters
    ? state
    : { ...state, dungeon: { ...dungeon, battleCatalog: { ...catalog, monsters } } };
}

/** 只在重放已记录的旧命令后恢复当年的两条目录字段。 */
export function restoreLegacyWealdTargets(state: GameState): GameState {
  const dungeon = state.dungeon;
  const catalog = dungeon?.battleCatalog;
  const battle = state.battle;
  const dungeonMonsters = catalog && ectoplasmTargets(catalog.monsters, 3);
  let monsters = battle?.monsters && ectoplasmTargets(battle.monsters, 3);
  const index = monsters?.findIndex((card) => card.id === "monster_large:weald:p010") ?? -1;
  const hag = monsters?.[index];
  const slot = hag?.skills.findIndex((skill) => skill.slot === 2) ?? -1;
  const skill = hag?.skills[slot];
  const stats = skill?.lines[0];
  const last = stats?.at(-1);
  if (
    monsters &&
    hag &&
    skill &&
    stats &&
    last?.type === "icon" &&
    last.icon.key === "target_hero" &&
    stats.filter((segment) => segment.type === "icon" && segment.icon.key === "target_hero")
      .length === 4
  ) {
    const skills = [...hag.skills];
    skills[slot] = { ...skill, lines: [stats.slice(0, -1), ...skill.lines.slice(1)] };
    const updated = [...monsters];
    updated[index] = { ...hag, skills };
    monsters = updated;
  }
  if (dungeonMonsters === catalog?.monsters && monsters === battle?.monsters) return state;
  return {
    ...state,
    ...(dungeon && catalog && dungeonMonsters !== catalog.monsters
      ? { dungeon: { ...dungeon, battleCatalog: { ...catalog, monsters: dungeonMonsters! } } }
      : {}),
    ...(battle && monsters !== battle.monsters
      ? { battle: { ...battle, monsters: monsters! } }
      : {}),
  };
}
