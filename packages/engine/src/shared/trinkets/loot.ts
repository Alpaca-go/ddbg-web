import type { BattleState } from "../battle/battle";
import { createRng } from "../core/rng";

export const PROVISION_FACES = ["food", "bandage", "potion", "torch", "tool"] as const;
export type ProvisionFace = (typeof PROVISION_FACES)[number];
export const PROVISION_LABELS = {
  food: "食物",
  bandage: "绷带",
  potion: "药水",
  torch: "火把",
  tool: "工具",
};
export type LootKind =
  "rollProvision" | "chooseProvision" | "goldOrProvision" | "doubleGoldOrChoose" | "doubleGold";
export type LootToken = { readonly id: string; readonly kind: LootKind };
export type LootState = {
  readonly available: readonly LootToken[];
  readonly placed: readonly (LootToken & { readonly areaId: string; readonly revealed: boolean })[];
  readonly claimedIds: readonly string[];
  readonly gold: number;
  readonly provisionCursor: number;
};
/** 五种各两枚；软件 id 仅区分实例，不给实体编号。 */
export function createLootState(): LootState {
  const kinds: readonly LootKind[] = [
    "rollProvision",
    "chooseProvision",
    "goldOrProvision",
    "doubleGoldOrChoose",
    "doubleGold",
  ];
  return {
    available: kinds.flatMap((kind) => [0, 1].map((index) => ({ id: `${kind}:${index}`, kind }))),
    placed: [],
    claimedIds: [],
    gold: 0,
    provisionCursor: 0,
  };
}
export function closeBattleLoot(loot: LootState | undefined): LootState | undefined {
  return loot
    ? {
        ...loot,
        available: [...loot.available, ...loot.placed.map(({ id, kind }) => ({ id, kind }))],
        placed: [],
      }
    : undefined;
}
/** placements 可重复同一区域，以表示同区多个独立代币；普通房间仍用唯一 lootAreas。 */
export function placeBattleLoot(
  battle: BattleState,
  seed: number,
  placements: readonly string[] | undefined = battle.lootAreas,
): BattleState | null {
  if (!placements || battle.loot) return battle;
  if (placements.some((id) => !battle.areas.some((area) => area.id === id))) return null;
  const loot = battle.lootPool ?? createLootState();
  const canonical = createLootState().available;
  const ids = [...loot.available.map((token) => token.id), ...loot.claimedIds];
  if (
    loot.placed.length ||
    new Set(ids).size !== ids.length ||
    ids.length !== 10 ||
    ids.some((id) => !canonical.some((token) => token.id === id)) ||
    loot.available.some(
      (token) => !canonical.some((entry) => entry.id === token.id && entry.kind === token.kind),
    ) ||
    !Number.isSafeInteger(loot.gold) ||
    loot.gold < 0 ||
    !Number.isSafeInteger(loot.provisionCursor) ||
    loot.provisionCursor < 0
  ) {
    return null;
  }
  const deck = [...loot.available];
  const rng = createRng(seed, battle.rngCursor);
  let cursor = battle.rngCursor;
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(rng.next() * (index + 1));
    [deck[index], deck[other]] = [deck[other]!, deck[index]!];
    cursor++;
  }
  const placed = placements.flatMap((areaId) => {
    const token = deck.shift();
    return token ? [{ ...token, areaId, revealed: false }] : [];
  });
  return { ...battle, rngCursor: cursor, loot: { ...loot, available: deck, placed } };
}

/** 六面各一次；顺序只是软件采样序，不当作印刷数字。 */
export function nextProvisionFace(seed: number, cursor: number): ProvisionFace | "wild" {
  const rng = createRng(seed, cursor);
  return [...PROVISION_FACES, "wild" as const][Math.floor(rng.next() * 6)]!;
}
