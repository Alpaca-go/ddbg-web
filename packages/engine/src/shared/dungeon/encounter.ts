import { WHITE_CELL_STALK } from "../../../../data/src/core/bosses/mammoth-cyst/mammoth-cyst";
import {
  clearShufflingHorrorCompanions,
  continueShufflingHorrorSkill,
} from "../../core/bosses/shuffling-horror/darkest-shuffling-horror-combat-runtime";
import {
  endRoundWealdOak,
  waitingForWealdOak,
} from "../../weald/quests/p011-no-other-way-burning-oak";
import { applyCoveRoomBattleStart, resolveCoveRoomTurnEnd } from "../../cove/rooms/encounter";
import {
  expandShriekerIInitiative,
  shriekerINestHasNoInitiative,
  bumpShriekerIActionCount,
  shriekerIActionQuotaReached,
} from "../../weald/bosses/shrieker/shrieker-i-actions";
import { clearShriekerINest } from "../../weald/bosses/shrieker/shrieker-i-cleanup";
import {
  applyInfectedDeaths,
  recordTaskViragoDeaths,
} from "../../weald/quests/higher-task-effects";
import { elderGiantActive } from "../../weald/quests/forced-monsters";
import { applyCoveUncleanWatersHeroKills } from "../../cove/quests/unclean-waters";
import {
  enableClearingHeroes,
  enableClearingMonsters,
  endTurnClearingMonster,
} from "../../weald/rooms/weald-09-the-clearing-battle";
import { enableOurs } from "../../weald/rooms/weald-09-the-clearing-ours";
import { enableAbyssalPuff } from "../../weald/rooms/weald-08-fungal-overgrowth-battle";
import { enablePrecious, endTurnPrecious } from "../../weald/rooms/weald-04-stash-battle";
import { applyUnprepared } from "../../weald/rooms/weald-02-ambush-battle";
import { clearPounderIBrigands } from "../../weald/bosses/pounder/pounder-i-cleanup";
import { readFinalFormSequence } from "../../core/bosses/final/final-form-sequence";
import { beginHagIRelease } from "../../weald/bosses/hag/hag-i-release";
import { continueHagIIntoPot, finishHagISkillTurn } from "../../weald/bosses/hag/hag-i-into-pot";
import { applyAncestor1ImperfectReflectionDeath } from "../../core/bosses/ancestor/ancestor1-reflections-death";
import { ancestor1Fighting } from "../../core/bosses/ancestor/ancestor1-skill-ai";
import {
  applyAncestor1PerfectReplication,
  PERFECT_REPLICATION_SKILL_SLOT,
} from "../../core/bosses/ancestor/ancestor1-perfect-replication";
import {
  summonImperfectReflection,
  IMPERFECT_REPRODUCTION_SKILL_SLOT,
} from "../../core/bosses/ancestor/ancestor1-imperfect-reproduction";
import { ANCESTOR_1_MONSTER_CARD_ID } from "../../core/bosses/ancestor/ancestor1-time-heals-all";
import { withAncestor1ReflectionsGuardState } from "../../core/bosses/ancestor/ancestor1-reflections-guard";
import { clearRuinsBossCompanions } from "../../core/bosses/ruins/ruins-boss-death";
import { applyNecromancerIIIReanimation } from "../../core/bosses/necromancer/necromancer-iii-reanimation";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import { rejectBattleCommand } from "../battle/battle";
import type { BattleEntity, BattleState } from "../battle/battle";
import type {
  ApplyResult,
  GameEvent,
  GameState,
  HeroSkillResolvedEvent,
  HeroSkillEmptyAreaResolvedEvent,
  MonsterSkillResolvedEvent,
} from "../core/command";
import type { SkillStance, SkillTargetSide } from "../../core/heroes/hero-skill";
import { createRng } from "../core/rng";
import { statusStackProblem } from "../core/status";
import { resolveTurnStartStatus } from "../battle/battle-status";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { beginResolveTurn } from "../core/resolve-trigger";
import { closeBattleLoot, placeBattleLoot } from "../trinkets/loot";
import { displaceSmallForHero } from "../battle/battle-small";
import { triggerBattlePassive } from "../battle/battle-passive";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal } from "../core/passive";
import { gainDisease, gainNegativeQuirk } from "../core/conditions";
import { battleHeroCardHolders } from "../battle/battle-hero-card-holders";
import { applyBattleSkillStatuses, readHeroPassiveDefence } from "../battle/battle-skill-status";
import { applyPassiveHero } from "../core/passive-runtime";
import { endTurnOldAbbey } from "../../core/rooms/ruins-09-old-abbey-battle";
import { endTurnPoolOfRebirth } from "../../core/rooms/darkest-01-pool-of-rebirth-battle";
import { endTurnStygianArea } from "../core/stygian-room-effects";
import {
  endRoundInvocation,
  isInvokingMonster,
} from "../../core/rooms/ruins-08-invocation-chamber-battle";
import { endTurnSpikedPit } from "../../core/rooms/ruins-04-spiked-pit-battle";
import { clearTemplarsSpikesTurnTracking } from "../../core/bosses/templars/battle-templars-spikes";
import { chainTemplarImpalerBodySlamPitTossAfterMonsterSkill } from "../../core/bosses/templars/templars-pit-toss";
import { chainWhiteCellTeleportAfterMonsterSkill } from "../../core/bosses/mammoth-cyst/mammoth-cyst-teleport";
import { endTurnRiteOfTheChosen } from "../../core/rooms/darkest-08-temple-of-the-chosen-battle";
import { endTurnEvilEye } from "../../core/rooms/darkest-07-evil-eye-battle";
import { endTurnPoisonousRoots } from "../../weald/rooms/weald-05-infected-oak-battle";
import { endTurnEldritchPower } from "../../core/rooms/darkest-05-eldritch-power-chamber-battle";
import {
  ceaseThreatForBossCombat,
  encounterForcesRetreatAfterRound,
} from "../../core/bosses/encounter-rules";
import { applyBossThreatMarkedForDeathOnBattleStart } from "../../core/bosses/threat-passive-runtime";
import {
  applyHeartOfDarknessImpendingDoomOnBattleStart,
  bumpHeartOfDarknessImpendingDoomAfterAction,
} from "../../core/bosses/final/heart-of-darkness-impending-doom";
import { bumpAncestor2SwiftTeleportationAfterAction } from "../../core/bosses/ancestor/ancestor2-swift-teleportation";
import { isAbsoluteNothingnessEntity } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { isLivingCombatMonster, isNecroticFungusEntity } from "../../weald/quests/necrotic-fungus";
import { beginHeroTurnCoveDeepPool } from "../../cove/rooms/battle-deep-pool";
import { endRoundCoveSeaRites } from "../../cove/rooms/battle-sea-rites";
import { withCoveEchoAfterBattleUpdate } from "../../cove/rooms/battle-echo";
import { rejectIfWealdZeroCapacityEndTurn } from "../../weald/mechanics";
import { applyFanaticIPyreBattleStart } from "../../core/bosses/fanatic/fanatic-i-combat-runtime";
import { applyFleshIOneBodyBattleStart } from "../../warrens/bosses/flesh/flesh-i-combat-runtime";
import { applySwinePrinceIWilburBattleStart } from "../../warrens/bosses/swine-prince/swine-prince-i-combat-runtime";
import { applyNecromancerIIArmyBattleStart } from "../../core/bosses/necromancer/necromancer-ii-army";
import {
  applyHagICauldronBattleStart,
  clearHagIEmptyCauldron,
  bumpHagIActionRoundCount,
  chainHagICauldronFullAfterIntoThePot,
  expandHagIInitiativeDeckSides,
  hagShouldEnterActedIdsAfterTurn,
  hagIEmptyCauldronSkipsAction,
} from "../../weald/bosses/hag/hag-i-combat-runtime";
import {
  applyCoveBossBattleStart,
  applyCoveBossBattleStartAfterLoot,
  bumpSirenActionRoundCount,
  clearCoveBossRoundActions,
  coveBossActionQuotaReached,
  expandCoveBossInitiativeDeckSides,
  recordCoveDrownedCrewTurn,
  resolveCoveEncounterMonsterSkill,
} from "../../cove/bosses/encounter";
import {
  bumpProphetIActionRoundCount,
  expandProphetIInitiativeDeckSides,
  prophetShouldEnterActedIdsAfterTurn,
} from "../../core/bosses/prophet/prophet-i-combat-runtime";
import { readCollectorIRoomLootPlacement } from "../../core/bosses/collector/collector-i-room-runtime";
import { readProphetIRoomD10Binding } from "../../core/bosses/prophet/prophet-i-room-runtime";
import {
  clearNecromancerICompanions,
  continueNecromancerISummon,
} from "../../core/bosses/necromancer/necromancer-i-combat-runtime";
import { continueWealdMonsterSummon } from "../../weald/monsters/monster-summon";
import {
  applyPatrolTheWoodsRoundOneInitiative,
  patrolTheWoodsInitiativeTriggered,
  rollPatrolTheWoodsBattleStartD10,
} from "../../weald/quests/p005-patrol-the-woods-initiative";
import {
  bumpFanaticIActionRoundCount,
  clearFanaticIPyre,
  expandFanaticIInitiativeDeckSides,
  fanaticShouldEnterActedIdsAfterTurn,
} from "../../core/bosses/fanatic/fanatic-i-combat-runtime";
import {
  darkestMidBossCombatActive,
  expandDarkestMidBossInitiativeDeckSides,
} from "../../core/bosses/darkest/darkest-mid-boss-deploy";
import { readDarkestBossEncounter } from "../../core/bosses/darkest/darkest-content";

const STANCES: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

/** 普通遭遇战；不包含 Boss / 多行动怪物与战役结束规则。 */
export type EncounterState = {
  readonly round: number;
  readonly deck: readonly SkillTargetSide[];
  readonly actedIds: readonly string[];
  readonly darkestBossActions?: Readonly<Record<string, number>>;
  readonly turn:
    | { readonly type: "awaitingInitiative" }
    | {
        readonly type: "hero";
        readonly actorId: string;
        readonly actions: number;
        readonly usedSkillIds: readonly string[];
        /** R18：第一行动停在无空间区域后，下一行动必须移动离开。 */
        readonly mustMove?: boolean;
      }
    | { readonly type: "monster"; readonly actorId: string }
    /** 只记录单场全灭事实；驿站 / 任务类型尚未接入，不能判定战役结果。 */
    | {
        readonly type: "halted";
        readonly reason: "heroesDefeated" | "mutualWipeout";
        readonly monstersDefeated: boolean;
      }
    | { readonly type: "finished"; readonly outcome: "victory" | "retreat" };
};

export type EncounterCommand =
  | {
      readonly type: "startBattle";
      readonly coveShanties?: BattleState["coveShanties"];
      readonly wealdUnprepared?: true;
      readonly wealdPrecious?: true;
      readonly wealdAbyssalPuff?: true;
      readonly wealdOurs?: true;
      readonly wealdClearingHeroes?: true;
      readonly wealdClearingMonsters?: true;
      readonly wealdWhisperingWoods?: true;
    }
  | { readonly type: "drawInitiative" }
  | {
      readonly type: "changeStance";
      readonly actorId: string;
      readonly direction: "forward" | "backward";
    }
  /** 沙盒手动确认回合边界，不代替尚未接入的怪物 AI。 */
  | { readonly type: "finishMonsterTurn"; readonly actorId: string };

export type EncounterEvent = {
  readonly type:
    | "roundStarted"
    | "turnStarted"
    | "turnEnded"
    | "initiativeDiscarded"
    | "stanceChanged"
    | "casualtyRemoved"
    | "battleHalted"
    | "battleFinished";
  readonly message: string;
  readonly round: number;
  readonly actorId?: string;
  readonly side?: SkillTargetSide;
  readonly outcome?: "victory" | "retreat";
  readonly monstersDefeated?: boolean;
  readonly haltReason?: "heroesDefeated" | "mutualWipeout";
};

export { nextBattleRoll } from "../battle/battle-roll";

function currentFinalActor(state: GameState) {
  return state.dungeon?.finalFormSequence?.status === "fighting"
    ? readFinalFormSequence(state)?.current?.actor
    : undefined;
}

function startRound(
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
        !isNecroticFungusEntity(entity) &&
        (!gameState || !shriekerINestHasNoInitiative(gameState, entity)),
    )
    .map((entity) => entity.side);
  if (gameState) {
    if (
      elderGiantActive(gameState) &&
      battle.entities.some((e) => e.id === "monster-deck:weald:p017" && !e.dead)
    )
      deck.push("monster");
    deck = expandProphetIInitiativeDeckSides(deck, battle, gameState);
    deck = expandFanaticIInitiativeDeckSides(deck, battle, gameState);
    deck = expandHagIInitiativeDeckSides(deck, battle, gameState);
    deck = expandShriekerIInitiative(deck, battle, gameState);
    deck = expandDarkestMidBossInitiativeDeckSides(deck, battle, gameState);
    deck = expandCoveBossInitiativeDeckSides(deck, battle, gameState);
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
  let patrolRoll: number | undefined;
  if (
    gameState &&
    round === 1 &&
    gameState.dungeon?.questDistribution?.questId === "quest:weald:p005"
  ) {
    const rolled = rollPatrolTheWoodsBattleStartD10(seed, cursor);
    patrolRoll = rolled.roll;
    cursor = rolled.cursor;
    // R-242：d10 已消耗一个随机数，洗牌须接着取下一个，不能重用该次掷骰。
    rng.next();
  }
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(rng.next() * (index + 1));
    [deck[index], deck[other]] = [deck[other]!, deck[index]!];
    cursor += 1;
  }
  if (gameState && round === 1 && patrolRoll !== undefined) {
    deck = applyPatrolTheWoodsRoundOneInitiative(
      deck,
      patrolTheWoodsInitiativeTriggered(gameState, patrolRoll),
    );
  }
  const {
    prophetCalamitousUsedThisRound: _calamitousRoundFlag,
    prophetActionsThisRound: _prophetRoundActions,
    hagActionsThisRound: _hagRoundActions,
    shriekerActionsThisRound: _shriekerRoundActions,
    hagSecondSkillPending: _hagSecond,
    fanaticActionsThisRound: _fanaticRoundActions,
    ...battleRest
  } = clearCoveBossRoundActions(battle);
  void _calamitousRoundFlag;
  void _prophetRoundActions;
  void _hagRoundActions;
  void _shriekerRoundActions;
  void _hagSecond;
  void _fanaticRoundActions;
  return {
    ...battleRest,
    ...(gameState && elderGiantActive(gameState) ? { wealdElderActions: 0 } : {}),
    rngCursor: cursor,
    encounter: { round, deck, actedIds: [], turn: { type: "awaitingInitiative" } },
  };
}

function event(battle: BattleState, type: EncounterEvent["type"], message: string): EncounterEvent {
  return { type, message, round: battle.encounter!.round };
}

function finishBattle(
  state: GameState,
  outcome: "victory" | "retreat",
  events: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle!;
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        loot: closeBattleLoot(battle.loot),
        encounter: { ...battle.encounter!, deck: [], turn: { type: "finished", outcome } },
        monsterAction: null,
      },
    },
    events: [
      ...events,
      {
        ...event(
          battle,
          "battleFinished",
          outcome === "victory" ? "怪物全灭，战斗胜利" : "第 4 轮结束，被迫撤退",
        ),
        outcome,
      },
    ],
  };
}

export function finishTurn(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  evilEyeResolved = false,
): ApplyResult {
  const fire = state.battle?.pounderFire;
  if (fire && actorId === fire.pounderId) {
    actorId = fire.matchmanId;
    const { pounderFire: _fire, ...battle } = state.battle!;
    void _fire;
    state = { ...state, battle };
  }
  state = finishHagISkillTurn(state, actorId);
  const small = displaceSmallForHero(state, actorId, events);
  if (small) {
    if (small.pendingChoice || small.events.some((e) => e.type === "commandRefused")) return small;
    state = small.state;
    events = small.events;
  }
  const wealdZeroCapacity = rejectIfWealdZeroCapacityEndTurn(state, actorId);
  if (wealdZeroCapacity) return wealdZeroCapacity;
  const roomTurn = resolveCoveRoomTurnEnd(state, actorId, events);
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
    state = withCoveEchoAfterBattleUpdate(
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
  const aura = endTurnStygianArea(state, actorId, events);
  if (aura) {
    if (
      aura.events.some((event) => event.type === "commandRefused") ||
      ["halted", "finished"].includes(aura.state.battle!.encounter!.turn.type)
    )
      return aura;
    state = aura.state;
    events = aura.events;
  }
  const abbey = endTurnOldAbbey(state, actorId, events);
  if (abbey) {
    if (
      abbey.events.some((e) => e.type === "commandRefused") ||
      abbey.state.battle!.encounter?.turn.type === "halted" ||
      abbey.state.battle!.encounter?.turn.type === "finished"
    )
      return abbey;
    state = abbey.state;
    events = abbey.events;
  }
  const pool = endTurnPoolOfRebirth(state, actorId, events);
  if (pool) {
    if (
      pool.events.some((event) => event.type === "commandRefused") ||
      pool.state.battle!.encounter?.turn.type === "halted" ||
      pool.state.battle!.encounter?.turn.type === "finished"
    )
      return pool;
    state = pool.state;
    events = pool.events;
  }
  const spiked = endTurnSpikedPit(state, actorId, events);
  if (spiked) {
    if (
      spiked.events.some((event) => event.type === "commandRefused") ||
      spiked.state.battle!.encounter?.turn.type === "halted" ||
      spiked.state.battle!.encounter?.turn.type === "finished"
    )
      return spiked;
    state = spiked.state;
    events = spiked.events;
  }
  const roots = endTurnPoisonousRoots(state, actorId, events);
  if (roots) {
    if (
      roots.events.some((e) => e.type === "commandRefused") ||
      ["halted", "finished"].includes(roots.state.battle!.encounter!.turn.type)
    )
      return roots;
    state = roots.state;
    events = roots.events;
  }
  const eye = evilEyeResolved ? null : endTurnEvilEye(state, actorId, events);
  if (eye) {
    if (
      eye.pendingChoice ||
      eye.events.some((e) => e.type === "commandRefused") ||
      ["halted", "finished"].includes(eye.state.battle!.encounter!.turn.type)
    )
      return eye;
    state = eye.state;
    events = eye.events;
  }
  const rite = endTurnRiteOfTheChosen(state, actorId, events);
  if (rite) {
    if (
      rite.events.some((e) => e.type === "commandRefused") ||
      ["halted", "finished"].includes(rite.state.battle!.encounter!.turn.type)
    )
      return rite;
    state = rite.state;
    events = rite.events;
  }
  const eldritch = endTurnEldritchPower(state, actorId, events);
  if (eldritch) {
    if (
      eldritch.events.some((event) => event.type === "commandRefused") ||
      eldritch.state.battle!.encounter?.turn.type === "halted" ||
      eldritch.state.battle!.encounter?.turn.type === "finished"
    )
      return eldritch;
    state = eldritch.state;
    events = eldritch.events;
  }
  const clearing = endTurnClearingMonster(state, actorId, events);
  if (clearing) {
    if (clearing.events.some((e) => e.type === "commandRefused")) return clearing;
    state = clearing.state;
    events = clearing.events;
  }
  const precious = endTurnPrecious(state, actorId, events);
  if (precious) {
    if (precious.events.some((e) => e.type === "commandRefused")) return precious;
    state = precious.state;
    events = precious.events;
  }
  state = bumpProphetIActionRoundCount(state, actorId);
  state = bumpHagIActionRoundCount(state, actorId);
  state = bumpShriekerIActionCount(state, actorId);
  if (elderGiantActive(state, actorId))
    state = {
      ...state,
      battle: { ...state.battle!, wealdElderActions: (state.battle!.wealdElderActions ?? 0) + 1 },
    };
  state = bumpFanaticIActionRoundCount(state, actorId);
  state = bumpSirenActionRoundCount(state, actorId);
  state = bumpHeartOfDarknessImpendingDoomAfterAction(state, actorId);
  state = bumpAncestor2SwiftTeleportationAfterAction(state, actorId);
  state = recordCoveDrownedCrewTurn(state, actor);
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
    hagShouldEnterActedIdsAfterTurn(state, actorId) &&
    shriekerIActionQuotaReached(state, actorId) &&
    (!elderGiantActive(state, actorId) || (state.battle!.wealdElderActions ?? 0) >= 2) &&
    fanaticShouldEnterActedIdsAfterTurn(state, actorId) &&
    coveBossActionQuotaReached(state, actor)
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
  const ended = [...events, { ...event(battle, "turnEnded", "回合结束"), actorId }];
  if (
    encounter.deck.length === 0 ||
    (!spareAncestorInitiative &&
      battle.entities.every(
        (entity) =>
          entity.dead ||
          actedIds.includes(entity.id) ||
          isAbsoluteNothingnessEntity(entity) ||
          isNecroticFungusEntity(entity) ||
          shriekerINestHasNoInitiative(state, entity),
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
    events: [...result.events, event(next, "roundStarted", "开始下一轮")],
  };
}
function finishEncounterRound(result: ApplyResult): ApplyResult {
  const invoked = endRoundInvocation(result);
  if (
    invoked.events.some((e) => e.type === "commandRefused") ||
    ["halted", "finished"].includes(invoked.state.battle!.encounter!.turn.type)
  )
    return invoked;
  return advanceAfterRound(endRoundCoveSeaRites(endRoundWealdOak(invoked)));
}

/** 状态代币缺 duration 时，不跳过回合开始结算继续运行（R-048）。 */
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

export function encounterSkillProblem(
  battle: BattleState,
  actorId: string,
  skillId: string,
): string | null {
  if (!battle.encounter) return null;
  if (battle.shuffleIntents.length > 0) return "位移意图尚未应用，不能继续遭遇战";
  const turn = battle.encounter.turn;
  if (turn.type !== "hero" || turn.actorId !== actorId || turn.actions <= 0)
    return "当前不是这名英雄的行动回合";
  if (turn.usedSkillIds.includes(skillId)) return "本回合已成功使用该技能";
  if (turn.mustMove) return "必须用下一行动离开无空间区域";
  return null;
}

/** R24–25、R-030：只补本次死亡空位；旧尸体保留日志身份，不再占位。 */
export function removeCasualties(result: ApplyResult, ids: readonly string[]): ApplyResult {
  result = recordTaskViragoDeaths(result, ids);
  result = applyInfectedDeaths(result, ids);
  if (result.events.some((e) => e.type === "commandRefused")) return result;
  ({ result, ids } = clearNecromancerICompanions(result, ids));
  ({ result, ids } = clearFanaticIPyre(result, ids));
  ({ result, ids } = clearHagIEmptyCauldron(result, ids));
  ({ result, ids } = clearPounderIBrigands(result, ids));
  ({ result, ids } = clearShriekerINest(result, ids));
  ({ result, ids } = clearRuinsBossCompanions(result, ids));
  ({ result, ids } = clearShufflingHorrorCompanions(result, ids));
  ({ result, ids } = applyAncestor1ImperfectReflectionDeath(result, ids));
  const battle = result.state.battle!;
  const casualties = battle.entities.filter((entity) => entity.dead && ids.includes(entity.id));
  if (!casualties.length) {
    const guardedState = withAncestor1ReflectionsGuardState(result.state);
    return guardedState === result.state ? result : { ...result, state: guardedState };
  }
  const removed: ApplyResult = {
    ...result,
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) => {
          if (entity.dead || isNecroticFungusEntity(entity)) return entity;
          const position = STANCES.indexOf(entity.stance!);
          const steps = casualties
            .filter(
              (dead) =>
                !isNecroticFungusEntity(dead) &&
                dead.side === entity.side &&
                STANCES.indexOf(dead.stance!) < position,
            )
            .reduce((sum, dead) => sum + (dead.side === "hero" ? 1 : dead.stanceSlots!), 0);
          return steps ? { ...entity, stance: STANCES[position - steps]! } : entity;
        }),
      },
    },
    events: [
      ...result.events,
      ...casualties.map((entity) => ({
        ...event(battle, "casualtyRemoved", "阵亡角色退出战场，后方角色只在姿态轨补位"),
        actorId: entity.id,
        side: entity.side,
      })),
    ],
  };
  const guardedState = withAncestor1ReflectionsGuardState(removed.state);
  const guarded = guardedState === removed.state ? removed : { ...removed, state: guardedState };
  return applyNecromancerIIIReanimation(guarded, casualties);
}

export function endAfterCasualties(result: ApplyResult): ApplyResult | null {
  const battle = result.state.battle!;
  const monstersDefeated = battle.entities.every((entity) => !isLivingCombatMonster(entity));
  if (
    battle.entities.every((entity) => entity.side !== "hero" || entity.dead) &&
    (!battle.hagCauldron || battle.hagCauldron.hero.dead)
  ) {
    return {
      state: {
        ...result.state,
        battle: {
          ...battle,
          loot: closeBattleLoot(battle.loot),
          monsterAction: null,
          encounter: {
            ...battle.encounter!,
            deck: [],
            turn: {
              type: "halted",
              reason: monstersDefeated ? "mutualWipeout" : "heroesDefeated",
              monstersDefeated,
            },
          },
        },
      },
      events: [
        ...result.events,
        {
          ...event(
            battle,
            "battleHalted",
            monstersDefeated
              ? "双方同次全灭：停止单场，无胜利或撤退奖励，不自动判战役失败"
              : "英雄全灭，停止单场战斗，等待战役层处理",
          ),
          monstersDefeated,
          haltReason: monstersDefeated ? "mutualWipeout" : "heroesDefeated",
        },
      ],
    };
  }
  return monstersDefeated && !waitingForWealdOak(result.state)
    ? finishBattle(result.state, "victory", result.events)
    : null;
}

/** 技能前后死亡差集；位移待选时保存，续接只应用一次。 */
export function newlyDefeatedIds(battle: BattleState, entities: readonly BattleEntity[]): string[] {
  return entities
    .filter(
      (entity) => entity.dead && !battle.entities.find((before) => before.id === entity.id)!.dead,
    )
    .map((entity) => entity.id);
}

/** 技能成功才锁定重用；落空仍消耗一个行动（R18–19、R-025）。 */
export function recordEncounterSkill(
  result: ApplyResult,
  resolved:
    HeroSkillResolvedEvent | HeroSkillEmptyAreaResolvedEvent | undefined = result.events.find(
    (entry) => entry.type === "heroSkillResolved",
  ),
  casualtyIds: readonly string[] = [],
): ApplyResult {
  const battle = result.state.battle;
  if (!battle?.encounter) return result;
  if (!resolved || battle.encounter.turn.type !== "hero") return result;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const ids = [
    ...casualtyIds,
    ...pressureCasualties(battle, pressure),
    ...(resolved.type === "heroSkillResolved" && resolved.resolution.targetDead
      ? [resolved.resolution.targetId]
      : []),
  ];
  const release = beginHagIRelease(pressure, { type: "heroSkill", resolved, casualtyIds: ids });
  if (release) return release;
  const unclean =
    resolved.type === "heroSkillResolved"
      ? applyCoveUncleanWatersHeroKills(pressure, resolved.actorId, ids)
      : pressure;
  if (unclean.events.some((e) => e.type === "commandRefused")) return unclean;
  const removed = removeCasualties(unclean, ids);
  const ended = endAfterCasualties(removed);
  if (ended) return ended;
  const state = removed.state;
  const next = state.battle!;
  const turn = battle.encounter.turn;
  const usedSkillIds =
    resolved.type === "heroSkillResolved" && resolved.resolution.outcome === "miss"
      ? turn.usedSkillIds
      : [
          ...turn.usedSkillIds,
          resolved.type === "heroSkillResolved" ? resolved.resolution.skillId : resolved.skillId,
        ];
  const actions = turn.actions - 1;
  if (actions === 0 || next.entities.find((entity) => entity.id === turn.actorId)!.dead)
    return finishTurn(state, turn.actorId, removed.events);
  return {
    ...removed,
    state: {
      ...state,
      battle: {
        ...next,
        encounter: { ...next.encounter!, turn: { ...turn, actions, usedSkillIds } },
      },
    },
  };
}

function applyMonsterAfterAttackWounds(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  const battle = result.state.battle!;
  if (battle.shuffleIntents.length || battle.shuffleContinuation !== null) return result;
  const actor = battle.entities.find((entity) => entity.id === resolved.actorId);
  const card = battle.monsters?.find((monster) => monster.id === actor?.monsterCardId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.life === undefined ||
    !card ||
    card.verification.unverified
  )
    return result;
  const amount = card.skills.find((skill) => skill.slot === resolved.skillSlot)?.rules
    ?.afterAttackSelfWounds;
  if (amount === undefined) return result;
  const wounds = actor.wounds + amount;
  return {
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) =>
          entity.id === actor.id ? { ...actor, wounds, dead: wounds >= actor.life! } : entity,
        ),
      },
    },
    events: [
      ...result.events,
      {
        type: "passiveTriggered",
        entityId: actor.id,
        trigger: "afterAttackSelfWounds",
        message: `${actor.id}：攻击结算后承受 ${amount} 点伤口`,
      },
    ],
  };
}

/** 已选怪物技能结算完毕才结束回合；反弹死亡按 R24–25 补姿态空位。 */
export function recordMonsterSkill(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[] = [],
  conditionsDone = false,
  remainingConditionTargets?: readonly import("../../core/heroes/hero-skill").HeroSkillResolution[],
): ApplyResult {
  const summoned = continueNecromancerISummon(result, resolved, casualtyIds);
  if (summoned) return summoned;
  const wealdSummoned = continueWealdMonsterSummon(result, resolved, casualtyIds);
  if (wealdSummoned) return wealdSummoned;
  if (!conditionsDone) {
    const initial = result.state.battle!;
    const targets = result.events.flatMap((e) =>
      e.type === "monsterSkillTargetsResolved"
        ? e.resolutions
        : e.type === "monsterSkillResolved"
          ? [e.resolution]
          : [],
    );
    // 第四怪癖待选保留未处理目标，已完成的光照/压力/感染不重付。
    const selectedConditionTargets =
      remainingConditionTargets ??
      (targets.length
        ? targets.filter((r) => r.targetDisease || r.targetNegativeQuirk)
        : resolved.resolution.targetDisease || resolved.resolution.targetNegativeQuirk
          ? [resolved.resolution]
          : []);
    const requiresOrderedEffects = selectedConditionTargets.some(
      (r) => r.orderedMonsterTargetEffects || r.targetNegativeQuirk,
    );
    const conditionTargets =
      !remainingConditionTargets && requiresOrderedEffects
        ? [...selectedConditionTargets].sort(
            (a, b) =>
              STANCES.indexOf(initial.entities.find((e) => e.id === a.targetId)!.stance!) -
              STANCES.indexOf(initial.entities.find((e) => e.id === b.targetId)!.stance!),
          )
        : selectedConditionTargets;
    let next = initial;
    const events: GameEvent[] = [...result.events];
    const settlePressure = (): string | null => {
      const pressure = resolveBattlePressure({
        state: { ...result.state, battle: next },
        events: [],
      });
      const refused = pressure.events.find((e) => e.type === "commandRefused");
      if (refused) return refused.message;
      next = pressure.state.battle!;
      events.push(...pressure.events);
      return null;
    };
    // R-084、Q-193：先完成攻击／暴击压力，再逐名结算目标效果。
    if (!remainingConditionTargets && requiresOrderedEffects) {
      const problem = settlePressure();
      if (problem) return rejectBattleCommand(result.state, problem);
    }
    for (const [conditionIndex, resolution] of conditionTargets.entries()) {
      let hero = next.entities.find((e) => e.id === resolution.targetId)!;
      if (hero.dead) continue;
      const ordered = resolution.orderedMonsterTargetEffects;
      if (ordered) {
        const light = applyBattleSkillStatuses(
          next,
          next.entities,
          resolved.actorId,
          [
            {
              ...resolution,
              actorLightDelta: 0,
              targetLightDelta: ordered.light,
              actorStatusEffects: [],
              targetStatusEffects: [],
            },
          ],
          result.state.seed,
          next.rngCursor,
        );
        if (light.status === "refused") return rejectBattleCommand(result.state, light.reason);
        next = {
          ...next,
          entities: light.entities,
          light: light.light,
          rngCursor: light.rngCursor,
        };
        events.push(...light.events);
        const lightProblem = settlePressure();
        if (lightProblem) return rejectBattleCommand(result.state, lightProblem);
        hero = next.entities.find((e) => e.id === resolution.targetId)!;
        if (hero.dead) continue;
      }
      const quirk = resolution.targetNegativeQuirk;
      const stressAmount = ordered?.stress ?? quirk?.stress;
      if (stressAmount !== undefined) {
        const stress = applyPassiveHero(
          hero,
          { type: "stress", amount: stressAmount },
          result.state.seed,
          next.rngCursor,
          next.light,
          next.provisions,
          readHeroPassiveDefence(next, hero),
        );
        if (stress.status === "refused") return rejectBattleCommand(result.state, stress.reason);
        next = {
          ...next,
          entities: next.entities.map((e) => (e.id === hero.id ? stress.hero : e)),
          rngCursor: stress.cursor,
          provisions: stress.provisions,
        };
        events.push(...stress.events, {
          type: "monsterTargetEffectsResolved",
          entityId: hero.id,
          light: next.light,
          stress: stress.hero.stress!,
          message: quirk
            ? `Offkilter Jig：目标压力${stress.hero.stress}（Q-193）`
            : `Howl：光照降至${next.light}，目标压力${stress.hero.stress}`,
        });
        const stressProblem = settlePressure();
        if (stressProblem) return rejectBattleCommand(result.state, stressProblem);
        hero = next.entities.find((e) => e.id === resolution.targetId)!;
        if (hero.dead) continue;
      }
      const defence = quirk ? undefined : readHeroPassiveDefence(next, hero);
      if (!next.conditions || (!quirk && !defence))
        return rejectBattleCommand(
          result.state,
          quirk ? "负面怪癖需要完整实体牌堆" : "疾病需要完整实体牌堆与已核实免疫栏",
        );
      if (defence?.diseaseImmune) {
        events.push({
          type: "passiveTriggered",
          entityId: hero.id,
          trigger: "diseaseImmunity",
          message: "免疫本次疾病；保留已有疾病，不抽牌或推进RNG",
        });
        continue;
      }
      const holders = battleHeroCardHolders(next);
      const acquired = quirk
        ? gainNegativeQuirk(next.conditions, holders, hero.id, result.state.seed, next.rngCursor)
        : gainDisease(next.conditions, holders, hero.id, result.state.seed, next.rngCursor, next);
      if (acquired.status === "refused") return rejectBattleCommand(result.state, acquired.reason);
      next = {
        ...next,
        conditions: acquired.pool,
        rngCursor: acquired.cursor,
        entities: next.entities.map((e) => ({
          ...e,
          ...acquired.heroes.find((h) => h.id === e.id),
        })),
      };
      events.push(
        "diseaseId" in acquired
          ? {
              type: "diseaseAcquired",
              entityId: hero.id,
              diseaseId: acquired.diseaseId,
              ...(acquired.quirkId ? { quirkId: acquired.quirkId } : {}),
              message: "疾病已抽取；重复感染替换旧病并获得负面怪癖",
            }
          : {
              type: "passiveTriggered",
              entityId: hero.id,
              trigger: "negativeQuirkAcquired",
              message: `Offkilter Jig：抽取负面怪癖 ${acquired.quirkId}（Q-193）`,
            },
      );
      if (acquired.replaceOptions?.length) {
        const choice = {
          id: `condition-replace:${next.choiceCursor}:${hero.id}`,
          actorId: hero.id,
          prompt: "获得第四个怪癖：选择替换一张已有正面怪癖",
          options: acquired.replaceOptions.map((id) => ({
            id,
            label: next.conditions!.quirks.find((c) => c.id === id)!.name,
          })),
        };
        return {
          state: {
            ...result.state,
            battle: {
              ...next,
              choiceCursor: next.choiceCursor + 1,
              pending: {
                type: "conditionReplace",
                choice,
                resolved,
                events,
                remainingInfections: conditionTargets.slice(conditionIndex + 1),
                casualtyIds: [
                  ...new Set([...casualtyIds, ...newlyDefeatedIds(initial, next.entities)]),
                ],
              },
            },
          },
          events,
          pendingChoice: choice,
        };
      }
    }
    casualtyIds = [...new Set([...casualtyIds, ...newlyDefeatedIds(initial, next.entities)])];
    result = { ...result, state: { ...result.state, battle: next }, events };
  }
  const battle = result.state.battle;
  if (!battle?.encounter || battle.encounter.turn.type !== "monster") return result;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const afterAttack = applyMonsterAfterAttackWounds(pressure, resolved);
  const ids = [
    ...casualtyIds,
    ...pressureCasualties(battle, pressure),
    ...(afterAttack === pressure
      ? []
      : newlyDefeatedIds(pressure.state.battle!, afterAttack.state.battle!.entities)),
    ...(resolved.actorDead ? [resolved.actorId] : []),
  ];
  const release = beginHagIRelease(afterAttack, {
    type: "monsterSkill",
    resolved,
    casualtyIds: ids,
  });
  if (release) return release;
  const removed = removeCasualties(afterAttack, ids);
  const hagSecond = continueHagIIntoPot(removed, resolved);
  if (hagSecond) return hagSecond;
  const morphed = chainHagICauldronFullAfterIntoThePot(removed, resolved);
  const post = morphed.state.battle!;
  if (
    !morphed.state.legacyAncestorReplication &&
    !resolved.actorDead &&
    post.shuffleIntents.length === 0 &&
    post.shuffleContinuation === null &&
    ancestor1Fighting(morphed.state) &&
    post.entities.some(
      (entity) =>
        entity.id === resolved.actorId &&
        !entity.dead &&
        entity.monsterCardId === ANCESTOR_1_MONSTER_CARD_ID,
    )
  ) {
    if (resolved.skillSlot === PERFECT_REPLICATION_SKILL_SLOT)
      return applyAncestor1PerfectReplication(morphed.state, resolved.actorId, morphed.events);
    if (resolved.skillSlot === IMPERFECT_REPRODUCTION_SKILL_SLOT)
      return summonImperfectReflection(morphed.state, resolved.actorId, morphed.events);
  }
  const ended = endAfterCasualties(morphed);
  if (ended) return ended;
  if (post.shuffleIntents.length > 0 || post.shuffleContinuation !== null) return morphed;
  if (post.deferTemplarsPitToss === true) {
    const battleRest = { ...post };
    delete battleRest.deferTemplarsPitToss;
    const withPitToss = chainTemplarImpalerBodySlamPitTossAfterMonsterSkill(
      { ...morphed, state: { ...morphed.state, battle: battleRest } },
      resolved,
    );
    return finishTurn(withPitToss.state, resolved.actorId, withPitToss.events);
  }
  const horror = resolved.shufflingHorror;
  if (horror) {
    const applied = continueShufflingHorrorSkill(morphed, horror.effect, horror.hit);
    if (applied.events.some((event) => event.type === "commandRefused")) return applied;
    return finishTurn(applied.state, resolved.actorId, applied.events);
  }
  const withPitToss = chainTemplarImpalerBodySlamPitTossAfterMonsterSkill(morphed, resolved);
  const withTeleport = chainWhiteCellTeleportAfterMonsterSkill(withPitToss, resolved);
  const withTentacles = resolveCoveEncounterMonsterSkill(
    withTeleport,
    resolved.actorId,
    resolved.skillSlot,
  );
  return finishTurn(withTentacles.state, resolved.actorId, withTentacles.events);
}

/** 意志触发（含待选补给）完成后，只执行一次压力、状态与死亡收尾。 */
export function completeTurnStart(result: ApplyResult, actorId: string): ApplyResult {
  const turnActor = result.state.battle!.entities.find((entity) => entity.id === actorId);
  if (turnActor?.side === "hero" && result.state.battle!.templarsSpikesResolvedThisTurn?.length) {
    result = {
      ...result,
      state: {
        ...result.state,
        battle: clearTemplarsSpikesTurnTracking(result.state.battle!),
      },
    };
  }
  const before = result.state.battle!;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const battle = pressure.state.battle!;
  const actor = battle.entities.find((entity) => entity.id === actorId)!;
  const status = actor.dead
    ? {
        status: "resolved" as const,
        entity: actor,
        rngCursor: battle.rngCursor,
        events: [],
        stunned: false,
      }
    : resolveTurnStartStatus(actor, pressure.state.seed, battle.rngCursor);
  if (status.status === "refused") return rejectBattleCommand(result.state, status.reason);
  const turn = battle.encounter!.turn;
  const started: ApplyResult = {
    state: {
      ...pressure.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) => (entity.id === actorId ? status.entity : entity)),
        rngCursor: status.rngCursor,
        encounter: {
          ...battle.encounter!,
          turn: turn.type === "hero" ? { ...turn, actions: status.stunned ? 1 : 2 } : turn,
        },
      },
    },
    events: [...pressure.events, ...status.events],
  };
  const deepPool = beginHeroTurnCoveDeepPool(started, actorId);
  const afterPool = deepPool ?? started;
  const triggerDeaths = pressure.events.flatMap((event) =>
    event.type === "heroHealthResolved" && event.resolution.deathblow ? [event.entityId] : [],
  );
  return finishTurnStartAfterStatus(
    afterPool,
    actorId,
    status.entity.dead,
    status.stunned,
    [
      ...pressureCasualties(before, pressure),
      ...triggerDeaths,
      ...(status.entity.dead ? [actorId] : []),
    ].filter((id, index, ids) => ids.indexOf(id) === index),
  );
}

/** 回合开始状态已结算；释放待选续接只能进入这里，不能重复状态或掷骰。 */
export function finishTurnStartAfterStatus(
  result: ApplyResult,
  actorId: string,
  dead: boolean,
  stunned: boolean,
  ids: readonly string[],
): ApplyResult {
  const release = beginHagIRelease(result, {
    type: "turnStart",
    actorId,
    dead,
    stunned,
    casualtyIds: ids,
  });
  if (release) return release;
  const actor = result.state.battle!.entities.find((e) => e.id === actorId)!;
  const removed = removeCasualties(result, ids);
  return (
    endAfterCasualties(removed) ??
    (isAbsoluteNothingnessEntity(actor)
      ? finishTurn(removed.state, actorId, [
          ...removed.events,
          {
            type: "dungeonUpdated",
            message: "Absolute Nothingness 无战斗行动，自动结束怪物回合",
          },
        ])
      : hagIEmptyCauldronSkipsAction(removed.state, actorId)
        ? finishTurn(removed.state, actorId, [
            ...removed.events,
            { type: "dungeonUpdated", message: "Weald W4：空锅不执行动作，结束回合" },
          ])
        : dead || (actor.side === "monster" && stunned)
          ? finishTurn(removed.state, actorId, removed.events)
          : removed)
  );
}

/** 只读阵营候选，查询时无需知道牌堆的下一张牌。 */
export function readInitiativeActor(state: GameState, side: SkillTargetSide) {
  const battle = state.battle;
  const encounter = battle?.encounter;
  if (!battle || encounter?.turn.type !== "awaitingInitiative") return undefined;
  const eligible = battle.entities
    .filter(
      (entity) =>
        !entity.dead &&
        entity.side === side &&
        !encounter.actedIds.includes(entity.id) &&
        !shriekerINestHasNoInitiative(state, entity) &&
        !isAbsoluteNothingnessEntity(entity) &&
        !isNecroticFungusEntity(entity),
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
    // R-044：最终战各形态之间不补人，阵亡者不参与先攻；只要求至少一名英雄存活。
    if (state.dungeon?.finalFormSequence?.status === "fighting") {
      if (livingHeroes === 0) return rejectBattleCommand(state, "最终战全员阵亡，不能开始下一形态");
    } else if (livingHeroes !== 4) return rejectBattleCommand(state, "普通遭遇战需要 4 名存活英雄");
    for (const side of ["hero", "monster"] as const) {
      const occupied = new Set<number>();
      for (const entity of living.filter((entry) => entry.side === side)) {
        if (
          side === "monster" &&
          (isAbsoluteNothingnessEntity(entity) || isNecroticFungusEntity(entity))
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
    if (!living.some(isLivingCombatMonster)) {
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
    const monsterClearingState = command.wealdClearingMonsters
      ? enableClearingMonsters(state)
      : state;
    const clearingState = command.wealdClearingHeroes
      ? enableClearingHeroes(monsterClearingState)
      : monsterClearingState;
    const oursState = command.wealdOurs ? enableOurs(clearingState) : clearingState;
    const puffState = command.wealdAbyssalPuff ? enableAbyssalPuff(oursState) : oursState;
    const roomState = command.wealdPrecious ? enablePrecious(puffState) : puffState;
    const room = command.wealdUnprepared
      ? applyUnprepared(roomState)
      : { state: roomState, events: [] };
    if (room.events.some((e) => e.type === "commandRefused")) return room;
    const threat = applyBossThreatMarkedForDeathOnBattleStart(ceaseThreatForBossCombat(room.state));
    const marked = { ...threat, events: [...room.events, ...threat.events] };
    if (marked.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: marked.events };
    const pyre = applyFanaticIPyreBattleStart(marked.state);
    if (pyre.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: [...marked.events, ...pyre.events] };
    const oneBody = applyFleshIOneBodyBattleStart(pyre.state);
    if (oneBody.events.some((entry) => entry.type === "commandRefused"))
      return { state, events: [...marked.events, ...pyre.events, ...oneBody.events] };
    const wilbur = applySwinePrinceIWilburBattleStart(oneBody.state);
    if (wilbur.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [...marked.events, ...pyre.events, ...oneBody.events, ...wilbur.events],
      };
    const army = applyNecromancerIIArmyBattleStart(wilbur.state);
    if (army.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...oneBody.events,
          ...wilbur.events,
          ...army.events,
        ],
      };
    const cauldron = applyHagICauldronBattleStart(army.state);
    if (cauldron.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...oneBody.events,
          ...wilbur.events,
          ...cauldron.events,
        ],
      };
    const shambler = applyCoveBossBattleStart(cauldron.state);
    if (shambler.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...oneBody.events,
          ...wilbur.events,
          ...cauldron.events,
          ...shambler.events,
        ],
      };
    const impendingDoom = applyHeartOfDarknessImpendingDoomOnBattleStart(shambler.state);
    if (impendingDoom.events.some((entry) => entry.type === "commandRefused"))
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...oneBody.events,
          ...wilbur.events,
          ...cauldron.events,
          ...shambler.events,
          ...impendingDoom.events,
        ],
      };
    const coveRoomStart = applyCoveRoomBattleStart(impendingDoom.state);
    const coveStart = coveRoomStart.state;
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
    const shanties = applyCoveBossBattleStartAfterLoot(coveStart, deployed, command.coveShanties);
    if (shanties.events.some((event) => event.type === "commandRefused")) {
      return {
        state,
        events: [
          ...marked.events,
          ...pyre.events,
          ...oneBody.events,
          ...wilbur.events,
          ...cauldron.events,
          ...shambler.events,
          ...impendingDoom.events,
          ...coveRoomStart.events,
          ...shanties.events,
        ],
      };
    }
    const next = startRound(state.seed, shanties.state.battle!, 1, shanties.state);
    return {
      state: { ...shanties.state, battle: next },
      events: [
        ...marked.events,
        ...pyre.events,
        ...oneBody.events,
        ...wilbur.events,
        ...cauldron.events,
        ...shambler.events,
        ...impendingDoom.events,
        ...coveRoomStart.events,
        ...shanties.events,
        ...(collectorLoot.status === "ready"
          ? [
              {
                type: "dungeonUpdated" as const,
                message: `Collector Room：指定区域布置 ${deployed.loot!.placed.length} 个宝箱（有限堆抽空即止）`,
              },
            ]
          : []),
        event(next, "roundStarted", "开始第 1 轮"),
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
          ...event(battle, "initiativeDiscarded", "对应阵营没有可行动角色，弃掉先攻卡"),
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
              ...event(battle, "turnStarted", "先攻确定，等待回合开始效果"),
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
            { ...event(battle, "turnStarted", "按当前姿态开始回合"), actorId: actor.id, side },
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
  if (turn.type !== "hero" || turn.actorId !== command.actorId)
    return rejectBattleCommand(state, "当前不是这名英雄的行动回合");
  if (turn.mustMove) return rejectBattleCommand(state, "必须用下一行动离开无空间区域");
  const actor = battle.entities.find((entity) => entity.id === command.actorId)!;
  const position = STANCES.indexOf(actor.stance!);
  const nextPosition = position + (command.direction === "forward" ? -1 : 1);
  const stance = STANCES[nextPosition];
  const other = battle.entities.find(
    (entity) => entity.side === "hero" && !entity.dead && entity.stance === stance,
  );
  if (!stance || !other) return rejectBattleCommand(state, "换姿态必须和相邻英雄交换");
  const next: GameState = {
    ...state,
    battle: {
      ...battle,
      entities: battle.entities.map((entity) =>
        entity.id === actor.id
          ? { ...entity, stance }
          : entity.id === other.id
            ? { ...entity, stance: actor.stance! }
            : entity,
      ),
      encounter: { ...encounter, turn: { ...turn, actions: turn.actions - 1 } },
    },
  };
  const events = [
    { ...event(battle, "stanceChanged", "与相邻英雄交换姿态，棋子区域不变"), actorId: actor.id },
  ];
  return turn.actions === 1 ? finishTurn(next, actor.id, events) : { state: next, events };
}
