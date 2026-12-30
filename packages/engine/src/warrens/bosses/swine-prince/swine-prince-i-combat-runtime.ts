import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import { warrensStygianBossCritBonus } from "../../../core/bosses/stygian-boss-crit";
import type {
  ApplyResult,
  GameState,
  MonsterSkillResolvedEvent,
} from "../../../shared/core/command";
import { skillTargetView, writeResolution, distance } from "../../../shared/battle/battle";
import { applySkillHealth } from "../../../shared/battle/battle-health";
import { newlyDefeatedIds } from "../../../shared/dungeon/encounter-state";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import {
  readMonsterAttackView,
  resolveMonsterSkill,
  resolveMonsterSkillEffects,
} from "../../../shared/core/monster-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import {
  SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID,
  SWINE_PRINCE_I_ENRAGED_DESTRUCTION_SKILL_SLOT,
  SWINE_PRINCE_I_SCRIPT_ID,
  SWINE_PRINCE_I_SETUP,
  SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT,
  SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
  swinePrinceIWilburBattleStartStance,
} from "./swine-prince-i";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import { monsterCombatThreatDamageBonus } from "../../../core/bosses/threat-passive-runtime";
import {
  buildSwinePrinceICombatCatalog,
  buildSwinePrinceIICombatCatalog,
  buildSwinePrinceIIICombatCatalog,
} from "./swine-prince-i-catalog";
import {
  SWINE_PRINCE_II_CARD_ID,
  SWINE_PRINCE_II_SCRIPT_ID,
  WILBUR_II_CARD_ID,
  SWINE_PRINCE_III_CARD_ID,
  SWINE_PRINCE_III_SCRIPT_ID,
  WILBUR_III_CARD_ID,
} from "./swine-prince-higher";
import { resolveSwinePrinceEnragedDestruction } from "./swine-prince-i-enraged-destruction";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;
const princeCards = [
  SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID,
  SWINE_PRINCE_II_CARD_ID,
  SWINE_PRINCE_III_CARD_ID,
] as readonly string[];
const wilburCards = [
  SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
  WILBUR_II_CARD_ID,
  WILBUR_III_CARD_ID,
] as readonly string[];

export function usesSwinePrinceRoomSetup(state: GameState): boolean {
  const active = state.dungeon?.roomCards?.active;
  return active?.cardId === "room:warrens:10" && active.tileId === "room_tile:warrens:10";
}

export function expandSwinePrinceInitiativeDeck(
  deck: BattleEntity["side"][],
  battle: BattleState,
  state: GameState,
): BattleEntity["side"][] {
  if (!usesSwinePrinceRoomSetup(state) || !princeEntity(battle)) return deck;
  // Prince 已有一张，Wilbur 若在场也有一张。额外一张只属于 Prince。
  const princeCopies = SWINE_PRINCE_I_SETUP.monsterInitiativeCards - 1;
  return [...deck, ...Array<"monster">(princeCopies - 1).fill("monster")];
}

export function recordSwinePrinceTurn(state: GameState, actor: BattleEntity): GameState {
  const battle = state.battle;
  const encounter = battle?.encounter;
  if (
    !battle ||
    !encounter ||
    !usesSwinePrinceRoomSetup(state) ||
    !princeCards.includes(actor.monsterCardId ?? "") ||
    actor.dead
  )
    return state;
  return {
    ...state,
    battle: {
      ...battle,
      encounter: {
        ...encounter,
        swinePrinceActions: (encounter.swinePrinceActions ?? 0) + 1,
      },
    },
  };
}

export function swinePrinceActionQuotaReached(state: GameState, actor: BattleEntity): boolean {
  return (
    !usesSwinePrinceRoomSetup(state) ||
    actor.dead ||
    !princeCards.includes(actor.monsterCardId ?? "") ||
    (state.battle?.encounter?.swinePrinceActions ?? 0) >=
      SWINE_PRINCE_I_SETUP.monsterInitiativeCards - 1
  );
}

export function readSwinePrinceIWilburBattleStartPlan(
  script: BossScriptDefinition,
): BossSummonOk["value"] | null {
  if (
    script.id !== SWINE_PRINCE_I_SCRIPT_ID &&
    script.id !== SWINE_PRINCE_II_SCRIPT_ID &&
    script.id !== SWINE_PRINCE_III_SCRIPT_ID
  )
    return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "battleStartWilbur",
  });
  if (result.status !== "ok") return null;
  return result.value;
}

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function princeEntity(battle: BattleState): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) => princeCards.includes(entity.monsterCardId ?? ""));
}

function wilburEntity(battle: BattleState): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) => wilburCards.includes(entity.monsterCardId ?? ""));
}

export function readSwinePrinceIWilburMarkEnabled(script: BossScriptDefinition): boolean {
  if (script.id !== SWINE_PRINCE_I_SCRIPT_ID) return false;
  const result = runBossHook(script, "wilburMark", { scriptId: script.id });
  return (
    result.status === "ok" &&
    result.effect === "forceMarkSkillWhilePrinceAlive" &&
    result.skillSlot === SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT
  );
}

export function readSwinePrinceIWilburMarkSkillSlot(script: BossScriptDefinition): number | null {
  if (!readSwinePrinceIWilburMarkEnabled(script)) return null;
  const result = runBossHook(script, "wilburMark", { scriptId: script.id });
  if (result.status !== "ok") return null;
  return result.skillSlot;
}

/** Prince 仍在场且 Wilbur 轮到行动 → 强制 Mark 技能 slot，不走姿态骰表。 */
export function swinePrinceIWilburMarkShouldForceSkill(state: GameState, actorId: string): boolean {
  if (usesSwinePrinceRoomSetup(state)) return false;
  const battle = state.battle;
  if (!battle?.encounter || battle.monsterAction) return false;
  const turn = battle.encounter.turn;
  if (turn.type !== "monster" || turn.actorId !== actorId) return false;

  const scriptId = resolveEncounterBossScriptId(state);
  const script = scriptId ? getBossScript(scriptId) : undefined;
  if (!script || !readSwinePrinceIWilburMarkEnabled(script)) return false;

  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.dead || actor.monsterCardId !== SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID) {
    return false;
  }
  const prince = princeEntity(battle);
  return Boolean(prince);
}

function readWilburCard(battle: BattleState, cardId: string): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === cardId);
  if (!card || card.verification.unverified) return null;
  if (!Number.isInteger(card.life) || card.life < 1) return null;
  return card;
}

function stanceTrackFree(battle: BattleState, position: number, width: 1 | 2): boolean {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    const index = STANCES.indexOf(entity.stance as (typeof STANCES)[number]);
    if (index < 0) return false;
    for (let slot = index; slot < index + entity.stanceSlots!; slot += 1) occupied.add(slot);
  }
  for (let slot = position; slot < position + width; slot += 1) {
    if (occupied.has(slot)) return false;
  }
  return position >= 0 && position + width <= 4;
}

function stanceAreaId(battle: BattleState, stance: (typeof STANCES)[number]): string | null {
  const hero = battle.entities.find(
    (entity) => entity.side === "hero" && !entity.dead && entity.stance === stance,
  );
  return hero?.areaId ?? null;
}

/** Swine Prince I · Wilbur：Boss 战 `startBattle` 前写入 Wilbur 实体。 */
export function applySwinePrinceIWilburBattleStart(state: GameState): ApplyResult {
  let battle = state.battle;
  const d = state.dungeon;
  if (!battle || !d) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (
    scriptId !== SWINE_PRINCE_I_SCRIPT_ID &&
    scriptId !== SWINE_PRINCE_II_SCRIPT_ID &&
    scriptId !== SWINE_PRINCE_III_SCRIPT_ID
  )
    return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  if (!princeEntity(battle)) return { state, events: [] };
  if (wilburEntity(battle)) return { state, events: [] };

  const plan = readSwinePrinceIWilburBattleStartPlan(script);
  const levelTwo = scriptId === SWINE_PRINCE_II_SCRIPT_ID;
  const levelThree = scriptId === SWINE_PRINCE_III_SCRIPT_ID;
  const wilburCardId = levelThree
    ? WILBUR_III_CARD_ID
    : levelTwo
      ? WILBUR_II_CARD_ID
      : SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID;
  if (!plan || plan.summonMonsterCardId !== wilburCardId) {
    return { state, events: [] };
  }
  const officialRoom = usesSwinePrinceRoomSetup(state);
  if (officialRoom) {
    const cards = levelThree
      ? buildSwinePrinceIIICombatCatalog()
      : levelTwo
        ? buildSwinePrinceIICombatCatalog()
        : buildSwinePrinceICombatCatalog();
    const ids = new Set(cards.map((card) => card.id));
    battle = {
      ...battle,
      monsters: [...(battle.monsters ?? []).filter((card) => !ids.has(card.id)), ...cards],
    };
  }
  const fixedStance = officialRoom
    ? swinePrinceIWilburBattleStartStance(true)
    : (plan.fixedStance ?? swinePrinceIWilburBattleStartStance());

  const card = readWilburCard(battle, wilburCardId);
  if (!card) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Swine Prince Wilbur 缺少已核实 ${wilburCardId}，不能猜开战布置`,
        },
      ],
    };
  }

  const position = STANCES.indexOf(fixedStance);
  const width = 1 as const;
  if (!stanceTrackFree(battle, position, width)) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Swine Prince Wilbur ${fixedStance} 姿态轨无空间，不能猜开战布置`,
        },
      ],
    };
  }

  const areaId = officialRoom
    ? battle.monsterStanceAreas?.[fixedStance]
    : stanceAreaId(battle, fixedStance);
  if (!areaId || !battle.areas.some((area) => area.id === areaId)) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Swine Prince Wilbur 缺 ${fixedStance} 对应区域，不能猜落点`,
        },
      ],
    };
  }

  const wilburId = "boss:swine-prince:wilbur";
  const dodge =
    (card as MonsterCardView & { readonly dodge?: number }).dodge ??
    (card as { readonly dodge?: number }).dodge ??
    0;
  const entity: BattleEntity = {
    id: wilburId,
    side: "monster",
    hero: null,
    monsterCardId: card.id,
    life: card.life,
    dodge,
    areaId,
    stance: fixedStance,
    stanceSlots: width,
    shuffleResist: monsterShuffleResist(card),
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    ...(card.innateProtection === undefined
      ? {}
      : { innateProtection: card.innateProtection, protection: card.innateProtection }),
    bleed: [],
    blight: [],
  };

  return {
    state: {
      ...state,
      battle: {
        ...battle,
        entities: [...battle.entities, entity],
        monsters: battle.monsters?.some((entry) => entry.id === card.id)
          ? battle.monsters
          : [...(battle.monsters ?? []), card],
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `${script.displayName} · Wilbur：${officialRoom ? "远程" : "支援"}姿态开局写入 ${wilburId}（${areaId}；${script.displayName}）`,
      },
    ],
  };
}

export function readSwinePrinceIEnragedDestructionEnabled(script: BossScriptDefinition): boolean {
  if (script.id !== SWINE_PRINCE_I_SCRIPT_ID) return false;
  const result = runBossHook(script, "enragedDestruction", { scriptId: script.id });
  return (
    result.status === "ok" &&
    result.effect === "princeUsesSkillWhenWilburDamaged" &&
    result.targetPolicy === "offendingHero" &&
    result.skillSlot === SWINE_PRINCE_I_ENRAGED_DESTRUCTION_SKILL_SLOT
  );
}

export function readSwinePrinceIEnragedDestructionSkillSlot(
  script: BossScriptDefinition,
): number | null {
  if (!readSwinePrinceIEnragedDestructionEnabled(script)) return null;
  const result = runBossHook(script, "enragedDestruction", { scriptId: script.id });
  if (result.status !== "ok") return null;
  return result.skillSlot;
}

function wilburWoundsIncreased(
  before: readonly BattleEntity[],
  after: readonly BattleEntity[],
  includeLethal = false,
): boolean {
  const prior = before.find(
    (entity) => wilburCards.includes(entity.monsterCardId ?? "") && !entity.dead,
  );
  const next = after.find((entity) => entity.id === prior?.id && (includeLethal || !entity.dead));
  if (!prior || !next) return false;
  return next.wounds > prior.wounds;
}

/** Wilbur 本技能结算后伤口增加 → Prince 对施法英雄立即 Enraged Destruction（不占用怪物回合）。 */
export function applySwinePrinceIEnragedDestruction(
  state: GameState,
  offendingHeroId: string,
): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (
    (scriptId === SWINE_PRINCE_II_SCRIPT_ID || scriptId === SWINE_PRINCE_III_SCRIPT_ID) &&
    usesSwinePrinceRoomSetup(state)
  ) {
    const prince = princeEntity(battle);
    return prince ? resolveSwinePrinceEnragedDestruction(state, prince) : { state, events: [] };
  }
  if (scriptId !== SWINE_PRINCE_I_SCRIPT_ID) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script || !readSwinePrinceIEnragedDestructionEnabled(script)) return { state, events: [] };

  const prince = princeEntity(battle);
  if (!prince) return { state, events: [] };
  if (usesSwinePrinceRoomSetup(state)) {
    return resolveSwinePrinceEnragedDestruction(state, prince);
  }
  const offender = battle.entities.find(
    (entity) => entity.id === offendingHeroId && entity.side === "hero" && !entity.dead,
  );
  if (!offender) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Enraged Destruction：缺有效施法英雄" }],
    };
  }

  const card = battle.monsters?.find((entry) => entry.id === prince.monsterCardId);
  if (!card || card.verification.unverified) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "Enraged Destruction：Swine Prince 卡未核实",
        },
      ],
    };
  }
  if (prince.life !== card.life) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Enraged Destruction：Prince Life 不一致" }],
    };
  }

  const skillSlot = readSwinePrinceIEnragedDestructionSkillSlot(script);
  if (skillSlot === null) return { state, events: [] };
  const attack = readMonsterAttackView(card, skillSlot);
  if (attack.status === "refused") {
    return {
      state,
      events: [{ type: "commandRefused", message: attack.reason }],
    };
  }

  const actorArea = battle.areas.find((entry) => entry.id === prince.areaId);
  const targetArea = battle.areas.find((entry) => entry.id === offender.areaId);
  if (!actorArea || !targetArea) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Enraged Destruction：区域几何未核实" }],
    };
  }
  const areaDistance =
    prince.areaId === offender.areaId ? 0 : distance(battle.areas, prince.areaId, offender.areaId);
  if (areaDistance === null) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Enraged Destruction：Prince 与目标不可达" }],
    };
  }

  const heights = { low: 0, normal: 1, high: 2 };
  let cursor = battle.rngCursor;
  const roll = nextBattleRoll(state.seed, cursor);
  cursor += 1;
  const combat = {
    actor: {
      id: prince.id,
      wounds: prince.wounds,
      ...(prince.buffStacks === undefined ? {} : { buffStacks: prince.buffStacks }),
      ...(prince.shuffleResist === undefined ? {} : { shuffleResist: prince.shuffleResist }),
    },
    target: skillTargetView(offender, battle),
    areaDistance,
    light: battle.light,
    targetAreaLower: heights[actorArea.elevation] > heights[targetArea.elevation],
    guardedHeroOmitted:
      !offender.guard &&
      battle.entities.some((entry) => entry.side === "hero" && !entry.dead && entry.guard),
    untargetedHeroesBesideTarget: battle.entities
      .filter(
        (entry) =>
          entry.side === "hero" &&
          !entry.dead &&
          entry.id !== offender.id &&
          entry.areaId === offender.areaId,
      )
      .map((entry) => ({ ...entry, stress: entry.stress! })),
    threatFlatDamageBonus: monsterCombatThreatDamageBonus(state.dungeon, card),
    questMonsterCritBonus: warrensStygianBossCritBonus(state.dungeon, card.id),
  };

  const resolved = resolveMonsterSkill(card, skillSlot, combat, roll);
  if (resolved.status === "refused") {
    return { state, events: [{ type: "commandRefused", message: resolved.reason }] };
  }
  const effects = resolveMonsterSkillEffects(card, skillSlot, combat, roll);
  if (effects.status === "refused") {
    return { state, events: [{ type: "commandRefused", message: effects.reason }] };
  }
  if (resolved.resolution.skipped.length) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Enraged Destruction：技能效果未全接入" }],
    };
  }

  const entities = battle.entities.map((entry) => {
    const updated = writeResolution(entry, prince.id, offender.id, resolved.resolution, false);
    return entry.id === prince.id ? { ...updated, dead: resolved.actorDead } : updated;
  });
  const health = applySkillHealth(
    { ...battle, entities, rngCursor: cursor },
    entities,
    effects,
    state.seed,
    cursor,
  );
  if (health.status === "refused") {
    return { state, events: [{ type: "commandRefused", message: health.reason }] };
  }

  const skillEvent: MonsterSkillResolvedEvent = {
    type: "monsterSkillResolved",
    message: "Swine Prince I · Enraged Destruction 已结算",
    actorId: prince.id,
    skillSlot,
    roll,
    actorDead: resolved.actorDead,
    resolution: resolved.resolution,
  };

  return {
    state: {
      ...state,
      battle: {
        ...battle,
        entities: health.entities,
        rngCursor: health.rngCursor,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Swine Prince I · Enraged Destruction：Wilbur 受伤 → Prince 反击 ${offender.id}（slot ${skillSlot}）`,
      },
      skillEvent,
      ...health.events,
    ],
  };
}

/** 英雄技能结算后链接 Enraged Destruction（Wilbur 伤口增加且 Prince 在场）。 */
export function chainSwinePrinceIEnragedDestructionAfterHeroSkill(
  result: ApplyResult,
  beforeEntities: readonly BattleEntity[],
  heroActorId: string,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  const battle = result.state.battle;
  if (!battle?.encounter) return result;
  const official = usesSwinePrinceRoomSetup(result.state);
  if (!wilburWoundsIncreased(beforeEntities, battle.entities, official)) return result;
  if (official) {
    const wilbur = battle.entities.find((entity) =>
      wilburCards.includes(entity.monsterCardId ?? ""),
    );
    const damaged = result.events.some((event) => {
      const resolutions =
        event.type === "heroSkillResolved"
          ? [event.resolution]
          : event.type === "heroSkillTargetsResolved"
            ? event.resolutions
            : [];
      return resolutions.some(
        (resolution) => resolution.targetId === wilbur?.id && (resolution.damageDealt ?? 0) > 0,
      );
    });
    if (!damaged) return result;
  }
  const enraged = applySwinePrinceIEnragedDestruction(result.state, heroActorId);
  if (enraged.events.some((event) => event.type === "commandRefused")) return enraged;
  let state = enraged.state;
  const continuation = state.battle?.shuffleContinuation;
  if (official && continuation?.type === "heroSkillResolved") {
    state = {
      ...state,
      battle: {
        ...state.battle!,
        shuffleContinuation: {
          ...continuation,
          casualtyIds: [
            ...(continuation.casualtyIds ?? []),
            ...newlyDefeatedIds(battle, state.battle!.entities),
          ],
        },
      },
    };
  }
  return {
    state,
    events: [...result.events, ...enraged.events],
  };
}

export function chainSwinePrinceAfterWilburRiposte(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  const state = result.state;
  if (
    !usesSwinePrinceRoomSetup(state) ||
    !state.battle?.entities.some(
      (entity) =>
        entity.id === resolved.actorId && wilburCards.includes(entity.monsterCardId ?? ""),
    )
  )
    return result;
  const multi = result.events.find((event) => event.type === "monsterSkillTargetsResolved");
  const resolutions = multi?.resolutions ?? [resolved.resolution];
  if (!resolutions.some((resolution) => (resolution.riposteDamage ?? 0) > 0)) return result;
  const prince = princeEntity(state.battle);
  if (!prince) return result;
  const reaction = resolveSwinePrinceEnragedDestruction(state, prince);
  return { ...reaction, events: [...result.events, ...reaction.events] };
}
