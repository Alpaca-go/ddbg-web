import { GYPSY_TRAIL } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import {
  currentHamletHero,
  enterBuildingWithCreepingSickness,
  finishHamletAction,
} from "./hamlet-actions";
import { hamletServiceGoldDeltaFromActiveBossThreat } from "../../core/bosses/threat-hamlet";
import { buildingLevelsProblem, recoveryBuildingLevel } from "./hamlet-buildings";
import {
  trinketPoolProblem,
  trinketOptions,
  chooseTrinket,
  trinketDeck,
  setTrinketDeck,
} from "../trinkets/trinket-acquisition";
import type { TrinketPool } from "../trinkets/trinket-acquisition";
import { coreTrinkets as catalog } from "../../../../data/src/core/trinkets/trinket-catalog";
import { createRng } from "../core/rng";

function problem(state: GameState) {
  const d = state.dungeon,
    h = d?.hamlet;
  return !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    h?.phase !== "heroActions" ||
    h.active ||
    (h.nomadSold !== undefined && h.nomadSold !== true) ||
    !currentHamletHero(state) ||
    d.heroes.length !== 4 ||
    d.heroes.some(
      (hero) =>
        hero.dead || !Number.isSafeInteger(hero.stress) || hero.stress < 0 || hero.stress > 9,
    ) ||
    !h.preparationDays ||
    (h.remainingDays ?? h.preparationDays) < 1 ||
    !Number.isSafeInteger(d.gold) ||
    d.gold < 0 ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.cursor + 40) ||
    !d.trinkets
    ? "游商访问须在完成回村后按当天顺序行动，且牌池有效"
    : (buildingLevelsProblem(d) ?? trinketPoolProblem(d.trinkets, d.heroes));
}
function shopping(state: GameState): ApplyResult {
  const d = state.dungeon!,
    pool = d.trinkets!,
    actor = currentHamletHero(state)!;
  const options = pool.incoming
    ? trinketOptions(pool, d.heroes).map(({ id, label }) => ({ id, label }))
    : [
        ...(!d.hamlet!.nomadSold
          ? pool.held
              .filter(
                (held) =>
                  held.heroId === actor.id &&
                  trinketDeck(pool, pool.cards.find((c) => c.id === held.cardId)!.level) &&
                  Number.isSafeInteger(d.gold + saleGold(state, held.cardId)),
              )
              .map((held) => ({
                id: `sell:${held.cardId}`,
                label: `出售 ${pool.cards.find((c) => c.id === held.cardId)!.name}（获得${saleGold(state, held.cardId)}金，立即洗回牌堆）`,
              }))
          : []),
        ...(pool.display ?? [])
          .filter(
            (id) =>
              d.gold >= buyGold(d, pool, id) &&
              !pool.cards.find((c) => c.id === id)!.verification.unverified,
          )
          .map((id) => ({
            id: `buy:${id}`,
            label: `购买 ${pool.cards.find((c) => c.id === id)!.name}（${buyGold(d, pool, id)} 金）`,
          })),
        { id: "leave", label: "结束游商访问，不购买" },
      ];
  const pending = {
    id: `hamlet-nomad:${pool.incoming ? "equip" : "shop"}:${d.decision}`,
    actorId: actor.id,
    prompt: pool.incoming
      ? "游商购买已付款：选择装备、转交或弃置，不重复收费"
      : `游商马车${["I", "II", "III"][recoveryBuildingLevel(d, "nomadWagon") - 1]}：可先出售一件已装备饰品，再购买一件陈列品`,
    options,
  };
  return {
    state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
    events: [{ type: "dungeonUpdated", message: pending.prompt }],
    pendingChoice: pending,
  };
}
/** Gypsy Trail 的加价适用于本次村庄的饰品出售。 */
function saleGold(state: GameState, cardId: string) {
  return (
    state.dungeon!.trinkets!.cards.find((c) => c.id === cardId)!.level +
    1 +
    (state.dungeon!.hamlet!.last === GYPSY_TRAIL.id ? GYPSY_TRAIL.saleBonus : 0)
  );
}
/** 游商陈列饰品购买价（含活跃 Boss 村庄威胁的付费加价，如 Drowned Crew Repay）。 */
export function nomadWagonBuyPrice(d: NonNullable<GameState["dungeon"]>, level: number): number {
  return 2 + 2 * level + hamletServiceGoldDeltaFromActiveBossThreat(d);
}

const buyGold = (d: NonNullable<GameState["dungeon"]>, pool: TrinketPool, id: string) =>
  nomadWagonBuyPrice(d, pool.cards.find((c) => c.id === id)!.level);
/** 只读可用性查询：避免 UI 在渲染期试跑 `visitNomadWagon`（不触发陈列洗牌）。 */
export function canVisitNomadWagon(state: GameState, actorId: string): boolean {
  const d = state.dungeon;
  const h = d?.hamlet;
  if (
    problem(state) ||
    !d ||
    !h ||
    d.pending ||
    d.trinkets!.incoming ||
    h.nomadSold ||
    currentHamletHero(state)?.id !== actorId ||
    h.blockedBuildings.includes("nomadWagon") ||
    h.visitedBuildings?.includes("nomadWagon")
  )
    return false;
  const pool = d.trinkets!;
  if (pool.display !== undefined) return true;
  const building = recoveryBuildingLevel(d, "nomadWagon");
  const counts = { 1: [3, 0, 0], 2: [2, 1, 0], 3: [1, 1, 1] } as const;
  for (const level of [1, 2, 3] as const) {
    const count = counts[building][level - 1]!;
    if (!count) continue;
    const partition = trinketDeck(pool, level);
    if (!partition) {
      const heldIds = new Set(pool.held.map((item) => item.cardId));
      const available = catalog.filter((c) => c.level === level && !heldIds.has(c.id)).length;
      if (available < count) return false;
      continue;
    }
    if (partition.deck.length + partition.discard.length < count) return false;
  }
  return true;
}

/** I级3/0/0、II级2/1/0、III级1/1/1；未核实卡不筛掉。 */
export function visitNomadWagon(state: GameState, actorId: string): ApplyResult {
  const reason = problem(state),
    d = state.dungeon,
    h = d?.hamlet;
  if (
    reason ||
    !d ||
    !h ||
    d.pending ||
    d.trinkets!.incoming ||
    h.nomadSold ||
    currentHamletHero(state)!.id !== actorId ||
    h.blockedBuildings.includes("nomadWagon") ||
    h.visitedBuildings?.includes("nomadWagon")
  )
    return rejectBattleCommand(state, reason ?? "游商已封锁/占用、有待选或不是当前英雄");
  const entry = enterBuildingWithCreepingSickness(state, actorId, "nomadWagon");
  if (entry.status === "stopped") return entry.result;
  const entered = entry.result.state;
  const visited = entered.dungeon!;
  const pool = visited.trinkets!;
  let cursor = visited.cursor,
    nextPool = pool;
  if (pool.display === undefined) {
    const building = recoveryBuildingLevel(d, "nomadWagon");
    const counts = { 1: [3, 0, 0], 2: [2, 1, 0], 3: [1, 1, 1] } as const;
    const display: string[] = [];
    const rng = createRng(state.seed);
    for (let i = 0; i < cursor; i++) rng.next();
    for (const level of [1, 2, 3] as const) {
      const count = counts[building][level - 1]!;
      if (!count) continue;
      if (!trinketDeck(nextPool, level)) {
        // 第一次启用该级游商池，完整目录不筛卡；已有外级装备只补齐目录，不复制装备。
        nextPool = {
          ...nextPool,
          cards: [
            ...nextPool.cards,
            ...catalog.filter(
              (c) => c.level === level && !nextPool.cards.some((old) => old.id === c.id),
            ),
          ],
          inactive: [...(nextPool.inactive ?? []), { level, deck: null, discard: [] }],
        };
      }
      const partition = trinketDeck(nextPool, level)!;
      let deck = [...partition.deck];
      let discard = [...partition.discard];
      let recycled = false;
      // 可抽不足所需时先将本级弃牌洗回可抽堆，再抽满额；不陈列不足货架。
      if (deck.length < count && discard.length > 0) {
        deck = [...deck, ...discard];
        discard = [];
        recycled = true;
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(rng.next() * (i + 1));
          [deck[i], deck[j]] = [deck[j]!, deck[i]!];
          cursor++;
        }
      }
      if (deck.length < count)
        return rejectBattleCommand(
          state,
          "饰品牌堆与弃牌合计仍不足陈列所需数量，无法补满货架；不支付、不占用、不陈列不足货架",
        );
      if (!recycled && partition.unshuffled)
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(rng.next() * (i + 1));
          [deck[i], deck[j]] = [deck[j]!, deck[i]!];
          cursor++;
        }
      display.push(...deck.splice(0, count));
      nextPool = setTrinketDeck(nextPool, level, deck, recycled ? discard : undefined);
    }
    nextPool = { ...nextPool, display };
    const issue = trinketPoolProblem(nextPool, d.heroes);
    if (issue) return rejectBattleCommand(state, issue);
  }
  const result = shopping({
    ...entered,
    dungeon: {
      ...visited,
      cursor,
      trinkets: nextPool,
      hamlet: {
        ...visited.hamlet!,
        visitedBuildings: [...(h.visitedBuildings ?? []), "nomadWagon"],
      },
    },
  });
  return { ...result, events: [...entry.result.events, ...result.events] };
}
/** 一个访问最多买一件。付款后沿获得饰品选择，完成装备/弃置后才推进当前英雄。 */
export function chooseNomadWagon(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const reason = problem(state),
    d = state.dungeon,
    p = d?.pending;
  if (
    reason ||
    !d ||
    !p ||
    p.id !== choiceId ||
    !p.id.startsWith("hamlet-nomad:") ||
    p.actorId !== currentHamletHero(state)!.id ||
    !p.options.some((o) => o.id === optionId) ||
    !d.hamlet!.visitedBuildings?.includes("nomadWagon")
  )
    return rejectBattleCommand(state, reason ?? "请完成当前游商访问的有效选择");
  const pool = d.trinkets!,
    actorId = p.actorId!;
  if (!Array.isArray(pool.display)) return rejectBattleCommand(state, "游商陈列状态缺失");
  if (pool.incoming) {
    if (!p.id.startsWith("hamlet-nomad:equip:") || pool.incoming.actorId !== actorId)
      return rejectBattleCommand(state, "游商装备选择阶段不一致");
    const applied = chooseTrinket(pool, d.heroes, optionId);
    if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
    const next = { ...state, dungeon: { ...d, trinkets: applied.pool, pending: null } };
    const result = applied.pool.incoming ? shopping(next) : finish(next, actorId);
    const label = p.options.find((o) => o.id === optionId)!.label;
    const receipt = applied.pool.incoming
      ? label
      : actorId +
        " · 游商实付 " +
        buyGold(d, pool, pool.incoming.cardId) +
        " 金 · " +
        label +
        (optionId === "discard-new" ? "（未退款）" : "");
    return {
      ...result,
      events: result.events.map((e) =>
        e.type === "dungeonUpdated" ? { ...e, message: receipt + " · " + e.message } : e,
      ),
    };
  }
  if (!p.id.startsWith("hamlet-nomad:shop:")) return rejectBattleCommand(state, "游商购买阶段无效");
  if (optionId === "leave") return finish({ ...state, dungeon: { ...d, pending: null } }, actorId);
  if (optionId.startsWith("sell:")) {
    const cardId = optionId.slice(5),
      price = saleGold(state, cardId);
    const level = pool.cards.find((c) => c.id === cardId)?.level;
    const partition = level && trinketDeck(pool, level);
    if (
      !partition ||
      !level ||
      d.hamlet!.nomadSold ||
      !Number.isSafeInteger(d.gold + price) ||
      !pool.held.some((held) => held.cardId === cardId && held.heroId === actorId)
    )
      return rejectBattleCommand(state, "一次游商访问至多出售自己的一件已装备饰品");
    // 只洗当前牌堆及售出卡；陈列、弃牌、其他持牌不参与。
    const held = pool.held.filter((item) => item.cardId !== cardId);
    const deck = [...partition.deck, cardId];
    const rng = createRng(state.seed);
    let cursor = d.cursor;
    for (let i = 0; i < cursor; i++) rng.next();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      cursor++;
    }
    const next = shopping({
      ...state,
      dungeon: {
        ...d,
        gold: d.gold + price,
        cursor,
        pending: null,
        trinkets: { ...setTrinketDeck(pool, level, deck), held },
        hamlet: { ...d.hamlet!, nomadSold: true },
      },
    });
    return {
      ...next,
      events: [
        {
          type: "dungeonUpdated",
          message: `${actorId}出售${pool.cards.find((c) => c.id === cardId)!.name}获得${price}金${d.hamlet!.last === GYPSY_TRAIL.id ? `（Gypsy Trail加${GYPSY_TRAIL.saleBonus}金）` : ""}，立即洗回${["I", "II", "III"][level - 1]}级牌堆；可继续购买，尚未结束行动`,
        },
        ...next.events,
      ],
    };
  }
  const cardId = optionId.slice(4),
    card = pool.cards.find((c) => c.id === cardId);
  if (
    !optionId.startsWith("buy:") ||
    !pool.display?.includes(cardId) ||
    !card ||
    card.verification.unverified ||
    d.gold < buyGold(d, pool, cardId)
  )
    return rejectBattleCommand(state, "陈列饰品未核实、不在售或金币不足，未付款");
  return shopping({
    ...state,
    dungeon: {
      ...d,
      gold: d.gold - buyGold(d, pool, cardId),
      pending: null,
      trinkets: {
        ...pool,
        display: pool.display.filter((id) => id !== cardId),
        incoming: { cardId, actorId },
      },
    },
  });
}
function finish(state: GameState, actorId: string): ApplyResult {
  const hamlet = { ...state.dungeon!.hamlet! };
  delete hamlet.nomadSold;
  return {
    state: { ...state, dungeon: finishHamletAction({ ...state.dungeon!, hamlet }, actorId, false) },
    events: [
      {
        type: "dungeonUpdated",
        message: `${actorId}游商访问完成；本次访问至多购买一件，陈列保持到离村`,
      },
    ],
  };
}
