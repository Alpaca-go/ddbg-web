import { prepareBossObjectiveRoom } from "../../core/bosses/objective-room-entry";
import { coveSecuredForObjectiveDraw } from "../../cove/quests/set-aside";
import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "./dungeon";
import { wealdTaskActive } from "../../weald/quests/higher-task-effects";
import { prepareDarkestRoom } from "../../core/quests/darkest-setup";
import {
  expeditionRoomCatalogParses,
  expeditionRoomDeckWithoutSetAside,
  ordinaryRoomCardsInCatalog,
  ORDINARY_EXPEDITION_ROOM_COUNT,
  readExpeditionRoomRegion,
} from "./expedition-room-catalog";
import { readExpeditionRoomTile } from "./expedition-room-tile";
import type { ApplyResult, GameState } from "../core/command";
import { createRng } from "../core/rng";
import { isGuardedDungeonRoom } from "./dungeon-curio-room";
import { allRuinsRoomCardIds, readSetAsideRoomCardIds } from "./dungeon-objective";
import { familyTrinketsLair } from "../../warrens/quests/p003-family-trinkets";

const refuse = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});

function expeditionPoolIsIntact(
  d: DungeonState,
  pool: readonly { readonly id: string }[],
  aside: readonly string[],
) {
  const c = d.roomCards;
  if (!c) return false;
  const available = allRuinsRoomCardIds(d);
  return (
    available.length === ORDINARY_EXPEDITION_ROOM_COUNT &&
    new Set(available).size === ORDINARY_EXPEDITION_ROOM_COUNT &&
    available.every((id) => pool.some((card) => card.id === id)) &&
    !(c.deck ?? []).some((id) => aside.includes(id)) &&
    !(c.discard ?? []).some((id) => aside.includes(id))
  );
}

/** 普通房间首次洗牌后按顺序抽取，不替换未获批的板块。 */
export function prepareDungeonBattle(
  state: GameState,
  options?: { readonly warrensBossTwoStep?: true },
): ApplyResult {
  const d = state.dungeon!;
  const c = d.roomCards;
  const room = d.rooms.find((r) => r.id === d.position);
  if (
    d.phase !== "awaitingRoom" ||
    d.pending ||
    d.mustLeaveRoomId === d.position ||
    !room ||
    (room.cleared && d.baitThemOutRoomId !== d.position) ||
    !isGuardedDungeonRoom(d)
  )
    return refuse(state, "需要未清理的 Lair / Treasure / Objective / 有守卫 Curio 战斗入口");
  if (d.darkest) return prepareDarkestRoom(state);
  const objective = prepareObjectiveRoomBattle(state, options);
  if (objective) return objective;
  const roomRegion = readExpeditionRoomRegion(d);
  if (!c || !expeditionRoomCatalogParses(c.cards, roomRegion))
    return refuse(state, "需要完整地点普通房间目录，不能只装入已获批板块对应的牌");
  const pool = ordinaryRoomCardsInCatalog(c.cards, roomRegion);
  const aside = readSetAsideRoomCardIds(d);
  const defaultDeck = expeditionRoomDeckWithoutSetAside(c.cards, roomRegion, aside);
  if (!expeditionPoolIsIntact(d, pool, aside) || (c.active && c.active.roomId !== d.position))
    return refuse(state, "遗迹房间牌池不守恒 / 活动房间不一致，保持原状态");
  // 同一入口不重抽；本场完成交接后弃置已抽房间牌。
  if (c.active) return refuse(state, "该房间牌已记录；等待板块 / 正式遭遇战接线，不能重抽");
  const deck = [...(c.deck ?? defaultDeck)];
  if (!deck.length) return refuse(state, "本地牢房间牌已用尽；不洗回弃牌");
  let cursor = d.cursor;
  if (c.deck === null) {
    const rng = createRng(state.seed);
    for (let i = 0; i < cursor; i++) rng.next();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      cursor++;
    }
  }
  const familyTrinkets = familyTrinketsLair(d);
  const index =
    familyTrinkets || wealdTaskActive(state, 10)
      ? deck.findIndex((id) => {
          const tile = readExpeditionRoomTile(
            pool.find((card) => card.id === id),
            d,
          );
          return tile.status === "matched" && (tile.deployment.lootAreas?.length ?? 0) > 0;
        })
      : 0;
  if (index < 0)
    return refuse(
      state,
      `${familyTrinkets ? "Family Trinkets" : "Lost Supplies"}：有宝箱的房间牌已用尽`,
    );
  const cardId = deck.splice(index, 1)[0]!;
  const card = pool.find((card) => card.id === cardId)!;
  const selected = readExpeditionRoomTile(card, d);
  // v1 存档会逐字校验旧停点说明。玩家实际读到的事件不写死地点牌堆。
  const blockedReason =
    selected.status === "matched"
      ? `${selected.tile.name} 板块已获批；下一步从完整 Common + Ruins 怪物牌堆抽牌，再校验并进入房间战斗。房间未清理，未发奖励。`
      : `${selected.reason.startsWith(card.name) ? selected.reason : `${card.name} ${selected.reason}`}；保留此牌，不能替换房间。`;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor,
        roomCards: {
          ...c,
          deck,
          active: {
            roomId: room.id,
            cardId,
            ...(selected.status === "matched" ? { tileId: selected.tile.id } : {}),
            blockedReason,
          },
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message:
          selected.status === "matched"
            ? `已抽 ${card.name} · 房间板块已就位，等待部署怪物`
            : `已抽 ${card.name}：${blockedReason}`,
      },
    ],
  };
}

/** 目标房守卫战使用旁置牌或从八张堆抽顶，不洗回旁置牌。 */
export function prepareObjectiveRoomBattle(
  state: GameState,
  options?: { readonly warrensBossTwoStep?: true },
): ApplyResult | null {
  const d = state.dungeon!;
  const room = d.rooms.find((r) => r.id === d.position);
  if (room?.kind !== "objective") return null;
  if (d.faceTheThreatEmbarkPlan?.roomPlacement === "edgeRooms")
    return prepareBossObjectiveRoom(state, options);
  const aside = readSetAsideRoomCardIds(d);
  const c = d.roomCards;
  const region = readExpeditionRoomRegion(d);
  if (!c || !expeditionRoomCatalogParses(c.cards, region))
    return refuse(state, "需要完整地点普通房间目录");
  if (c.active) return refuse(state, "该房间牌已记录；不能重抽");
  if (aside.length) {
    if (!Number.isSafeInteger(d.cursor) || d.cursor < 0)
      return refuse(state, "随机游标无效，未选择目标房间");
    const questId = readBasicQuest(d.questDistribution)?.id;
    const secured =
      questId === "quest:weald:p009"
        ? (d.wealdSecuredRoomCardIds ?? [])
        : questId === "quest:weald:p001"
          ? (d.fungalResearchSecuredRoomCardIds ?? [])
          : [...coveSecuredForObjectiveDraw(d)];
    if (new Set(secured).size !== secured.length || secured.some((id) => !aside.includes(id)))
      return refuse(state, "Fungal Research 已取得旁置房间记录无效");
    const pool = ordinaryRoomCardsInCatalog(c.cards, region);
    const candidates = aside
      .filter((id) => !secured.includes(id))
      .map((id) => pool.find((entry) => entry.id === id));
    if (candidates.some((card) => !card)) return refuse(state, "旁置目标房间牌不在地点目录中");
    if (!candidates.length) return refuse(state, "Fungal Research 旁置目标房间牌已全部取得");
    if (!expeditionPoolIsIntact(d, pool, aside))
      return refuse(state, "旁置目标房间与普通牌堆不守恒");
    let cursor = d.cursor,
      index = 0;
    if (candidates.length > 1) {
      const rng = createRng(state.seed);
      for (let i = 0; i < cursor; i++) rng.next();
      index = Math.floor(rng.next() * candidates.length);
      cursor++;
    }
    const card = candidates[index]!;
    const selected = readExpeditionRoomTile(card, d);
    const blockedReason =
      selected.status === "matched"
        ? `${selected.tile.name} 为任务旁置房间；下一步从怪物牌堆抽牌并进入守卫战。房间未清理。`
        : `${card.name} ${selected.reason}；旁置房间不能替换`;
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          cursor,
          roomCards: {
            ...c,
            active: {
              roomId: room.id,
              cardId: card.id,
              ...(selected.status === "matched" ? { tileId: selected.tile.id } : {}),
              blockedReason,
            },
          },
        },
      },
      events: [
        { type: "dungeonUpdated", message: `目标房使用旁置 ${card.name}：${blockedReason}` },
      ],
    };
  }
  return null;
}
