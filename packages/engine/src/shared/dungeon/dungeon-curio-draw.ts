import { rejectDungeonCommand as refuse, dungeonUpdated as finish } from "./dungeon-result";
import type { DungeonFlow } from "./dungeon-resolution";
import { applyProvisionThreat } from "../../core/bosses/threat-stress";
import { dungeonCurioCatalogValid } from "./dungeon-curio-catalog";
import type { ApplyResult, GameState } from "../core/command";
import { createRng } from "../core/rng";
import { triggerDungeonPassive } from "./dungeon-passive";

/** 完整牌池只洗一次；Torch 先弃，随后才揭示顶牌，抽空不擅自洗回。 */
export function drawCurio(
  flow: DungeonFlow,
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
      const pressure = flow.pressure({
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
      const continued = flow.exploration(pressure);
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
    undefined,
    {
      kind: "curioDraw",
      actorId: heroId!,
      card: card.name,
      protected: protectedCard,
      startingStress: d.heroes.find((h) => h.id === heroId)?.stress,
    },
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
      const threat = applyProvisionThreat(flow, result.state, heroId, "torch");
      result = { ...threat, events: [...result.events, ...threat.events] };
    }
    return result;
  }
  let result: ApplyResult = { ...drawn, events: [...beforeEvents, ...drawn.events] };
  if (protectedCard && heroId) {
    const threat = applyProvisionThreat(flow, result.state, heroId, "torch", keepDrawnCurio);
    result = { ...threat, events: [...result.events, ...threat.events] };
  }
  return result;
}
