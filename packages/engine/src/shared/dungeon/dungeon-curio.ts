import { readDungeonBossThreatScript } from "../../core/bosses/threat-script";
import { stressOnHeroProvisionUseFromBossThreat } from "../../core/bosses/threat-passive";
import { dungeonCurioCatalogValid } from "./dungeon-curio-catalog";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { createRng } from "../core/rng";
import { continueDungeonExploration } from "./dungeon-exploration";
import { replaceConditionQuirk } from "../core/conditions";
import { triggerDungeonPassive } from "./dungeon-passive";
import { resolveDungeonPressure } from "./dungeon-pressure";
import type { ProvisionFace } from "../trinkets/loot";
import { chooseTrinket } from "../trinkets/trinket-acquisition";
import { resolveCurioRows as resolveDungeonCurio } from "./dungeon-curio-effects";
import { applyBossThreatStressOnProvisionUse } from "../../core/bosses/threat-passive-runtime";
export { resolveDungeonCurio };

const refuse = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});
const finish = (state: GameState, dungeon: DungeonState, message: string): ApplyResult => ({
  state: { ...state, dungeon },
  events: [{ type: "dungeonUpdated", message }],
});

/** 完整牌池只洗一次；Torch 先弃，随后才揭示顶牌，抽空不擅自洗回。 */
export function drawDungeonCurio(
  state: GameState,
  rollId: string,
  optionId: string,
  keepDrawnCurio = false,
): ApplyResult {
  let d = state.dungeon!;
  const c = d.curio;
  const roomSource = d.curioRoom;
  const fromRoom =
    d.phase === "awaitingRoom" &&
    roomSource?.roomId === d.position &&
    roomSource.stage === "reward" &&
    rollId === `room-curio:${d.position}`;
  const roll = d.exploration?.rolls?.find(
    (r) => r.id === rollId && !r.resolved && r.face === "curio",
  );
  if (
    (!fromRoom && (!roll || d.phase !== "awaitingHazards")) ||
    !c ||
    !dungeonCurioCatalogValid(d) ||
    c.active
  )
    return refuse(state, "需要完整 24 张 Curio 与有效探索停点；未抽牌、未消费 Torch");
  const heroId = fromRoom ? "" : roll?.heroId;
  if (!fromRoom && (!heroId || !d.heroes.some((h) => h.id === heroId && !h.dead)))
    return refuse(state, "Curio 处理英雄无效；未抽牌或消耗 Torch");
  const available = [...(c.deck ?? c.cards.map((card) => card.id)), ...c.discard];
  if (
    available.length !== 24 ||
    new Set(available).size !== 24 ||
    available.some((id) => !c.cards.some((card) => card.id === id))
  )
    return refuse(state, "Curio 牌池不守恒，拒绝缩减牌堆");
  if (c.deck?.length === 0)
    return refuse(state, "Curio 已抽空；本次地牢不洗回弃牌，未消费 Torch；弃牌在回村时洗回");
  const protectedCard = optionId.startsWith("use:");
  const tokenId = optionId.slice(4);
  if (
    protectedCard
      ? !d.explorationSetup?.provisions.some((p) => p.id === tokenId && p.face === "torch")
      : optionId !== "draw"
  )
    return refuse(state, "必须在抽卡前选择使用 Torch 或直接抽牌");
  const beforeEvents: import("../core/command").GameEvent[] = [];
  if (!fromRoom && !d.pendingCurioDraw) {
    const passive = triggerDungeonPassive(d, state.seed, [heroId!], "beforeCurio");
    if (passive.status === "refused") return refuse(state, passive.reason);
    d = passive.dungeon;
    beforeEvents.push(...passive.events);
    if (d.heroes.some((h) => h.dead)) {
      const stopped = finish(
        state,
        { ...d, phase: "awaitingReplacement", pending: null, replacementResume: "exploration" },
        "Curio 交互前被动导致死亡，未抽卡、未扣 Torch",
      );
      return { ...stopped, events: [...beforeEvents, ...stopped.events] };
    }
    if (d.heroes.some((h) => h.stress === 10)) {
      const pressure = resolveDungeonPressure({
        ...state,
        dungeon: {
          ...d,
          phase: "blockedPressure",
          pressureSource: fromRoom ? "curioRoom" : "exploration",
          pending: null,
          pendingCurioDraw: {
            rollId,
            optionId,
            ...(keepDrawnCurio ? { keepDrawnCurio: true as const } : {}),
          },
        },
      });
      const continued = continueDungeonExploration(pressure);
      return { ...continued, events: [...beforeEvents, ...continued.events] };
    }
  }
  const deck = [...(c.deck ?? c.cards.map((card) => card.id))];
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
  const cardId = deck.shift()!;
  const card = c.cards.find((card) => card.id === cardId)!;
  const { pendingCurioDraw: _pendingDraw, ...ready } = d;
  void _pendingDraw;
  const drawn = finish(
    state,
    {
      ...ready,
      cursor,
      phase: "awaitingCurio",
      ...(fromRoom ? { curioRoom: { ...roomSource!, stage: "drawing" } } : {}),
      pending: null,
      ...(protectedCard
        ? {
            explorationSetup: {
              ...d.explorationSetup!,
              provisions: d.explorationSetup!.provisions.filter((p) => p.id !== tokenId),
            },
          }
        : {}),
      curio: {
        ...c,
        deck,
        active: {
          cardId,
          heroId: heroId!,
          rollId,
          protected: protectedCard,
          ...(fromRoom ? { roomId: d.position } : {}),
        },
      },
    },
    `${fromRoom ? "房间 Curio" : heroId} ${protectedCard ? `先弃 ${tokenId}，忽略已核实负面效果；` : "未用 Torch；"}抽到 ${cardId} ${card.name}（印刷 p${card.source.page}）`,
  );
  if (fromRoom) {
    const pending = {
      id: `dungeon-room-curio-hero:${d.decision}`,
      prompt: "选择处理已揭示房间 Curio 的英雄",
      options: d.heroes.filter((h) => !h.dead).map((h) => ({ id: h.id, label: h.id })),
    };
    let result: ApplyResult = {
      ...drawn,
      state: {
        ...drawn.state,
        dungeon: { ...drawn.state.dungeon!, pending, decision: d.decision + 1 },
      },
      events: [...beforeEvents, ...drawn.events],
      pendingChoice: pending,
    };
    if (protectedCard && heroId) {
      const threat = applyBossThreatStressOnProvisionUse(result.state, heroId, "torch");
      result = { ...threat, events: [...result.events, ...threat.events] };
    }
    return result;
  }
  let result: ApplyResult = { ...drawn, events: [...beforeEvents, ...drawn.events] };
  if (protectedCard && heroId) {
    const threat = applyBossThreatStressOnProvisionUse(
      result.state,
      heroId,
      "torch",
      keepDrawnCurio,
    );
    result = { ...threat, events: [...result.events, ...threat.events] };
  }
  return result;
}

/** Wild 的决定沿用已掷骰，整卡奖励在选择完成后提交一次。 */
export function resolveDungeonCurioProvisionChoice(
  state: GameState,
  face: ProvisionFace,
): ApplyResult {
  const d = state.dungeon!;
  if (d.phase !== "awaitingCurio" || d.curio?.active?.provisionFace !== "wild")
    return refuse(state, "当前没有 Curio Wild 待选决定");
  return resolveDungeonCurio({
    ...state,
    dungeon: {
      ...d,
      pending: null,
      curio: { ...d.curio, active: { ...d.curio.active, provisionFace: face } },
    },
  });
}

export function resolveDungeonConditionChoice(state: GameState, optionId: string): ApplyResult {
  const d = state.dungeon!;
  if (!d.conditions) return refuse(state, "缺少疾病 / 怪癖池");
  const applied = replaceConditionQuirk(d.conditions, d.heroes, optionId);
  if (applied.status === "refused") return refuse(state, applied.reason);
  return resolveDungeonCurio({
    ...state,
    dungeon: { ...d, conditions: applied.pool, heroes: applied.heroes, pending: null },
  });
}

export function resolveDungeonTrinketChoice(state: GameState, optionId: string): ApplyResult {
  const d = state.dungeon!;
  if (!d.trinkets || d.phase !== "awaitingCurio" || !d.curio?.active?.trinketApplied)
    return refuse(state, "当前没有 Curio 饰品待选");
  const chosen = chooseTrinket(d.trinkets, d.heroes, optionId);
  if (chosen.status === "refused") return refuse(state, chosen.reason);
  return resolveDungeonCurio({ ...state, dungeon: { ...d, trinkets: chosen.pool, pending: null } });
}

/** 旧版在火把触发威胁后丢失续接点。只接受同一名英雄、同一颗尚未结算的奇物骰。 */
export function canResumeDrawnCurio(d: DungeonState): boolean {
  const active = d.curio?.active;
  if (
    !active?.protected ||
    active.roomId ||
    d.phase !== "awaitingHazards" ||
    d.pressureSource !== "exploration" ||
    !d.pending
  )
    return false;
  const choice = d.pending;
  const selecting =
    choice.id.startsWith("dungeon-die:") && choice.options.some((o) => o.id === active.rollId);
  const resolving =
    choice.id.startsWith("dungeon-hazard:") && choice.id.endsWith(":" + active.rollId);
  return (
    (selecting || resolving) &&
    d.exploration?.rolls?.some(
      (roll) =>
        !roll.resolved &&
        roll.face === "curio" &&
        roll.id === active.rollId &&
        roll.heroId === active.heroId,
    ) === true
  );
}

/** 仅给真实的探索奇物火把选择加续接标记，不改变其它危险或历史日志。 */
export function protectingCurioRoll(
  d: DungeonState | undefined,
  choiceId: string,
  optionId: string,
): boolean {
  if (
    !d ||
    d.phase !== "awaitingHazards" ||
    d.pending?.id !== choiceId ||
    !choiceId.startsWith("dungeon-hazard:") ||
    !optionId.startsWith("use:")
  )
    return false;
  const threat = readDungeonBossThreatScript(d);
  if (!threat || stressOnHeroProvisionUseFromBossThreat(threat, "torch") <= 0) return false;
  return (
    d.exploration?.rolls?.some(
      (r) => !r.resolved && r.face === "curio" && choiceId.endsWith(":" + r.id),
    ) === true
  );
}
