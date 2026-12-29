import {
  hasUnfinishedObjectiveHere,
  missingObjectivePotion,
  readObjectiveRecoveryActions,
  readObjectiveRecoveryStepLabel,
} from "./objective-recovery";
import { basicQuests, readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { ApplyResult, GameState } from "../core/command";
import type { BattleArea } from "../battle/battle";
import type { DungeonState } from "./dungeon";
import {
  expeditionRoomDeckWithoutSetAside,
  readExpeditionRoomRegion,
} from "./expedition-room-catalog";
import { isQuestProvisionId, readObjectiveRecoveryProvision } from "../quest/quest-provisions";

const refuse = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});
const finish = (state: GameState, dungeon: DungeonState, message: string): ApplyResult => ({
  state: { ...state, dungeon },
  events: [{ type: "dungeonUpdated", message }],
  ...(dungeon.pending ? { pendingChoice: dungeon.pending } : {}),
});

export function readSetAsideRoomCardId(d: DungeonState): string | undefined {
  const quest = readBasicQuest(d.questDistribution);
  return quest && "setAsideRoomCardId" in quest ? quest.setAsideRoomCardId : d.setAsideRoomCardId;
}

export function readSetAsideRoomCardIds(d: DungeonState): readonly string[] {
  const quest = readBasicQuest(d.questDistribution);
  if (quest && "setAsideRoomCardIds" in quest) return quest.setAsideRoomCardIds;
  const single = readSetAsideRoomCardId(d);
  return single ? [single] : [];
}

/**
 * QUEST p10：目标房里的 Healing Fountain 在净化前不生效。
 * 只在「当前场地就是本任务旁置的目标房」时裁掉 `Healing Waters`（回合结束治疗），
 * 普通房间的同一板块仍 生效。
 */
export function objectiveRoomBattleAreas(
  areas: readonly BattleArea[],
  d: DungeonState,
): readonly BattleArea[] {
  const aside = readSetAsideRoomCardId(d);
  if (aside === undefined || d.roomCards?.active?.cardId !== aside) return areas;
  return areas.map((area) => {
    if (area.endTurnHeal === undefined) return area;
    if (area.endTurnHealPerHeroLevel) {
      const { endTurnHeal, endTurnHealPerHeroLevel, endTurnStress, endTurnStressName, ...rest } =
        area;
      void endTurnHeal;
      void endTurnHealPerHeroLevel;
      void endTurnStress;
      void endTurnStressName;
      return rest;
    }
    const { endTurnHeal: _heal, ...rest } = area;
    void _heal;
    return rest;
  });
}

function objectiveRecoveryQuestRef(d: DungeonState): string {
  const id = readBasicQuest(d.questDistribution)?.id;
  const page = id?.match(/^quest:p0?(\d+)$/)?.[1];
  return page ? `QUEST p${Number(page)}` : "任务卡 SPECIAL";
}

/** 出征旁置任务房间牌，随机遭遇堆只洗其余八张（QUEST p4）。 */
export function embarkSetAsideRoomCardId(questId: string): string | undefined {
  const quest = basicQuests.find((q) => q.id === questId);
  return quest && "setAsideRoomCardId" in quest ? quest.setAsideRoomCardId : undefined;
}

/** 出征时把本任务的旁置目标房从上一任务带回的洗牌堆里摘掉，其他牌序原样保留。 */
export function roomCardsForQuest(
  roomCards: NonNullable<DungeonState["roomCards"]>,
  questId: string,
): NonNullable<DungeonState["roomCards"]> {
  const quest = basicQuests.find((q) => q.id === questId);
  const aside: readonly string[] =
    quest && "setAsideRoomCardIds" in quest
      ? quest.setAsideRoomCardIds
      : quest && "setAsideRoomCardId" in quest
        ? [quest.setAsideRoomCardId]
        : [];
  return {
    ...roomCards,
    ...(aside.length && roomCards.deck
      ? { deck: roomCards.deck.filter((id) => !aside.includes(id)) }
      : {}),
    active: null,
  };
}

export function ruinsRoomDeckWithoutSetAside(
  cards: readonly { readonly id: string; readonly location: string; readonly boss?: boolean }[],
  setAsideRoomCardId?: string | readonly string[],
) {
  return expeditionRoomDeckWithoutSetAside(cards, "ruins", setAsideRoomCardId);
}

export function allRuinsRoomCardIds(
  d: Pick<DungeonState, "roomCards" | "setAsideRoomCardId" | "questDistribution">,
  activeCardId?: string,
) {
  const c = d.roomCards;
  if (!c) return [];
  const region = readExpeditionRoomRegion(d);
  const aside = readSetAsideRoomCardIds(d as DungeonState);
  const active = activeCardId ?? c.active?.cardId;
  const defaultDeck = expeditionRoomDeckWithoutSetAside(c.cards, region, aside);
  const inDeck = c.deck ?? defaultDeck;
  const ids = [...inDeck, ...(c.discard ?? [])];
  if (active && !ids.includes(active)) ids.push(active);
  for (const id of aside) if (!ids.includes(id)) ids.push(id);
  return ids;
}

/** 守卫战胜利后：Dem Bones 等须拾取目标才算清理（任务卡 SPECIAL RULES）。 */
export function beginDungeonObjectiveRoom(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const room = d.rooms.find((r) => r.id === d.position);
  const recovery = readObjectiveRecoveryActions(d);
  const active = d.roomResolution;
  // 旧版战后补人可能返回 ready。只允许继续当前房间已经登记的拾取记录。
  const previouslyJoined = d.phase === "ready" && hasUnfinishedObjectiveHere(d);
  if (
    (d.phase !== "awaitingRoom" && !previouslyJoined) ||
    d.pending ||
    room?.kind !== "objective" ||
    room.cleared ||
    d.mustLeaveRoomId === d.position
  )
    return refuse(state, "需要未清理的目标房与有效停点");
  if (!recovery) return refuse(state, "该任务目标房拾取规则尚未接线；不能假定已清理");
  if (!active || active.kind !== "objective" || active.roomId !== d.position || active.completed)
    return refuse(
      state,
      `目标房须先赢得守卫战，再花费行动${readObjectiveRecoveryStepLabel(d)}（${objectiveRecoveryQuestRef(d)}）`,
    );
  const remaining = active.actionsRemaining ?? 0;
  if (remaining <= 0) return refuse(state, "目标拾取已完成或状态无效");
  const heroes = d.heroes.filter((h) => !h.dead);
  if (!heroes.length) return refuse(state, "没有存活英雄可拾取目标");
  const id = `dungeon-objective-recover:${d.decision}`;
  const pending = missingObjectivePotion(d)
    ? {
        id,
        prompt: "任务药水已用尽，无法净化喷泉。本房保留为未清理，不获得经验。",
        options: [{ id: "leave-unpurified", label: "返回探索，可全员同意提前回村" }],
      }
    : initialObjectiveChoice(d, id, remaining, recovery);
  return finish(
    state,
    { ...d, phase: "awaitingRoom", decision: d.decision + 1, pending },
    missingObjectivePotion(d) ? pending.prompt : "等待英雄完成任务目标",
  );
}

function initialObjectiveChoice(d: DungeonState, id: string, remaining: number, recovery: number) {
  const heroes = d.heroes.filter((h) => !h.dead);
  const step = readObjectiveRecoveryStepLabel(d);
  const questRef = objectiveRecoveryQuestRef(d);
  return {
    id,
    prompt: `目标房 ${d.position}：选择 1 名英雄花费 1 行动${step}（剩余 ${remaining} / ${recovery}，${questRef}）`,
    options: heroes.map((h) => ({
      id: h.id,
      label: `${h.id} 花费 1 行动${step}`,
    })),
  };
}

/** 仅供核对旧存档中无法支付的英雄选择，当前可操作选项由日志重新计算。 */
export function previousUnpayableObjective(d: DungeonState) {
  const recovery = readObjectiveRecoveryActions(d);
  const remaining = d.roomResolution?.actionsRemaining;
  if (
    !recovery ||
    !remaining ||
    !d.pending?.id.startsWith("dungeon-objective-recover:") ||
    d.pending.options[0]?.id !== "leave-unpurified" ||
    !missingObjectivePotion(d)
  )
    return;
  return initialObjectiveChoice(d, d.pending.id, remaining, recovery);
}

export function chooseObjectiveRecovery(
  state: GameState,
  command: { readonly type: "resolveChoice"; readonly choiceId: string; readonly optionId: string },
): ApplyResult {
  const d = state.dungeon!;
  const active = d.roomResolution;
  const pending = d.pending;
  const recovery = readObjectiveRecoveryActions(d);
  if (
    d.phase !== "awaitingRoom" ||
    !pending?.id.startsWith("dungeon-objective-recover:") ||
    command.choiceId !== pending.id ||
    !recovery ||
    !active ||
    active.kind !== "objective" ||
    active.completed ||
    active.roomId !== d.position
  )
    return refuse(state, "目标拾取选择无效或已过期");
  if (
    command.optionId === "leave-unpurified" &&
    pending.options.some((o) => o.id === command.optionId) &&
    hasUnfinishedObjectiveHere(d) &&
    missingObjectivePotion(d)
  ) {
    const { roomResolution: _unpaid, ...rest } = d;
    void _unpaid;
    return finish(
      state,
      { ...rest, phase: "ready", pending: null },
      "本房未净化，不获得经验。可在掷探索骰前全员同意离开地牢。",
    );
  }
  const hero = d.heroes.find((h) => h.id === command.optionId);
  if (!hero || hero.dead) return refuse(state, "英雄无效或已死亡");
  const remaining = (active.actionsRemaining ?? 0) - 1;
  if (remaining < 0) return refuse(state, "目标拾取行动已用尽");
  const step = readObjectiveRecoveryStepLabel(d);
  const questRef = objectiveRecoveryQuestRef(d);
  // QUEST p10：首次净化额外消耗 1 个任务药水（不可丢弃）。
  const recoveryProvision = readObjectiveRecoveryProvision(d);
  let provisions = d.explorationSetup?.provisions ?? [];
  if (recoveryProvision && (active.actionsRemaining ?? 0) === recovery) {
    const index = provisions.findIndex(
      (provision) => isQuestProvisionId(provision.id) && provision.face === recoveryProvision,
    );
    if (index < 0) return refuse(state, `目标房${step}需要 1 个任务药水`);
    provisions = provisions.filter((_, position) => position !== index);
  }
  const withProvisions = (dungeon: DungeonState): DungeonState =>
    recoveryProvision && dungeon.explorationSetup
      ? { ...dungeon, explorationSetup: { ...dungeon.explorationSetup, provisions } }
      : dungeon;
  if (remaining > 0) {
    const nextPending = {
      id: `dungeon-objective-recover:${d.decision}`,
      prompt: `目标房 ${d.position}：再花费 1 行动${step}（剩余 ${remaining} / ${recovery}，${questRef}）`,
      options: d.heroes
        .filter((h) => !h.dead)
        .map((h) => ({ id: h.id, label: `${h.id} 花费 1 行动${step}` })),
    };
    return finish(
      state,
      withProvisions({
        ...d,
        decision: d.decision + 1,
        pending: nextPending,
        roomResolution: { ...active, actionsRemaining: remaining },
      }),
      `${hero.id} 已花费 1 行动${step}（${recovery - remaining}/${recovery}）`,
    );
  }
  return finish(
    state,
    withProvisions({
      ...d,
      pending: null,
      phase: d.heroes.some((h) => h.dead) ? "awaitingReplacement" : "ready",
      roomResolution: { ...active, actionsRemaining: 0, completed: true },
      rooms: d.rooms.map((r) => (r.id === d.position ? { ...r, cleared: true } : r)),
    }),
    `${hero.id} 完成${step}，目标房 ${d.position} 已清理（${questRef}）`,
  );
}

export function objectiveRoomResolutionAfterVictory(
  d: DungeonState,
  roomId: string,
): DungeonState["roomResolution"] {
  const recovery = readObjectiveRecoveryActions(d);
  if (!recovery) return undefined;
  return {
    kind: "objective",
    roomId,
    dungeonLevel: d.explorationSetup?.dungeonLevel ?? 1,
    resolvedHeroIds: [],
    actionsRemaining: recovery,
    completed: false,
  };
}

export function objectiveRoomClearsOnVictory(
  d: DungeonState,
  roomKind: string | undefined,
): boolean {
  if (roomKind !== "objective") return true;
  if (
    d.wealdHigherQuestOffers === "tasks-v1" &&
    d.questDistribution?.questId === "quest:weald:p011"
  )
    return d.wealdBurnedOakRoomIds?.includes(d.position) === true;
  return readObjectiveRecoveryActions(d) === undefined;
}
