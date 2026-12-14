export type CoveMonsterCatalogIdentity = {
  readonly id: string;
  readonly name: string;
  readonly pages: readonly number[];
  readonly level: 1 | 2 | 3;
};

/** 中型 FRONT p1–17 的 I 级普通战斗卡；仅卡面身份，不授予战斗核准或牌堆。 */
export const COVE_LEVEL_ONE_MONSTER_IDENTITIES = [
  { id: "monster_medium:cove:p001", name: "Pelagic Shaman", pages: [1, 2, 3] },
  { id: "monster_medium:cove:p004", name: "Drowned Thrall", pages: [4, 5, 6] },
  { id: "monster_medium:cove:p007", name: "Pelagic Grouper", pages: [7, 8, 9] },
  { id: "monster_medium:cove:p010", name: "Deep Stinger", pages: [10, 11, 12] },
  { id: "monster_medium:cove:p013", name: "Sea Maggot", pages: [13, 14, 15] },
  { id: "monster_medium:cove:p016", name: "Pelagic Guardian", pages: [16, 17] },
] as const;

/** I 级 Cove 印刷目录暂无编入目录的大型战斗卡；Boss 留在 excluded-monsters。 */
export const COVE_LEVEL_ONE_LARGE_IDENTITIES = [] as const;

/**
 * II／III 级普通怪物可审目录（资料层）；与 I 级分文件输出，不进入 I 级遇遇池。
 * Uca Major 为 II 级普通大型（Kyries 2026-11-28 已裁定，非 Boss）。
 */
export const COVE_HIGHER_MONSTER_IDENTITIES = [
  { id: "monster_medium:cove:p018", name: "Uca Major", pages: [18, 19], level: 2 },
  { id: "monster_medium:cove:p020", name: "Squiffy Ghast", pages: [20, 21, 22], level: 3 },
  { id: "monster_large:cove:p001", name: "Uca Major", pages: [1], level: 2 },
  { id: "monster_large:cove:p002", name: "Uca Major", pages: [2], level: 2 },
] as const satisfies readonly CoveMonsterCatalogIdentity[];
