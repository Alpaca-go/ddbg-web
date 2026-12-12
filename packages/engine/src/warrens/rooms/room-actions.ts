import { readCompletedWarrensOrdinaryRule } from "./room-active-effect";
import type { ApplyResult, GameEvent, GameState, PendingChoice } from "../../shared/core/command";
import { rejectBattleCommand, type BattleState } from "../../shared/battle/battle";
import { gainDisease, replaceConditionQuirk } from "../../shared/core/conditions";
import { readHeroPassiveDefence } from "../../shared/battle/battle-skill-status";
import {
  endAfterCasualties,
  finishTurn,
  newlyDefeatedIds,
  removeCasualties,
} from "../../shared/dungeon/encounter";
import { settleInventoryOverflow } from "../../shared/core/inventory-overflow";
import { PROVISION_FACES, PROVISION_LABELS, type ProvisionFace } from "../../shared/trinkets/loot";
import { isQuestProvisionId } from "../../shared/quest/quest-provisions";
import {
  drawTrinketAtLevel,
  trinketDeck,
  withTrinketLevelPartition,
} from "../../shared/trinkets/trinket-acquisition";
import { openBattleTrinketChoice } from "../../shared/battle/battle-trinket";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import trinketFile from "../../../../data/normalized/corebox/trinket.json";
import { warrensMechanicsActive } from "../mechanics";
import { applyBlightToEntity } from "./room-effects-runtime";
import { readWarrensStygianRule } from "./stygian-room-effects";

const trinketCatalog = () => normalizedTrinketFileSchema.parse(trinketFile).cards;

type RoomChoice = Extract<NonNullable<BattleState["pending"]>, { type: "warrensRoom" }>["step"];

function openChoice(
  result: ApplyResult,
  actorId: string,
  type: RoomChoice,
  remaining: number,
  prompt: string,
  options: PendingChoice["options"],
  rewardLevel?: 1 | 2 | 3,
): ApplyResult {
  const b = result.state.battle!;
  const choice = { id: "warrens-room:" + b.choiceCursor, actorId, prompt, options };
  return {
    state: {
      ...result.state,
      battle: {
        ...b,
        choiceCursor: b.choiceCursor + 1,
        pending: {
          type: "warrensRoom",
          step: type,
          actorId,
          remaining,
          choice,
          ...(rewardLevel ? { rewardLevel } : {}),
        },
      },
    },
    events: result.events,
    pendingChoice: choice,
  };
}

export function openWarrensAuraChoice(
  result: ApplyResult,
  actorId: string,
  options: readonly string[],
): ApplyResult {
  return openQuirkChoice(result, actorId, "warrensAuraQuirk", 0, options);
}

function openQuirkChoice(
  result: ApplyResult,
  actorId: string,
  type: "warrensAuraQuirk" | "warrensTrashQuirk",
  provisions: number,
  options: readonly string[],
): ApplyResult {
  return openChoice(
    result,
    actorId,
    type,
    provisions,
    "选择要替换的正面怪癖",
    options.map((id) => ({
      id,
      label: result.state.battle!.conditions!.quirks.find((q) => q.id === id)!.name,
    })),
  );
}

function chooseTrashProvision(
  result: ApplyResult,
  actorId: string,
  remaining: number,
): ApplyResult {
  return openChoice(
    result,
    actorId,
    "warrensTrashProvision",
    remaining,
    "Trash Search：选择补给（剩余 " + remaining + "）",
    PROVISION_FACES.map((face) => ({ id: face, label: PROVISION_LABELS[face] })),
  );
}

function chooseShiniesCost(
  result: ApplyResult,
  actorId: string,
  remaining: number,
  rewardLevel: 1 | 2 | 3,
): ApplyResult {
  return openChoice(
    result,
    actorId,
    "warrensShiniesCost",
    remaining,
    "Shinies：选择要弃置的补给（剩余 " + remaining + "）",
    result.state
      .battle!.provisions!.filter(({ id }) => !isQuestProvisionId(id))
      .map(({ id, face }) => ({
        id,
        label: PROVISION_LABELS[face],
      })),
    rewardLevel,
  );
}

export function beginWarrensRoomAction(
  state: GameState,
  actorId: string,
  kind: "trashSearch" | "putridSewerage",
): ApplyResult {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const actor = b?.entities.find((entity) => entity.id === actorId);
  const area = b?.areas.find((entry) => entry.id === actor?.areaId);
  const rule =
    readWarrensStygianRule(state.dungeon, kind) ??
    readCompletedWarrensOrdinaryRule(state.dungeon, kind);
  if (
    !warrensMechanicsActive(state) ||
    !rule ||
    !b ||
    !actor ||
    actor.side !== "hero" ||
    actor.dead ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.mustMove ||
    turn.actions < rule.actions ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.provisions
  )
    return rejectBattleCommand(state, "房间交互需要当前存活英雄、足够行动和完整补给池");

  const paid: GameState = {
    ...state,
    battle: {
      ...b,
      encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - rule.actions } },
    },
  };
  if (rule.kind === "putridSewerage") {
    if (
      !area?.warrensShinies ||
      b.entities.some((e) => e.side === "monster" && !e.dead && e.areaId === area.id) ||
      b.provisions.filter(({ id }) => !isQuestProvisionId(id)).length < rule.provisionCost ||
      !b.trinkets ||
      !b.loot ||
      !state.dungeon?.explorationSetup?.dungeonLevel
    )
      return rejectBattleCommand(state, "Shinies 需要绿星区无怪物、足够普通补给和饰品牌池");
    const level = state.dungeon.explorationSetup.dungeonLevel;
    const levels: readonly (1 | 2 | 3)[] = level === 1 ? [2, 1] : level === 2 ? [3, 2] : [3];
    const catalog = trinketCatalog();
    const available = levels.filter((rewardLevel) => {
      const pool = withTrinketLevelPartition(b.trinkets!, rewardLevel, catalog);
      return !pool.incoming && !!trinketDeck(pool, rewardLevel)?.deck.length;
    });
    if (!available.length) return rejectBattleCommand(state, "Shinies 需要奖励等级仍有可抽饰品");
    const result = { state: paid, events: [] };
    return available.length === 1
      ? chooseShiniesCost(result, actorId, rule.provisionCost, available[0]!)
      : openChoice(
          result,
          actorId,
          "warrensShiniesRewardLevel",
          rule.provisionCost,
          "Shinies：选择饰品奖励",
          available.map((rewardLevel) => ({
            id: String(rewardLevel),
            label:
              rewardLevel === level ? `抽同级饰品并获得 ${rule.fallbackGold} 金` : "抽高一级饰品",
          })),
        );
  }
  if (
    !area?.warrensTrashSearch ||
    (!state.inventoryOverflow && b.provisions.length + rule.provisions > 16)
  )
    return rejectBattleCommand(state, "Trash Search 需要英雄位于橙星区且有补给空间");
  const defence = readHeroPassiveDefence(b, actor);
  if (!b.conditions || !defence)
    return rejectBattleCommand(state, "Trash Search 需要疾病牌池和英雄免疫资料");
  if (defence.diseaseImmune)
    return chooseTrashProvision({ state: paid, events: [] }, actorId, rule.provisions);
  const gained = gainDisease(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    actorId,
    state.seed,
    b.rngCursor,
    b,
  );
  if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
  const entities = b.entities.map((e) => gained.heroes.find((h) => h.id === e.id) ?? e);
  const result: ApplyResult = {
    state: {
      ...paid,
      battle: { ...paid.battle!, entities, conditions: gained.pool, rngCursor: gained.cursor },
    },
    events: [
      {
        type: "diseaseAcquired",
        entityId: actorId,
        diseaseId: gained.diseaseId,
        ...(gained.quirkId ? { quirkId: gained.quirkId } : {}),
        message: "Trash Search：结算疾病",
      },
    ],
  };
  if (gained.replaceOptions)
    return openQuirkChoice(
      result,
      actorId,
      "warrensTrashQuirk",
      rule.provisions,
      gained.replaceOptions,
    );
  const cleared = removeCasualties(result, newlyDefeatedIds(b, entities));
  return (
    endAfterCasualties(cleared) ??
    (entities.find((e) => e.id === actorId)?.dead
      ? finishTurn(cleared.state, actorId, cleared.events)
      : chooseTrashProvision(cleared, actorId, rule.provisions))
  );
}

export function resolveWarrensRoomChoice(state: GameState, optionId: string): ApplyResult {
  const b = state.battle!;
  const pending = b.pending;
  if (pending?.type !== "warrensRoom") return rejectBattleCommand(state, "房间待选已失效");
  if (!pending.choice.options.some((o) => o.id === optionId))
    return rejectBattleCommand(state, "房间选项无效");
  const { actorId, remaining } = pending;
  let next: GameState = { ...state, battle: { ...b, pending: null } };
  if (pending.step === "warrensShiniesRewardLevel") {
    return chooseShiniesCost(
      { state: next, events: [] },
      actorId,
      remaining,
      Number(optionId) as 1 | 2 | 3,
    );
  }
  if (pending.step === "warrensShiniesCost") {
    const rewardLevel = pending.rewardLevel;
    if (!rewardLevel) return rejectBattleCommand(state, "Shinies 奖励等级缺失");
    next = {
      ...next,
      battle: {
        ...b,
        pending: null,
        provisions: b.provisions!.filter(({ id }) => id !== optionId),
      },
    };
    if (remaining > 1)
      return chooseShiniesCost({ state: next, events: [] }, actorId, remaining - 1, rewardLevel);
    const result = finishShinies(next, actorId, rewardLevel);
    return result.events.some((e) => e.type === "commandRefused") ? { ...result, state } : result;
  }
  if (pending.step === "warrensTrashProvision") {
    const face = optionId as ProvisionFace;
    next = {
      ...next,
      battle: {
        ...b,
        pending: null,
        provisions: [...b.provisions!, { id: "warrens-trash:" + b.choiceCursor, face }],
      },
    };
    const result: ApplyResult = {
      state: next,
      events: [
        {
          type: "roomInteractionResolved",
          actorId,
          message: "Trash Search：获得 " + PROVISION_LABELS[face],
        },
      ],
    };
    if (remaining > 1) return chooseTrashProvision(result, actorId, remaining - 1);
    const finish = b.encounter?.turn.type === "hero" && b.encounter.turn.actions === 0;
    const settled = settleInventoryOverflow(
      result,
      finish ? { type: "finishTurn", actorId } : { type: "result" },
    );
    return finish && !settled.pendingChoice
      ? finishTurn(settled.state, actorId, settled.events)
      : settled;
  }
  if (!b.conditions) return rejectBattleCommand(state, "缺少怪癖牌池");
  const applied = replaceConditionQuirk(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    optionId,
  );
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  next = {
    ...next,
    battle: {
      ...b,
      pending: null,
      conditions: applied.pool,
      entities: b.entities.map((e) => applied.heroes.find((h) => h.id === e.id) ?? e),
    },
  };
  const events: GameEvent[] = [
    { type: "roomInteractionResolved", actorId, message: "已替换正面怪癖" },
  ];
  return pending.step === "warrensAuraQuirk"
    ? finishTurn(next, actorId, events, false, true)
    : chooseTrashProvision({ state: next, events }, actorId, remaining);
}

function finishShinies(state: GameState, actorId: string, rewardLevel: 1 | 2 | 3): ApplyResult {
  const rule =
    readWarrensStygianRule(state.dungeon, "putridSewerage") ??
    readCompletedWarrensOrdinaryRule(state.dungeon, "putridSewerage");
  const level = state.dungeon?.explorationSetup?.dungeonLevel;
  if (!rule || !level) return rejectBattleCommand(state, "Shinies 规则已失效");
  const blight = applyBlightToEntity(
    state,
    actorId,
    rule.rewardBlightStacks,
    rule.rewardBlightDuration,
    "Shinies",
    [],
  );
  if (blight.events.some((e) => e.type === "commandRefused")) return blight;
  const live = blight.state.battle!;
  const drawn = drawTrinketAtLevel(
    live.trinkets!,
    live.entities
      .filter((e) => e.side === "hero")
      .map((h) => ({
        id: h.id,
        dead: h.dead,
        ...(h.heroLevel === undefined ? {} : { level: h.heroLevel }),
      })),
    actorId,
    rewardLevel,
    state.seed,
    live.rngCursor,
    trinketCatalog(),
  );
  if (drawn.status === "refused") return rejectBattleCommand(state, drawn.reason);
  return openBattleTrinketChoice(
    {
      ...blight.state,
      battle: {
        ...live,
        trinkets: drawn.pool,
        rngCursor: drawn.cursor,
        warrensShiniesReward: true,
        ...(level === rewardLevel
          ? { loot: { ...live.loot!, gold: live.loot!.gold + rule.fallbackGold } }
          : {}),
      },
    },
    actorId,
    "Shinies：抽 1 张饰品",
    blight.events,
  );
}
