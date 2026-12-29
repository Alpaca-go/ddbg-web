import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../data/src/warrens/rooms/stygian-rooms";

/**
 * Stygian 下「所有 Boss 的技能 +1 Crit」。
 * Boss = 拥有自己 Boss Abilities 卡的角色（`boss_ability:weald:p019`–`p021` 等为 Cauldron I–III）。
 * 不含 Nest、Matchman、Reflections、Pyre、Collected、召唤物等。
 * 这里直接写已核实的正式卡 id，避免 import 运行时模块造成循环依赖。
 */
export const STYGIAN_BOSS_CARD_IDS: ReadonlySet<string> = new Set<string>([
  // Ruins 四 Boss I–III：Necromancer / Prophet / Collector / Fanatic
  "monster_medium:p089",
  "monster_medium:p090",
  "monster_medium:p091",
  "monster_large:p005",
  "monster_large:p006",
  "monster_large:p007",
  "monster_medium:p092",
  "monster_medium:p093",
  "monster_medium:p094",
  "monster_large:p008",
  "monster_large:p009",
  "monster_large:p010",
  // 最暗中途 Boss 与最终战形态（不含 Reflections / Pyre / Collected / 召唤物）
  "monster_large:p014",
  "monster_large:p015",
  "monster_large:p016",
  "monster_large:p017",
  "monster_medium:p104",
  "monster_medium:p105",
  "monster_large:p018",
  "monster_large:p019",
  "monster_large:p020",
  // Weald Hag / Shrieker / Pounder I–III + Cauldron I–III（Boss 房 p010–p012 不替换）
  "monster_large:weald:p010",
  "monster_large:weald:p011",
  "monster_large:weald:p012",
  "monster_large:weald:p004",
  "monster_large:weald:p005",
  "monster_large:weald:p006",
  "monster_medium:weald:p020",
  "monster_medium:weald:p021",
  "monster_medium:weald:p022",
  "monster_large:weald:p013",
  "monster_large:weald:p013:back",
  "monster_large:weald:p014",
  "monster_large:weald:p014:back",
  "monster_large:weald:p015",
  "monster_large:weald:p015:back",
  // Cove Shambler I–III（大型战斗卡；触手召唤物排除）
  "monster_large:cove:p003",
  "monster_large:cove:p004",
  "monster_large:cove:p005",
  // Cove Siren I–III（大型战斗卡；Devour / Pressure Crash 召唤物排除）
  "monster_large:cove:p006",
  "monster_large:cove:p007",
  "monster_large:cove:p008",
  // Cove Drowned Crew I–III（大型战斗卡；Anchorman 召唤物排除）
  "monster_large:cove:p009",
  "monster_large:cove:p010",
  "monster_large:cove:p011",
]);

// Swine Prince、Brigand Vvulf 及 The Flesh 的四个部位共用各主体的 Boss Abilities 卡。
const warrensBossCardIds = new Set([
  "monster_large:warrens:p002",
  "monster_large:warrens:p003",
  "monster_large:warrens:p004",
  "monster_large:warrens:p005",
  "monster_large:warrens:p006",
  "monster_large:warrens:p007",
  "monster_medium:warrens:p023",
  "monster_medium:warrens:p024",
  "monster_medium:warrens:p025",
  "monster_medium:warrens:p026",
  "monster_medium:warrens:p027",
  "monster_medium:warrens:p028",
  "monster_medium:warrens:p029",
  "monster_medium:warrens:p030",
  "monster_medium:warrens:p031",
  "monster_medium:warrens:p032",
  "monster_medium:warrens:p033",
  "monster_medium:warrens:p034",
]);

/** 战斗面与专属 Boss Abilities 的对应关系与当前难度无关。 */
export function hasBossAbilities(cardId: string | undefined): boolean {
  return (
    cardId !== undefined && (STYGIAN_BOSS_CARD_IDS.has(cardId) || warrensBossCardIds.has(cardId))
  );
}

export function stygianBossCritApplies(
  mode: string | undefined,
  cardId: string | undefined,
): boolean {
  return mode === "stygian" && cardId !== undefined && STYGIAN_BOSS_CARD_IDS.has(cardId);
}

export function warrensStygianBossCritBonus(
  dungeon:
    | Pick<import("../../shared/dungeon/dungeon").DungeonState, "mode" | "warrensStygianRoomRules">
    | undefined,
  cardId: string,
): number {
  return dungeon?.mode === "stygian" &&
    dungeon.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES &&
    warrensBossCardIds.has(cardId)
    ? 1
    : 0;
}
