import { WHITE_CELL_STALK } from "../../../../data/src/core/bosses/mammoth-cyst/mammoth-cyst";
import {
  packActionQuotaReached,
  packEntityHasNoInitiative,
  runPackAfterEndTurnAreaHeal,
  runPackBeforeFinishTurn,
  runPackFinishTurnEarly,
  runPackFinishTurnStep,
  runPackRecordTurnActionCount,
  runPackRejectFinishTurn,
} from "../core/encounter-pack-hooks";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { displaceSmallForHero } from "../battle/battle-small";
import { triggerBattlePassive } from "../battle/battle-passive";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal } from "../core/passive";
import { endTurnOldAbbey } from "../../core/rooms/ruins-09-old-abbey-battle";
import { endTurnPoolOfRebirth } from "../../core/rooms/darkest-01-pool-of-rebirth-battle";
import { endTurnStygianArea } from "../core/stygian-room-effects";
import { endTurnSpikedPit } from "../../core/rooms/ruins-04-spiked-pit-battle";
import { endTurnRiteOfTheChosen } from "../../core/rooms/darkest-08-temple-of-the-chosen-battle";
import { endTurnEvilEye } from "../../core/rooms/darkest-07-evil-eye-effects";
import { endTurnEldritchPower } from "../../core/rooms/darkest-05-eldritch-power-chamber-battle";
import { bumpHeartOfDarknessImpendingDoomAfterAction } from "../../core/bosses/final/heart-of-darkness-impending-doom";
import { bumpAncestor2SwiftTeleportationAfterAction } from "../../core/bosses/ancestor/ancestor2-swift-teleportation";
import { isAbsoluteNothingnessEntity } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import {
  bumpProphetIActionRoundCount,
  prophetShouldEnterActedIdsAfterTurn,
} from "../../core/bosses/prophet/prophet-initiative";
import {
  bumpFanaticIActionRoundCount,
  fanaticShouldEnterActedIdsAfterTurn,
} from "../../core/bosses/fanatic/fanatic-encounter";
import { darkestMidBossCombatActive } from "../../core/bosses/darkest/darkest-mid-boss-deploy";
import { readDarkestBossEncounter } from "../../core/bosses/darkest/darkest-content";
import { currentFinalActor, encounterEvent } from "./encounter-state";
import { removeCasualties, endAfterCasualties } from "./encounter-casualties";
import { finishEncounterRound } from "./encounter-round";

// 两组核心房间效果之间留给扩展的回合末处理，顺序影响死亡、伤口和待选。
const beforeMidTurnEffects = [
  endTurnStygianArea,
  endTurnOldAbbey,
  endTurnPoolOfRebirth,
  endTurnSpikedPit,
] as const;
const afterEyeEffects = [endTurnRiteOfTheChosen, endTurnEldritchPower] as const;

function mustStop(result: ApplyResult) {
  const turn = result.state.battle?.encounter?.turn.type;
  return (
    result.pendingChoice !== undefined ||
    turn === "halted" ||
    turn === "finished" ||
    result.events.some((event) => event.type === "commandRefused")
  );
}

export function finishTurn(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  evilEyeResolved = false,
  warrensAuraResolved = false,
): ApplyResult {
  const fire = state.battle?.pounderFire;
  if (fire && actorId === fire.pounderId) {
    actorId = fire.matchmanId;
    const { pounderFire: _fire, ...battle } = state.battle!;
    void _fire;
    state = { ...state, battle };
  }
  state = runPackBeforeFinishTurn(state, actorId);
  const small = displaceSmallForHero(state, actorId, events);
  if (small) {
    if (small.pendingChoice || small.events.some((e) => e.type === "commandRefused")) return small;
    state = small.state;
    events = small.events;
  }
  const packRefused = runPackRejectFinishTurn(state, actorId);
  if (packRefused) return packRefused;
  const roomTurn = runPackFinishTurnEarly(state, actorId, events, warrensAuraResolved);
  if (roomTurn.stop) return roomTurn.result;
  state = roomTurn.result.state;
  events = roomTurn.result.events;
  const original = state.battle!;
  const actor = original.entities.find((entity) => entity.id === actorId)!;
  const area = original.areas.find((area) => area.id === actor.areaId);
  if (!actor.dead && actor.side === "hero" && area?.endTurnHeal === 3) {
    const perLevel = area.endTurnHealPerHeroLevel;
    if (perLevel && ![1, 2, 3].includes(actor.heroLevel ?? 0))
      return rejectBattleCommand(state, "Healing Waters 需要已核实的英雄等级");
    const amount = perLevel ? perLevel * actor.heroLevel! : area.endTurnHeal;
    const effect = {
      type: "heal" as const,
      amount: passiveHeal(actor, healingTrinketReaction(original, undefined, actor.id, amount)),
    };
    const health = resolveHeroHealth(
      { life: actor.life!, wounds: actor.wounds, dead: actor.dead },
      effect,
    );
    if (health.status !== "resolved")
      return rejectBattleCommand(
        state,
        health.status === "refused" ? health.reason : "Healing Waters治疗不应请求死门骰",
      );
    const beforeHeal = original.entities;
    state = runPackAfterEndTurnAreaHeal(
      {
        ...state,
        battle: {
          ...original,
          entities: original.entities.map((e) =>
            e.id === actorId ? { ...e, wounds: health.state.wounds } : e,
          ),
        },
      },
      beforeHeal,
    );
    events = [
      ...events,
      {
        type: "heroHealthResolved",
        entityId: actorId,
        effect,
        resolution: health,
        message: `Healing Waters：英雄在本面获批泉水区结束回合治疗${amount}`,
      },
    ];
  }
  if (!actor.dead && actor.side === "hero" && area?.endTurnStress !== undefined) {
    const name = area.endTurnStressName ?? "Cornered";
    if (!Number.isSafeInteger(actor.stress) || actor.stress! < 0 || actor.stress! > 10)
      return rejectBattleCommand(state, `${name} 缺少已知压力`);
    const passive = triggerBattlePassive(state.battle!, state.seed, [actorId], {
      type: "stress",
      amount: area.endTurnStress,
    });
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    const pressure = resolveBattlePressure({
      state: { ...state, battle: passive.battle },
      events: [
        ...events,
        ...passive.events,
        {
          type: "areaStressResolved",
          actorId,
          message: `${name}：英雄结束回合压力 ${area.endTurnStress > 0 ? `+${area.endTurnStress}，低光修正按事件一次` : "−1"}`,
        },
      ],
    });
    if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
    const removed = removeCasualties(pressure, pressureCasualties(original, pressure));
    const ended = endAfterCasualties(removed);
    if (ended) return ended;
    state = removed.state;
    events = removed.events;
  }
  for (const settle of beforeMidTurnEffects) {
    const result = settle(state, actorId, events);
    if (!result) continue;
    if (mustStop(result)) return result;
    ({ state, events } = result);
  }
  const packMid = runPackFinishTurnStep("mid", state, actorId, events);
  if (packMid.stop) return packMid.result;
  state = packMid.result.state;
  events = packMid.result.events;
  const eye = evilEyeResolved ? null : endTurnEvilEye(state, actorId, events);
  if (eye) {
    if (mustStop(eye)) return eye;
    ({ state, events } = eye);
  }
  for (const settle of afterEyeEffects) {
    const result = settle(state, actorId, events);
    if (!result) continue;
    if (mustStop(result)) return result;
    ({ state, events } = result);
  }
  const packLate = runPackFinishTurnStep("late", state, actorId, events);
  if (packLate.stop) return packLate.result;
  state = packLate.result.state;
  events = packLate.result.events;
  state = bumpProphetIActionRoundCount(state, actorId);
  state = bumpFanaticIActionRoundCount(state, actorId);
  state = bumpHeartOfDarknessImpendingDoomAfterAction(state, actorId);
  state = bumpAncestor2SwiftTeleportationAfterAction(state, actorId);
  state = runPackRecordTurnActionCount(state, actor);
  const battle = state.battle!;
  const encounter = battle.encounter!;
  const final = currentFinalActor(state);
  const midBoss =
    actor.side === "monster" && state.dungeon?.darkest && darkestMidBossCombatActive(state)
      ? readDarkestBossEncounter(state.dungeon.questDistribution?.questId)
      : undefined;
  const boss =
    final?.cardId === actor.monsterCardId
      ? final
      : midBoss?.actors.find((entry) => entry.cardId === actor.monsterCardId);
  const quota =
    midBoss?.supportCardIds.includes(WHITE_CELL_STALK.id) &&
    actor.monsterCardId === WHITE_CELL_STALK.id &&
    !state.legacyDarkestMidBossResolution
      ? WHITE_CELL_STALK.actionsPerRound
      : boss?.actionsPerRound;
  let darkestBossActions = encounter.darkestBossActions;
  let reachedQuota = true;
  if (typeof quota === "number" && quota > 1) {
    const used = (darkestBossActions?.[actorId] ?? 0) + 1;
    darkestBossActions = { ...darkestBossActions, [actorId]: used };
    reachedQuota = used >= quota;
  }
  const actedIds =
    reachedQuota &&
    !encounter.actedIds.includes(actorId) &&
    prophetShouldEnterActedIdsAfterTurn(state, actorId) &&
    fanaticShouldEnterActedIdsAfterTurn(state, actorId) &&
    packActionQuotaReached(state, actor)
      ? [...encounter.actedIds, actorId]
      : encounter.actedIds;
  const updatedEncounter = {
    ...encounter,
    actedIds,
    ...(darkestBossActions ? { darkestBossActions } : {}),
  };
  const spareAncestorInitiative =
    final?.actionsPerRound === "special" &&
    encounter.deck.includes("monster") &&
    battle.entities.some((e) => !e.dead && e.monsterCardId === final.cardId);
  const ended = [...events, { ...encounterEvent(battle, "turnEnded", "回合结束"), actorId }];
  if (
    encounter.deck.length === 0 ||
    (!spareAncestorInitiative &&
      battle.entities.every(
        (entity) =>
          entity.dead ||
          actedIds.includes(entity.id) ||
          isAbsoluteNothingnessEntity(entity) ||
          packEntityHasNoInitiative(state, entity),
      ))
  ) {
    return finishEncounterRound({
      state: { ...state, battle: { ...battle, encounter: updatedEncounter } },
      events: ended,
    });
  }
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        encounter: { ...updatedEncounter, turn: { type: "awaitingInitiative" } },
      },
    },
    events: ended,
  };
}
