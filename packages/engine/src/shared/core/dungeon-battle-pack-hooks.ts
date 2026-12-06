import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import type { BattleSetup, BattleState } from "../battle/battle";
import type { ApplyResult, GameState } from "./command";
import type { DungeonBattleCatalog, DungeonState } from "../dungeon/dungeon";
import type { SpawnPlacement } from "./spawn";
import { compareCodeUnits } from "./stable-json";

export type DungeonBattleMonsterCard = DungeonBattleCatalog["monsters"][number];

export type PackRoomTileSelection =
  | {
      readonly status: "matched";
      readonly packId: ContentPackId;
      readonly tile: { readonly name: string; readonly roomId?: string };
      readonly deployment: {
        readonly heroes: Readonly<Record<string, string>>;
        readonly monsters: NonNullable<BattleSetup["monsterStanceAreas"]>;
        readonly lootAreas: readonly string[];
      };
    }
  | { readonly status: "unmatched" };

export type PackMonsterLevelAllowance =
  | { readonly kind: "bypass" }
  | { readonly kind: "forced" }
  | {
      readonly kind: "local";
      readonly expectedLevel: number;
      readonly higherApproved: boolean;
    };

export type DungeonBattleFinishContext = {
  readonly dungeon: DungeonState;
  readonly battle: BattleState;
  readonly victory: boolean;
  readonly clearsRoom: boolean;
  readonly roomKind: string | undefined;
  readonly activeCardId: string;
  readonly defeatedMonsterCardIds: readonly string[];
};

export type DungeonBattlePackHooks = {
  readonly packId: ContentPackId;
  /** 扩展房间卡板块几何与部署标记选择（Weald / Cove）。 */
  readonly selectRoomTile?: (
    d: DungeonState | undefined,
    roomCard: unknown,
    tileId: string | undefined,
  ) => PackRoomTileSelection | null;
  /** 扩展强制任务怪物的战斗目录补充（如 Cove 强制怪）。 */
  readonly prepareBattleCatalog?: (
    d: DungeonState,
    spawns: readonly SpawnPlacement[],
    catalogMonsters: readonly DungeonBattleMonsterCard[],
  ) => {
    readonly cards: readonly DungeonBattleMonsterCard[];
    readonly allowsForced: (spawn: SpawnPlacement, card: DungeonBattleMonsterCard) => boolean;
  } | null;
  /** 扩展怪物等级与高等级限定放行判定（Crone 例外、Weald/Cove 本地与强制任务怪）。 */
  readonly checkMonsterLevelAllowance?: (
    d: DungeonState,
    spawn: SpawnPlacement,
    card: DungeonBattleMonsterCard,
  ) => PackMonsterLevelAllowance | null;
  /** 扩展房间板块的 BattleSetup 加工（Weald / Cove 区域投影与机制标记）。 */
  readonly configureBattleSetup?: (
    d: DungeonState,
    battleSetup: BattleSetup,
    tile: unknown,
  ) => BattleSetup;
  /** createBattleState 之后的扩展区域/状态补丁（Cove 任务区标、Weald 消毒橡树）。 */
  readonly adjustCreatedBattle?: (d: DungeonState, battle: BattleState) => BattleState;
  /** 扩展 Boss 真实战斗收尾（优先顺序：Cove → Weald，与历史分支一致）。 */
  readonly finishBossBattle?: (state: GameState) => ApplyResult | null | undefined;
  /** 常规战斗战后回传对地牢状态的扩展补丁（Weald Crone/Fungal/Disinfection/p009、Cove set-aside）。 */
  readonly patchDungeonOnBattleFinish?: (
    context: DungeonBattleFinishContext,
  ) => Partial<DungeonState>;
};

const FINISH_BOSS_ORDER: readonly ContentPackId[] = ["cove", "weald", "warrens"];
const GENERAL_ORDER: readonly ContentPackId[] = ["weald", "cove", "warrens"];

const dungeonBattlePackHookMap = new Map<ContentPackId, DungeonBattlePackHooks>();

export function registerDungeonBattlePackHooks(hooks: DungeonBattlePackHooks): void {
  dungeonBattlePackHookMap.set(hooks.packId, hooks);
}

function orderedHooks(order: readonly ContentPackId[]): readonly DungeonBattlePackHooks[] {
  return [...dungeonBattlePackHookMap.values()].sort((a, b) => {
    const ai = order.indexOf(a.packId);
    const bi = order.indexOf(b.packId);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return compareCodeUnits(a.packId, b.packId);
  });
}

export function listRegisteredDungeonBattlePackHooks(): readonly DungeonBattlePackHooks[] {
  return orderedHooks(GENERAL_ORDER);
}

export function runPackSelectRoomTile(
  d: DungeonState | undefined,
  roomCard: unknown,
  tileId: string | undefined,
): PackRoomTileSelection | null {
  for (const h of orderedHooks(GENERAL_ORDER)) {
    const selected = h.selectRoomTile?.(d, roomCard, tileId);
    if (selected) return selected;
  }
  return null;
}

export function runPackPrepareBattleCatalog(
  d: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalogMonsters: readonly DungeonBattleMonsterCard[],
): {
  readonly cards: readonly DungeonBattleMonsterCard[];
  readonly allowsForced: (spawn: SpawnPlacement, card: DungeonBattleMonsterCard) => boolean;
} {
  let cards = catalogMonsters;
  const allowers: ((spawn: SpawnPlacement, card: DungeonBattleMonsterCard) => boolean)[] = [];
  for (const h of orderedHooks(GENERAL_ORDER)) {
    const prepared = h.prepareBattleCatalog?.(d, spawns, cards);
    if (!prepared) continue;
    cards = prepared.cards;
    allowers.push(prepared.allowsForced);
  }
  return {
    cards,
    allowsForced: (spawn, card) => allowers.some((fn) => fn(spawn, card)),
  };
}

export function checkPackMonsterLevelAllowance(
  d: DungeonState,
  spawn: SpawnPlacement,
  card: DungeonBattleMonsterCard,
): PackMonsterLevelAllowance | null {
  for (const h of orderedHooks(GENERAL_ORDER)) {
    const allowance = h.checkMonsterLevelAllowance?.(d, spawn, card);
    if (allowance) return allowance;
  }
  return null;
}

export function runPackConfigureBattleSetup(
  packId: ContentPackId,
  d: DungeonState,
  battleSetup: BattleSetup,
  tile: unknown,
): BattleSetup {
  const hook = dungeonBattlePackHookMap.get(packId);
  return hook?.configureBattleSetup ? hook.configureBattleSetup(d, battleSetup, tile) : battleSetup;
}

export function runPackAdjustCreatedBattle(d: DungeonState, battle: BattleState): BattleState {
  let next = battle;
  for (const h of orderedHooks(GENERAL_ORDER)) {
    if (h.adjustCreatedBattle) next = h.adjustCreatedBattle(d, next);
  }
  return next;
}

export function runPackFinishBossBattle(state: GameState): ApplyResult | null {
  for (const h of orderedHooks(FINISH_BOSS_ORDER)) {
    const finished = h.finishBossBattle?.(state);
    if (finished) return finished;
  }
  return null;
}

export function runPackPatchDungeonOnBattleFinish(
  context: DungeonBattleFinishContext,
): Partial<DungeonState> {
  let merged: Partial<DungeonState> = {};
  for (const h of orderedHooks(GENERAL_ORDER)) {
    if (!h.patchDungeonOnBattleFinish) continue;
    const patch = h.patchDungeonOnBattleFinish({
      ...context,
      dungeon: { ...context.dungeon, ...merged },
    });
    merged = { ...merged, ...patch };
  }
  return merged;
}
