import { expeditionModes } from "./expedition-mode";
import { discardedProvisionEvent } from "./dungeon-result";
import { LOST_SHIPMENT, SUPPLY_RUN } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import { settleInventoryOverflow } from "../core/inventory-overflow";
import { wealdTaskActive } from "../../weald/quests/higher-task-effects";
import { beginShriekerReserveTheft, shriekerHigherThreatLevel } from "../../weald/bosses/hamlet";
import type { ApplyResult, Command, GameEvent, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { nextProvisionFace, PROVISION_FACES, PROVISION_LABELS } from "../trinkets/loot";
import type { ProvisionFace } from "../trinkets/loot";
import { beginTravelingMerchantsChoice } from "../hamlet/hamlet-traveling-merchants";
import {
  beginWarmUpProvisionTorchChoice,
  finishStartingProvisionsToExploration,
} from "../core/warm-up-starting-provisions";
import {
  isQuestProvisionId,
  questStartingPotionItems,
  questStartingProvisionOverflow,
  readQuestStartingPotions,
} from "../quest/quest-provisions";
import { scoutAheadPlanProblem } from "../hamlet/hamlet-scout-ahead";
import { readFinalBattlePlanAfterDarkestVictory } from "../../core/bosses/darkest/darkest-content";
import { rejectBattleCommand } from "../battle/battle";
import { beginCovePurifyProvisionFlip } from "../../cove/quests/p005-purify-the-eldritch-signs-provision-flip";
import { coveQuestActive } from "../../cove/quests/quest-active";
import { baitThemOutQuest } from "../../../../data/src/warrens/quests/p008-bait-them-out";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;

function baseProvisionIds() {
  return STANCES.flatMap((stance) =>
    [0, 1].map((i) => `dungeon-starting-provision:${stance}:${i}`),
  );
}

function bonusProvisionId(heroId: string, index: number) {
  return `dungeon-bonus-provision:${heroId}:${index}`;
}

export function finishQuestProvisionFlow(
  state: GameState,
  events: GameEvent[],
  skipTheft = false,
): ApplyResult {
  if (!skipTheft) {
    const theft = beginShriekerReserveTheft({ state, events });
    if (theft.pendingChoice) return theft;
  }
  const d = state.dungeon!;
  if (d.covePurifyProvisionFlip) {
    const flip = beginCovePurifyProvisionFlip({ ...state, dungeon: { ...d, pending: null } });
    return { ...flip, events: [...events, ...flip.events] };
  }
  if (d.nextQuestProvisionFaceChoice) {
    const merchant = beginTravelingMerchantsChoice({ ...state, dungeon: { ...d, pending: null } });
    return { ...merchant, events: [...events, ...merchant.events] };
  }
  if (d.warmUpStartingProvisionTorchChoice) {
    return beginWarmUpProvisionTorchChoice({ ...state, dungeon: { ...d, pending: null } }, events);
  }
  return finishStartingProvisionsToExploration(
    { ...state, dungeon: { ...d, pending: null } },
    events,
    "开局补给已入公共池，可以开始探索",
  );
}

function beginProvisionDiscard(state: GameState, events: GameEvent[]): ApplyResult {
  const d = state.dungeon!;
  const info = d.provisionDiscard;
  if (!info) return rejectBattleCommand(state, "缺少待丢弃补给上下文");
  const options = d
    .explorationSetup!.provisions.filter((provision) => !isQuestProvisionId(provision.id))
    .map((provision) => ({ id: provision.id, label: PROVISION_LABELS[provision.face] }));
  if (!options.length) return rejectBattleCommand(state, "补给池已满但没有可丢弃的既有补给");
  const pending = {
    id: `dungeon-provision-discard:${d.decision}`,
    prompt: `补给池将超过 16：选择要丢弃的既有补给（还需 ${info.remaining} 个；任务补给不可丢弃）`,
    options,
  };
  return {
    state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
    events,
    pendingChoice: pending,
  };
}

/** 任务补给溢出时由玩家选择丢弃哪些既有补给。 */
export function chooseProvisionDiscard(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  const info = d?.provisionDiscard;
  if (
    !d ||
    !info ||
    d.pending?.id !== choiceId ||
    !d.pending.options.some((option) => option.id === optionId)
  )
    return rejectBattleCommand(state, "丢弃补给的选择无效");
  const discarded = d.explorationSetup!.provisions.find((p) => p.id === optionId);
  if (!discarded) return rejectBattleCommand(state, "选择的补给不在公共池中");
  const provisions = d.explorationSetup!.provisions.filter((p) => p.id !== optionId);
  const remaining = info.remaining - 1;
  const nextDungeon = {
    ...d,
    explorationSetup: { ...d.explorationSetup!, provisions },
    provisionDiscard: { ...info, remaining },
  };
  const nextState: GameState = { ...state, dungeon: nextDungeon };
  const discardedEvent = discardedProvisionEvent("补给池超过 16", discarded);
  if (remaining > 0) return beginProvisionDiscard(nextState, [discardedEvent]);
  const { provisionDiscard: _finishedDiscard, ...finishedDungeon } = nextDungeon;
  void _finishedDiscard;
  const finalState: GameState = {
    ...nextState,
    dungeon: {
      ...finishedDungeon,
      pending: null,
      explorationSetup: {
        ...nextDungeon.explorationSetup!,
        provisions: [...provisions, ...info.questItems, ...(info.extraItems ?? [])],
      },
    },
  };
  return finishQuestProvisionFlow(finalState, [
    discardedEvent,
    {
      type: "dungeonUpdated",
      message: `补给池已满 16：按玩家选择丢弃既有补给后加入任务补给`,
    },
  ]);
}

/** 常规八颗掷前取消两颗。Wild/Radiant自选不消费RNG奖励逐颗加入至16。 */
export function setupDungeonProvisions(
  state: GameState,
  command: Extract<Command, { type: "rollDungeonProvisions" | "resolveChoice" }>,
): ApplyResult {
  const d = state.dungeon;
  if (
    d?.bossLocationSources &&
    d.unregisteredImminentThreatHold &&
    command.type === "rollDungeonProvisions"
  )
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "抽到的地点 Boss 尚未开放，保留结果等待后续支持",
        },
      ],
    };
  const final = d?.finalBattleProvisions === "awaiting";
  // 从村庄出发时已在出征准备登记。首趟由新掷骰命令启用，保留旧日志的原有时序。
  const flip = command.type === "rollDungeonProvisions" && command.covePurifyProvisionFlip === true;
  if (flip && (!d || final || !coveQuestActive(d, "quest:cove:p005")))
    return rejectBattleCommand(state, "只有海湾净化异界印记任务的开局补给可以翻为药水");
  const refuse = (): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message: "地牢开局补给上下文或选择无效" }],
  });
  if (
    !d ||
    (final && !readFinalBattlePlanAfterDarkestVictory(d)) ||
    scoutAheadPlanProblem(d.nextQuestRoomReveals) ||
    state.battle ||
    (final
      ? d.phase !== "inHamlet" ||
        !d.hamlet?.finalPreparation ||
        d.hamlet.phase !== "preparationComplete"
      : d.phase !== "awaitingProvisions") ||
    !d.explorationSetup ||
    ![4, 5].includes(d.explorationSetup.light) ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.cursor + 16) ||
    (d.mode !== "standard" && d.mode !== "radiant" && d.mode !== "stygian") ||
    (!final && d.layout.nodes.find((n) => n.id === d.position)?.kind !== "start") ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.id)).size !== 4 ||
    d.heroes.some((h) => !h.id || h.dead) ||
    STANCES.some((stance) => d.heroes.filter((h) => h.stance === stance).length !== 1) ||
    (!final && (d.exploration || d.questSummary || d.rooms.some((r) => r.revealed || r.cleared)))
  )
    return refuse();
  const normalBase = baseProvisionIds().filter(
    (id) => !(shriekerHigherThreatLevel(state) === 3 && id.endsWith(":1")),
  );
  const omitted = d.startingProvisionOmittedIds ?? [];
  if (
    d.nextQuestPartyProvisionDice !== undefined &&
    d.nextQuestPartyProvisionDice !== SUPPLY_RUN.bonusDice
  )
    return refuse();
  if (
    d.heroes.some(
      (h) =>
        h.nextQuestProvisionDice !== undefined &&
        (!Number.isSafeInteger(h.nextQuestProvisionDice) ||
          h.nextQuestProvisionDice < 0 ||
          !Number.isSafeInteger(h.nextQuestProvisionDice + 8)),
    )
  )
    return refuse();
  if (
    !Array.isArray(omitted) ||
    omitted.length > LOST_SHIPMENT.cancelledDice ||
    new Set(omitted).size !== omitted.length ||
    omitted.some((id) => !normalBase.includes(id)) ||
    (d.nextQuestLostShipment !== undefined && d.nextQuestLostShipment !== true) ||
    (!d.nextQuestLostShipment &&
      omitted.length !== 0 &&
      omitted.length !== LOST_SHIPMENT.cancelledDice)
  )
    return refuse();
  if (d.nextQuestLostShipment && !wealdTaskActive(state, 10)) {
    if (
      d.explorationSetup.provisions.length ||
      d.startingProvisionChoices ||
      omitted.length >= LOST_SHIPMENT.cancelledDice ||
      !Number.isSafeInteger(d.decision + 2)
    )
      return refuse();
    let cancelled = omitted;
    let cancelledLabel: string | undefined;
    if (command.type === "rollDungeonProvisions") {
      if (d.pending || omitted.length) return refuse();
    } else {
      if (
        !d.pending?.id.startsWith("dungeon-lost-shipment:") ||
        d.pending.id !== command.choiceId ||
        d.pending.actorId !== "party" ||
        !d.pending.options.some((o) => o.id === command.optionId) ||
        !baseProvisionIds().includes(command.optionId) ||
        omitted.includes(command.optionId)
      )
        return refuse();
      cancelled = [...omitted, command.optionId];
      cancelledLabel = d.pending.options.find((o) => o.id === command.optionId)!.label;
    }
    if (cancelled.length === LOST_SHIPMENT.cancelledDice) {
      const { nextQuestLostShipment: _plan, ...remaining } = d;
      void _plan;
      const rolled = setupDungeonProvisions(
        {
          ...state,
          dungeon: { ...remaining, pending: null, startingProvisionOmittedIds: cancelled },
        },
        { type: "rollDungeonProvisions" },
      );
      return rolled.events.some((e) => e.type === "commandRefused")
        ? refuse()
        : {
            ...rolled,
            events: [
              {
                type: "dungeonUpdated",
                message: `Lost Shipment：${cancelledLabel}；已取消 ${LOST_SHIPMENT.cancelledDice} 颗常规补给`,
              },
              ...rolled.events,
            ],
          };
    }
    const pending = {
      id: `dungeon-lost-shipment:${d.decision}`,
      actorId: "party",
      prompt: `Lost Shipment：掷骰前取消第${cancelled.length + 1}颗常规补给（共${LOST_SHIPMENT.cancelledDice}颗）`,
      options: STANCES.flatMap((stance, i) =>
        [0, 1].flatMap((index) => {
          const id = `dungeon-starting-provision:${stance}:${index}`;
          return cancelled.includes(id) || !normalBase.includes(id)
            ? []
            : [
                {
                  id,
                  label: `取消${["进攻", "防御", "远程", "支援"][i]}姿态英雄的第${index + 1}颗${index >= expeditionModes[d.mode].rolled ? "自选骰" : "掷出骰"}`,
                },
              ];
        }),
      ),
    };
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          startingProvisionOmittedIds: cancelled,
          pending,
          decision: d.decision + 1,
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `${cancelledLabel ? `Lost Shipment：${cancelledLabel}；` : ""}${pending.prompt}`,
        },
      ],
      pendingChoice: pending,
    };
  }
  const finish = (next: DungeonState, events: readonly GameEvent[]): ApplyResult => {
    const first = next.startingProvisionChoices?.[0];
    if (first) {
      const pending = {
        id: `dungeon-starting-provisions:${next.decision}`,
        actorId: first.actorId,
        prompt: `开局补给：${first.actorId}选择骰面（Wild / Radiant自选）`,
        options: PROVISION_FACES.map((face) => ({ id: face, label: PROVISION_LABELS[face] })),
      };
      return {
        state: {
          ...state,
          dungeon: {
            ...next,
            pending,
            decision: next.decision + 1,
            phase: final ? "inHamlet" : "awaitingProvisions",
          },
        },
        events,
        pendingChoice: pending,
      };
    }
    const { startingProvisionOmittedIds: _omitted, ...completed } = next;
    void _omitted;
    if (final)
      return {
        state: {
          ...state,
          dungeon: {
            ...completed,
            pending: null,
            phase: "inHamlet",
            finalBattleProvisions: "ready",
            decision: next.decision + 1,
          },
        },
        events: [
          ...events,
          {
            type: "dungeonUpdated",
            message: "最终战补给已入公共池；等待最终战部署，不进入地牢探索",
          },
        ],
      };
    const questInfo = questStartingProvisionOverflow(completed);
    const potionCount = readQuestStartingPotions(completed);
    const potionItems = potionCount > 0 ? questStartingPotionItems(potionCount) : [];
    const foodItems =
      completed.questDistribution?.questId === baitThemOutQuest.id
        ? Array.from({ length: baitThemOutQuest.startingFood }, (_, index) => ({
            id: `dungeon-quest-starting-food:${index}`,
            face: "food" as const,
          }))
        : [];
    const extraItems = [...potionItems, ...foodItems];
    const mergedProvisions: readonly { readonly id: string; readonly face: ProvisionFace }[] =
      questInfo.questItems.length > 0
        ? [...questInfo.provisions, ...questInfo.questItems]
        : (completed.explorationSetup?.provisions ?? []);
    const overflow = Math.max(0, mergedProvisions.length + extraItems.length - 16);
    if (overflow > 0 && !state.inventoryOverflow) {
      return beginProvisionDiscard(
        {
          ...state,
          dungeon: {
            ...completed,
            pending: null,
            provisionDiscard: {
              questItems: questInfo.questItems,
              extraItems,
              remaining: overflow,
            },
          },
        },
        [
          ...events,
          {
            type: "dungeonUpdated",
            message: `开局补给将超过 16：须丢弃 ${overflow} 个既有补给后再加入任务道具与额外${foodItems.length ? "食物" : " Potion"}`,
          },
        ],
      );
    }
    const questedDungeon: DungeonState = {
      ...completed,
      explorationSetup: {
        ...completed.explorationSetup!,
        provisions: [...mergedProvisions, ...extraItems],
      },
    };
    const questEvents: GameEvent[] = [
      ...(questInfo.questItems.length
        ? [
            {
              type: "dungeonUpdated" as const,
              message: `任务补给：加入 ${questInfo.questItems.length} 个（不可丢弃）`,
            },
          ]
        : []),
      ...(potionItems.length
        ? [
            {
              type: "dungeonUpdated" as const,
              message: `Disinfection：开局额外加入 ${potionItems.length} 枚公共池 Potion`,
            },
          ]
        : []),
      ...(foodItems.length
        ? [
            {
              type: "dungeonUpdated" as const,
              message: `Bait Them Out：开局额外获得 ${foodItems.length} 份食物`,
            },
          ]
        : []),
    ];
    const acquired: ApplyResult = {
      state: { ...state, dungeon: { ...questedDungeon, pending: null } },
      events: [...events, ...questEvents],
    };
    const overflowResult = settleInventoryOverflow(acquired, { type: "questProvisionFlow" });
    return overflowResult.pendingChoice
      ? overflowResult
      : finishQuestProvisionFlow(acquired.state, [...acquired.events]);
  };
  const provisions = d.explorationSetup.provisions;
  if (command.type === "rollDungeonProvisions") {
    if (d.pending || (d.startingProvisionChoices?.length ?? 0) || provisions.length)
      return refuse();
    const pool: { id: string; face: ProvisionFace }[] = [];
    const choices: { id: string; actorId: string }[] = [];
    const events: GameEvent[] = [];
    let cursor = d.cursor;
    for (const stance of STANCES) {
      const actorId = d.heroes.find((h) => h.stance === stance)!.id;
      const { rolled, chosen } = expeditionModes[d.mode];
      for (let index = 0; index < rolled + chosen; index++) {
        const id = `dungeon-starting-provision:${stance}:${index}`;
        if (
          wealdTaskActive(state, 10) ||
          omitted.includes(id) ||
          (shriekerHigherThreatLevel(state) === 3 && index === 1)
        )
          continue;
        if (index >= rolled) {
          choices.push({ id, actorId });
          continue;
        }
        const face = nextProvisionFace(state.seed, cursor++);
        events.push({
          type: "provisionRolled",
          actorId,
          face,
          message: `地牢开局补给：${face === "wild" ? "Wild，待选面" : PROVISION_LABELS[face]}`,
        });
        if (face === "wild") choices.push({ id, actorId });
        else pool.push({ id, face });
      }
    }
    // 常规每人2颗之后，按姿态顺序逐颗加入奖励骰；满16停，多余作废；奖励不受Radiant自选影响。
    let remainingSlots = 16 - (pool.length + choices.length);
    const heroes = d.heroes.map((hero) => {
      const bonus = hero.nextQuestProvisionDice;
      if (bonus === undefined) return hero;
      for (let index = 0; index < bonus; index++) {
        if (!state.inventoryOverflow && remainingSlots <= 0) break;
        const id = bonusProvisionId(hero.id, index);
        const face = nextProvisionFace(state.seed, cursor++);
        events.push({
          type: "provisionRolled",
          actorId: hero.id,
          face,
          message: `奖励补给骰：${face === "wild" ? "Wild，待选面" : PROVISION_LABELS[face]}`,
        });
        if (face === "wild") choices.push({ id, actorId: hero.id });
        else pool.push({ id, face });
        remainingSlots -= 1;
      }
      const { nextQuestProvisionDice: _removed, ...rest } = hero;
      void _removed;
      return rest;
    });
    // Supply Run是队伍奖励，不借用任一英雄身份；Wild由队伍选择，不受Radiant自选影响。
    for (
      let index = 0;
      index < (d.nextQuestPartyProvisionDice ?? 0) &&
      (state.inventoryOverflow || remainingSlots > 0);
      index++
    ) {
      const id = `dungeon-party-provision:${index}`;
      const face = nextProvisionFace(state.seed, cursor++);
      events.push({
        type: "provisionRolled",
        actorId: "party",
        face,
        message: `Supply Run队伍奖励补给骰：${face === "wild" ? "Wild，待选面" : PROVISION_LABELS[face]}`,
      });
      if (face === "wild") choices.push({ id, actorId: "party" });
      else pool.push({ id, face });
      remainingSlots--;
    }
    const {
      nextQuestPartyProvisionDice: _partyDice,
      nextQuestLostShipment: _shipment,
      ...consumed
    } = d;
    void _shipment;
    void _partyDice;
    return finish(
      {
        ...consumed,
        ...(flip ? { covePurifyProvisionFlip: true as const } : {}),
        cursor,
        heroes,
        startingProvisionChoices: choices,
        explorationSetup: { ...d.explorationSetup, provisions: pool },
      },
      events,
    );
  }
  const choices = d.startingProvisionChoices;
  const first = choices?.[0];
  const ids = [...provisions.map((p) => p.id), ...(choices ?? []).map((p) => p.id)];
  const expectedBase = wealdTaskActive(state, 10)
    ? []
    : normalBase.filter((id) => !omitted.includes(id));
  const bonusIds = ids.filter((id) => id.startsWith("dungeon-bonus-provision:"));
  const partyIds = ["dungeon-party-provision:0", "dungeon-party-provision:1"];
  if (
    !first ||
    !d.pending ||
    command.choiceId !== d.pending.id ||
    !d.pending.id.startsWith("dungeon-starting-provisions:") ||
    d.pending.actorId !== first.actorId ||
    !PROVISION_FACES.includes(command.optionId as ProvisionFace) ||
    !d.pending.options.some((o) => o.id === command.optionId) ||
    ids.length < expectedBase.length ||
    (!state.inventoryOverflow && ids.length > 16) ||
    new Set(ids).size !== ids.length ||
    expectedBase.some((id) => !ids.includes(id)) ||
    ids.some(
      (id) => !expectedBase.includes(id) && !bonusIds.includes(id) && !partyIds.includes(id),
    ) ||
    bonusIds.some((id) => !/^dungeon-bonus-provision:[^:]+:\d+$/.test(id)) ||
    provisions.some((p) => !PROVISION_FACES.includes(p.face)) ||
    choices!.some((c) =>
      partyIds.includes(c.id) ? c.actorId !== "party" : !d.heroes.some((h) => h.id === c.actorId),
    )
  )
    return refuse();
  return finish(
    {
      ...d,
      startingProvisionChoices: choices!.slice(1),
      explorationSetup: {
        ...d.explorationSetup,
        provisions: [...provisions, { id: first.id, face: command.optionId as ProvisionFace }],
      },
    },
    [
      {
        type: "provisionSelected",
        actorId: first.actorId,
        face: command.optionId as ProvisionFace,
        message: "地牢开局补给已选面，未重掷骰",
      },
    ],
  );
}
