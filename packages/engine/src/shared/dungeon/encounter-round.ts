import {
  packEntityHasNoInitiative,
  runPackClearRoundTracking,
  runPackExpandInitiativeDeckSides,
  runPackRoundEnd,
  runPackRoundOneInitiativePostShuffle,
  runPackRoundOneInitiativePreShuffle,
} from "../core/encounter-pack-hooks";
import type { BattleState } from "../battle/battle";
import type { ApplyResult, GameState } from "../core/command";
import type { SkillTargetSide } from "../../core/heroes/hero-skill";
import { createRng } from "../core/rng";
import { endRoundInvocation } from "../../core/rooms/ruins-08-invocation-chamber-effects";
import { encounterForcesRetreatAfterRound } from "../../core/bosses/encounter-rules";
import { isAbsoluteNothingnessEntity } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { expandProphetIInitiativeDeckSides } from "../../core/bosses/prophet/prophet-initiative";
import { expandFanaticIInitiativeDeckSides } from "../../core/bosses/fanatic/fanatic-encounter";
import { expandDarkestMidBossInitiativeDeckSides } from "../../core/bosses/darkest/darkest-mid-boss-deploy";
import { currentFinalActor, encounterEvent } from "./encounter-state";
import { finishBattle, endAfterCasualties } from "./encounter-casualties";

export function startRound(
  seed: number,
  battle: BattleState,
  round: number,
  gameState?: GameState,
): BattleState {
  let deck: SkillTargetSide[] = battle.entities
    .filter(
      (entity) =>
        !entity.dead &&
        !isAbsoluteNothingnessEntity(entity) &&
        !packEntityHasNoInitiative(gameState, entity),
    )
    .map((entity) => entity.side);
  if (gameState) {
    deck = expandProphetIInitiativeDeckSides(deck, battle, gameState);
    deck = expandFanaticIInitiativeDeckSides(deck, battle, gameState);
    deck = expandDarkestMidBossInitiativeDeckSides(deck, battle, gameState);
    deck = runPackExpandInitiativeDeckSides(deck, battle, gameState);
    const final = currentFinalActor(gameState);
    if (final && battle.entities.some((e) => !e.dead && e.monsterCardId === final.cardId)) {
      if (final.actionsPerRound === "special") deck = deck.filter((side) => side === "hero");
      const additional = final.initiativeCards - Number(final.actionsPerRound !== "special");
      for (let i = 0; i < additional; i++) deck.push("monster");
    }
  }
  const rng = createRng(seed);
  for (let index = 0; index < battle.rngCursor; index += 1) rng.next();
  let cursor = battle.rngCursor;
  const roundOnePreShuffle =
    gameState && round === 1
      ? runPackRoundOneInitiativePreShuffle(gameState, seed, cursor)
      : undefined;
  if (roundOnePreShuffle) {
    cursor = roundOnePreShuffle.cursor;
    // d10 已消耗一个随机数，洗牌须接着取下一个，不能重用该次掷骰。
    rng.next();
  }
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(rng.next() * (index + 1));
    [deck[index], deck[other]] = [deck[other]!, deck[index]!];
    cursor += 1;
  }
  if (gameState && round === 1 && roundOnePreShuffle) {
    deck = runPackRoundOneInitiativePostShuffle(
      gameState,
      deck,
      roundOnePreShuffle.packId,
      roundOnePreShuffle.roll,
    );
  }
  const {
    prophetCalamitousUsedThisRound: _calamitousRoundFlag,
    prophetActionsThisRound: _prophetRoundActions,
    fanaticActionsThisRound: _fanaticRoundActions,
    ...battleRest
  } = runPackClearRoundTracking(battle, gameState);
  void _calamitousRoundFlag;
  void _prophetRoundActions;
  void _fanaticRoundActions;
  return {
    ...battleRest,
    rngCursor: cursor,
    encounter: { round, deck, actedIds: [], turn: { type: "awaitingInitiative" } },
  };
}

/** 已完成轮末效果／待选后统一交接，不重放轮末效果。 */
export function advanceAfterRound(result: ApplyResult): ApplyResult {
  const b = result.state.battle!;
  if (
    result.pendingChoice ||
    b.pending ||
    result.events.some((e) => e.type === "commandRefused") ||
    ["halted", "finished"].includes(b.encounter!.turn.type)
  )
    return result;
  const ended = b.wealdOakIgnitedRound !== undefined ? endAfterCasualties(result) : null;
  if (ended) return ended;
  if (encounterForcesRetreatAfterRound(result.state, b.encounter!.round))
    return finishBattle(result.state, "retreat", result.events);
  const next = startRound(result.state.seed, b, b.encounter!.round + 1, result.state);
  return {
    state: { ...result.state, battle: next },
    events: [...result.events, encounterEvent(next, "roundStarted", "开始下一轮")],
  };
}
export function finishEncounterRound(result: ApplyResult): ApplyResult {
  const invoked = endRoundInvocation(result);
  if (
    invoked.events.some((e) => e.type === "commandRefused") ||
    ["halted", "finished"].includes(invoked.state.battle!.encounter!.turn.type)
  )
    return invoked;
  return advanceAfterRound(runPackRoundEnd(invoked));
}
