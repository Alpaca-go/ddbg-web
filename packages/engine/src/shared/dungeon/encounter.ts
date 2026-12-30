import {
  removeCasualties as removeCasualtiesStep,
  endAfterCasualties as endAfterCasualtiesStep,
  finishBattle,
} from "./encounter-casualties";
import { finishTurn as finishTurnStep } from "./encounter-turn-end";
import {
  finishTurnStartAfterStatus as finishTurnStartAfterStatusStep,
  completeTurnStart as completeTurnStartStep,
} from "./encounter-turn-start";
import {
  advanceAfterRound as advanceAfterRoundStep,
  startRound,
  finishEncounterRound,
} from "./encounter-round";
import {
  recordEncounterSkill as recordEncounterSkillStep,
  recordMonsterSkill as recordMonsterSkillStep,
} from "./encounter-skills";
import { ensurePackHooksRegistered } from "../core/registry";
import {
  packEntityExcludedFromStanceTrack,
  packEntityHasNoInitiative,
  packIsLivingCombatMonster,
  runPackBattleStartAfterLoot,
  runPackAfterFirstRoundDeckDealt,
  runPackBattleStartStage,
} from "../core/encounter-pack-hooks";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import type { BattleEntity } from "../battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { SkillTargetSide } from "../../core/heroes/hero-skill";
import { statusStackProblem } from "../core/status";
import { resolveBattlePressure } from "../core/pressure";
import { beginResolveTurn } from "../core/resolve-trigger";
import { placeBattleLoot } from "../trinkets/loot";
import { isInvokingMonster } from "../../core/rooms/ruins-08-invocation-chamber-battle";
import { ceaseThreatForBossCombat } from "../../core/bosses/encounter-rules";
import { applyBossThreatMarkedForDeathOnBattleStart } from "../../core/bosses/threat-passive-runtime";
import { applyHeartOfDarknessImpendingDoomOnBattleStart } from "../../core/bosses/final/heart-of-darkness-impending-doom";
import { isAbsoluteNothingnessEntity } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { applyFanaticIPyreBattleStart } from "../../core/bosses/fanatic/fanatic-i-combat-runtime";
import { applyNecromancerIIArmyBattleStart } from "../../core/bosses/necromancer/necromancer-ii-army";
import { readCollectorIRoomLootPlacement } from "../../core/bosses/collector/collector-i-room-runtime";
import { readProphetIRoomD10Binding } from "../../core/bosses/prophet/prophet-i-room-runtime";
import {
  STANCES,
  type EncounterState,
  type EncounterCommand,
  currentFinalActor,
  encounterEvent,
} from "./encounter-state";
export {
  type EncounterState,
  type EncounterCommand,
  type EncounterEvent,
  encounterSkillProblem,
  newlyDefeatedIds,
} from "./encounter-state";

/** 旧入口也可直接调用。只在进入遭遇流程时装配扩展，内部步骤依赖已登记的钩子。 */
function withPackHooks<Args extends unknown[], Result>(step: (...args: Args) => Result) {
  return (...args: Args): Result => {
    ensurePackHooksRegistered();
    return step(...args);
  };
}

export const removeCasualties = withPackHooks(removeCasualtiesStep);
export const endAfterCasualties = withPackHooks(endAfterCasualtiesStep);
export const finishTurn = withPackHooks(finishTurnStep);
export const finishTurnStartAfterStatus = withPackHooks(finishTurnStartAfterStatusStep);
export const completeTurnStart = withPackHooks(completeTurnStartStep);
export const advanceAfterRound = withPackHooks(advanceAfterRoundStep);
export const recordEncounterSkill = withPackHooks(recordEncounterSkillStep);
export const recordMonsterSkill = withPackHooks(recordMonsterSkillStep);

export { nextBattleRoll } from "../battle/battle-roll";

/** 状态代币缺 duration 时，不跳过回合开始结算继续运行。 */
function unsupportedTurnStart(entity: BattleEntity): boolean {
  if (entity.statusStacks !== undefined)
    return (
      statusStackProblem(entity.statusStacks) !== null ||
      entity.stress === 10 ||
      (entity.side === "hero" &&
        entity.life === undefined &&
        entity.statusStacks.some(
          (stack) => (stack.kind === "bleed" || stack.kind === "blight") && stack.amount! > 0,
        ))
    );
  return (
    entity.bleed.length > 0 ||
    entity.blight.length > 0 ||
    (entity.buffStacks ?? 0) > 0 ||
    (entity.debuffStacks ?? 0) > 0 ||
    (entity.markStacks ?? 0) > 0 ||
    entity.guard ||
    (entity.protection === true && entity.innateProtection !== true) ||
    entity.riposte === true ||
    entity.stress === 10
  );
}

/** 只读阵营候选，查询时无需知道牌堆的下一张牌。 */
export function readInitiativeActor(state: GameState, side: SkillTargetSide) {
  ensurePackHooksRegistered();
  const battle = state.battle;
  const encounter = battle?.encounter;
  if (!battle || encounter?.turn.type !== "awaitingInitiative") return undefined;
  const eligible = battle.entities
    .filter(
      (entity) =>
        !entity.dead &&
        entity.side === side &&
        !encounter.actedIds.includes(entity.id) &&
        !isAbsoluteNothingnessEntity(entity) &&
        !packEntityHasNoInitiative(state, entity),
    )
    .sort((left, right) => STANCES.indexOf(left.stance!) - STANCES.indexOf(right.stance!));
  if (eligible[0] || side === "hero") return eligible[0];
  const final = currentFinalActor(state);
  return final?.actionsPerRound === "special"
    ? battle.entities.find((entity) => !entity.dead && entity.monsterCardId === final.cardId)
    : undefined;
}

export function readRevealedInitiative(
  previous: readonly SkillTargetSide[],
  events: readonly GameEvent[],
): readonly SkillTargetSide[] {
  let revealed = previous;
  for (const event of events) {
    if (event.type === "roundStarted") revealed = [];
    if ((event.type === "turnStarted" || event.type === "initiativeDiscarded") && event.side)
      revealed = [...revealed, event.side];
  }
  return revealed;
}

export function applyEncounterCommand(state: GameState, command: EncounterCommand): ApplyResult {
  ensurePackHooksRegistered();
  const battle = state.battle;
  if (!battle) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  if (battle.shuffleIntents.length > 0)
    return rejectBattleCommand(state, "位移意图尚未应用，不能继续遭遇战");
  if (command.type === "startBattle") {
    if (battle.encounter) return rejectBattleCommand(state, "遭遇战已经开始");
    if (
      battle.entities.some(
        (entity) => entity.side === "hero" && !entity.dead && entity.stress === 10,
      )
    ) {
      const pressure = resolveBattlePressure({ state, events: [] });
      if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
      const started = applyEncounterCommand(pressure.state, command);
      return { ...started, events: [...pressure.events, ...started.events] };
    }
    const living = battle.entities.filter((entity) => !entity.dead);
    const livingHeroes = living.filter((entity) => entity.side === "hero").length;
    // 最终战各形态之间不补人，阵亡者不参与先攻；只要求至少一名英雄存活。
    if (state.dungeon?.finalFormSequence?.status === "fighting") {
      if (livingHeroes === 0) return rejectBattleCommand(state, "最终战全员阵亡，不能开始下一形态");
    } else if (livingHeroes !== 4) return rejectBattleCommand(state, "普通遭遇战需要 4 名存活英雄");
    for (const side of ["hero", "monster"] as const) {
      const occupied = new Set<number>();
      for (const entity of living.filter((entry) => entry.side === side)) {
        if (
          side === "monster" &&
          (isAbsoluteNothingnessEntity(entity) || packEntityExcludedFromStanceTrack(entity))
        )
          continue;
        const width = side === "hero" ? 1 : entity.stanceSlots;
        const position = STANCES.indexOf(entity.stance!);
        if (position < 0 || (width !== 1 && width !== 2) || position + width > 4)
          return rejectBattleCommand(state, "姿态或怪物占格数尚未核实 / 超出轨道");
        for (let slot = position; slot < position + width; slot += 1) {
          if (occupied.has(slot)) return rejectBattleCommand(state, "同阵营姿态位重叠");
          occupied.add(slot);
        }
      }
    }
    if (!living.some(packIsLivingCombatMonster)) {
      return finishBattle(
        {
          ...state,
          battle: {
            ...battle,
            encounter: { round: 1, deck: [], actedIds: [], turn: { type: "awaitingInitiative" } },
          },
        },
        "victory",
        [],
      );
    }
    if (living.some(unsupportedTurnStart))
      return rejectBattleCommand(state, "回合开始状态 / 压力检定尚未接入");
    const prophetBinding = readProphetIRoomD10Binding(state);
    if (prophetBinding.status === "refused")
      return rejectBattleCommand(state, prophetBinding.message);
    const room = runPackBattleStartStage("preBoss", state, command);
    if (room.events.some((e) => e.type === "commandRefused")) return room;
    const threat = applyBossThreatMarkedForDeathOnBattleStart(ceaseThreatForBossCombat(room.state));
    const marked = { ...threat, events: [...room.events, ...threat.events] };
    if (marked.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: marked.events };
    const pyre = applyFanaticIPyreBattleStart(marked.state);
    if (pyre.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: [...marked.events, ...pyre.events] };
    const afterPyre = runPackBattleStartStage("afterPyre", pyre.state);
    if (afterPyre.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: [...marked.events, ...pyre.events, ...afterPyre.events] };
    const army = applyNecromancerIIArmyBattleStart(afterPyre.state);
    if (army.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [...marked.events, ...pyre.events, ...afterPyre.events, ...army.events],
      };
    const afterArmy = runPackBattleStartStage("afterArmy", army.state);
    if (afterArmy.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...afterPyre.events,
          ...army.events,
          ...afterArmy.events,
        ],
      };
    const impendingDoom = applyHeartOfDarknessImpendingDoomOnBattleStart(afterArmy.state);
    if (impendingDoom.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...afterPyre.events,
          ...army.events,
          ...afterArmy.events,
          ...impendingDoom.events,
        ],
      };
    const afterDoom = runPackBattleStartStage("afterImpendingDoom", impendingDoom.state);
    const coveStart = afterDoom.state;
    const collectorLoot = readCollectorIRoomLootPlacement(coveStart);
    if (collectorLoot.status === "refused")
      return rejectBattleCommand(state, collectorLoot.message);
    const deployed = placeBattleLoot(
      coveStart.battle!,
      state.seed,
      collectorLoot.status === "ready" ? collectorLoot.placements : undefined,
    );
    if (!deployed)
      return rejectBattleCommand(state, "战利品池必须保留十枚真实实例的可用 / 已拾取分区");
    const afterLoot = runPackBattleStartAfterLoot(coveStart, deployed, command);
    if (afterLoot.events.some((event) => event.type === "commandRefused")) {
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...afterPyre.events,
          ...army.events,
          ...afterArmy.events,
          ...impendingDoom.events,
          ...afterDoom.events,
          ...afterLoot.events,
        ],
      };
    }
    const next = startRound(state.seed, afterLoot.state.battle!, 1, afterLoot.state);
    const afterDeck = runPackAfterFirstRoundDeckDealt({ ...afterLoot.state, battle: next });
    if (afterDeck.events.some((event) => event.type === "commandRefused")) {
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...afterPyre.events,
          ...army.events,
          ...afterArmy.events,
          ...impendingDoom.events,
          ...afterDoom.events,
          ...afterLoot.events,
          ...afterDeck.events,
        ],
      };
    }
    return {
      state: afterDeck.state,
      events: [
        ...marked.events,
        ...pyre.events,
        ...afterPyre.events,
        ...army.events,
        ...afterArmy.events,
        ...impendingDoom.events,
        ...afterDoom.events,
        ...afterLoot.events,
        ...afterDeck.events,
        ...(collectorLoot.status === "ready"
          ? [
              {
                type: "dungeonUpdated" as const,
                message: `Collector Room：指定区域布置 ${deployed.loot!.placed.length} 个宝箱（有限堆抽空即止）`,
              },
            ]
          : []),
        encounterEvent(next, "roundStarted", "开始第 1 轮"),
      ],
    };
  }
  const encounter = battle.encounter;
  if (!encounter || encounter.turn.type === "finished" || encounter.turn.type === "halted")
    return rejectBattleCommand(state, "遭遇战尚未开始或已经结束");
  if (command.type === "drawInitiative") {
    if (encounter.turn.type !== "awaitingInitiative")
      return rejectBattleCommand(state, "当前回合尚未结束");
    const events: GameEvent[] = [];
    const deck = [...encounter.deck];
    while (deck.length > 0) {
      const side = deck.shift()!;
      const actor = readInitiativeActor(state, side);
      if (!actor) {
        events.push({
          ...encounterEvent(battle, "initiativeDiscarded", "对应阵营没有可行动角色，弃掉先攻卡"),
          side,
        });
        continue;
      }
      if (unsupportedTurnStart(actor))
        return rejectBattleCommand(state, "回合开始状态 / 压力检定尚未接入");
      const turn: EncounterState["turn"] =
        side === "hero"
          ? { type: "hero", actorId: actor.id, actions: 2, usedSkillIds: [] }
          : { type: "monster", actorId: actor.id };
      if (battle.provisionWindows) {
        const choice = {
          id: `turn-start:${battle.choiceCursor}`,
          prompt: "回合开始前：可免费使用补给，完成后结算触发与状态",
          options: [{ id: "continue", label: "结算回合开始效果" }],
        };
        return {
          state: {
            ...state,
            battle: {
              ...battle,
              ...(battle.usedTrinketIds ? { usedTrinketIds: [] } : {}),
              choiceCursor: battle.choiceCursor + 1,
              encounter: { ...encounter, deck, turn },
              pending: { type: "turnStartProvision", actorId: actor.id, choice },
            },
          },
          events: [
            ...events,
            {
              ...encounterEvent(battle, "turnStarted", "先攻确定，等待回合开始效果"),
              actorId: actor.id,
              side,
            },
          ],
          pendingChoice: choice,
        };
      }
      return beginResolveTurn(
        {
          state: {
            ...state,
            battle: {
              ...battle,
              ...(battle.usedTrinketIds ? { usedTrinketIds: [] } : {}),
              encounter: { ...encounter, deck, turn },
            },
          },
          events: [
            ...events,
            {
              ...encounterEvent(battle, "turnStarted", "按当前姿态开始回合"),
              actorId: actor.id,
              side,
            },
          ],
        },
        actor.id,
      );
    }
    return finishEncounterRound({ state, events });
  }
  if (command.type === "finishMonsterTurn") {
    if (isInvokingMonster(battle, command.actorId))
      return rejectBattleCommand(state, "The Invokers 移动尚未完成，不能直接结束第2步");
    if (encounter.turn.type !== "monster" || encounter.turn.actorId !== command.actorId)
      return rejectBattleCommand(state, "当前不是这只怪物的回合");
    return finishTurn(
      { ...state, battle: { ...battle, monsterAction: null } },
      command.actorId,
      [],
    );
  }
  const turn = encounter.turn;
  if (command.direction !== "forward" && command.direction !== "backward") {
    return rejectBattleCommand(state, "换姿态方向必须是 forward 或 backward");
  }
  if (turn.type !== "hero" || turn.actorId !== command.actorId || turn.actions <= 0)
    return rejectBattleCommand(state, "当前不是这名英雄的行动回合");
  if (turn.mustMove) return rejectBattleCommand(state, "必须用下一行动离开无空间区域");
  const actor = battle.entities.find((entity) => entity.id === command.actorId)!;
  const position = STANCES.indexOf(actor.stance!);
  const nextPosition = position + (command.direction === "forward" ? -1 : 1);
  const stance = STANCES[nextPosition];
  if (!stance) return rejectBattleCommand(state, "换姿态超出姿态轨边界");
  const other = battle.entities.find(
    (entity) => entity.side === "hero" && !entity.dead && entity.stance === stance,
  );
  const next: GameState = {
    ...state,
    battle: {
      ...battle,
      entities: battle.entities.map((entity) =>
        entity.id === actor.id
          ? { ...entity, stance }
          : other && entity.id === other.id
            ? { ...entity, stance: actor.stance! }
            : entity,
      ),
      encounter: { ...encounter, turn: { ...turn, actions: turn.actions - 1 } },
    },
  };
  const events = [
    {
      ...encounterEvent(
        battle,
        "stanceChanged",
        other ? "与相邻英雄交换姿态，棋子区域不变" : "移入相邻空姿态格，棋子区域不变",
      ),
      actorId: actor.id,
    },
  ];
  return turn.actions === 1 ? finishTurn(next, actor.id, events) : { state: next, events };
}
