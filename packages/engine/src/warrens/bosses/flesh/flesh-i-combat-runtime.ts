import type { BattleEntity, BattleState, OneBodyLifePool } from "../../../shared/battle/battle";
import { distance } from "../../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import { createRng } from "../../../shared/core/rng";
import { compareCodeUnits } from "../../../shared/core/stable-json";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import {
  FLESH_I_ONE_BODY_POOL_ID,
  FLESH_I_ONE_BODY_PART_ORDER,
  FLESH_I_SCRIPT_ID,
  fleshOneBodyPartCardId,
  fleshOneBodyPartStance,
} from "./flesh-i";
import { getBossScript } from "../../../core/bosses/registry";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import { FLESH_II_SCRIPT_ID, FLESH_III_SCRIPT_ID, higherFleshPartCardId } from "./flesh-higher";
import {
  buildFleshICombatCatalog,
  buildFleshIICombatCatalog,
  buildFleshIIICombatCatalog,
} from "./flesh-i-catalog";
import type {
  BossScriptDefinition,
  BossSummonOk,
  FleshOneBodyPart,
} from "../../../core/bosses/types";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;

export function usesFleshIRoomSetup(state: GameState): boolean {
  const active = state.dungeon?.roomCards?.active;
  return active?.cardId === "room:warrens:11" && active.tileId === "room_tile:warrens:11";
}

export function moveOtherFleshPartsAtTurnEnd(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle;
  const actor = battle?.entities.find((entity) => entity.id === actorId);
  if (
    !battle ||
    !usesFleshIRoomSetup(state) ||
    actor?.dead ||
    actor?.oneBodyPoolId !== FLESH_I_ONE_BODY_POOL_ID
  )
    return { state, events };

  const parts = battle.entities
    .filter(
      (entity) =>
        !entity.dead && entity.id !== actorId && entity.oneBodyPoolId === actor.oneBodyPoolId,
    )
    .sort((a, b) => STANCES.indexOf(a.stance!) - STANCES.indexOf(b.stance!));
  let entities = battle.entities;
  let rngCursor = battle.rngCursor;
  const moves: GameEvent[] = [];
  for (const part of parts) {
    const steps = distance(battle.areas, part.areaId, actor.areaId);
    if (steps === null || steps === 0) continue;
    const area = battle.areas.find((entry) => entry.id === part.areaId)!;
    const candidates = area.adjacent
      .filter((id) => {
        if (distance(battle.areas, id, actor.areaId) !== steps - 1) return false;
        const capacity = battle.areas.find((entry) => entry.id === id)?.capacity ?? 0;
        const occupied = entities
          .filter((entry) => !entry.dead && entry.areaId === id)
          .reduce((sum, entry) => sum + (entry.side === "hero" ? 1 : (entry.stanceSlots ?? 1)), 0);
        return occupied < capacity;
      })
      .sort(compareCodeUnits);
    if (!candidates.length) continue;
    let destination = candidates[0]!;
    if (candidates.length > 1) {
      const rng = createRng(state.seed);
      for (let i = 0; i < rngCursor; i += 1) rng.next();
      destination = candidates[Math.floor(rng.next() * candidates.length)]!;
      rngCursor += 1;
    }
    entities = entities.map((entity) =>
      entity.id === part.id ? { ...entity, areaId: destination } : entity,
    );
    moves.push({
      type: "dungeonUpdated",
      message: `One Body：${part.id} 向 ${actorId} 移动至 ${destination}`,
    });
  }
  if (!moves.length) return { state, events };
  return {
    state: { ...state, battle: { ...battle, entities, rngCursor } },
    events: [...events, ...moves],
  };
}

export function readFleshIOneBodyPartBattleStartPlan(
  script: BossScriptDefinition,
  part: FleshOneBodyPart,
): BossSummonOk["value"] | null {
  if (
    script.id !== FLESH_I_SCRIPT_ID &&
    script.id !== FLESH_II_SCRIPT_ID &&
    script.id !== FLESH_III_SCRIPT_ID
  )
    return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "battleStartOneBodyPart",
    oneBodyPart: part,
  });
  if (result.status !== "ok") return null;
  return result.value;
}

export function readFleshIOneBodyMorphEnabled(script: BossScriptDefinition): boolean {
  if (script.id !== FLESH_I_SCRIPT_ID) return false;
  const result = runBossHook(script, "oneBodyMorph", {
    scriptId: script.id,
    round: 2,
  });
  return result.status === "ok" && result.effect === "randomPartCardPerStanceEachRoundStart";
}

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function fleshPartCardIdAtLevel(part: FleshOneBodyPart, level: 1 | 2 | 3): string {
  return level === 1 ? fleshOneBodyPartCardId(part) : higherFleshPartCardId(level, part);
}

function fleshPartCardIds(level: 1 | 2 | 3): readonly string[] {
  return FLESH_I_ONE_BODY_PART_ORDER.map((part) => fleshPartCardIdAtLevel(part, level));
}

function readPartCard(battle: BattleState, cardId: string): MonsterCardView | null {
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

function fleshEntities(battle: BattleState, level: 1 | 2 | 3): readonly BattleEntity[] {
  const ids = new Set(fleshPartCardIds(level));
  return livingMonsters(battle).filter(
    (entity) => entity.monsterCardId && ids.has(entity.monsterCardId),
  );
}

/** 生命效果结算后同步 One Body 共享 Life / wounds。 */
export function reconcileFleshOneBodyPools(
  battle: BattleState,
  entities: readonly BattleEntity[],
  sharedWounds?: number,
): readonly BattleEntity[] {
  const flesh = entities.filter(
    (entity) => entity.side === "monster" && entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID,
  );
  if (flesh.length === 0) return entities;
  const wounds = sharedWounds ?? Math.max(...flesh.map((entity) => entity.wounds));
  const stored = battle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID];
  const life = stored?.life ?? flesh.find((entity) => entity.life !== undefined)?.life ?? null;
  if (life === null) return entities;
  const pool = { life, wounds };
  const dead = pool.wounds >= pool.life;
  return entities.map((entity) => {
    if (entity.oneBodyPoolId !== FLESH_I_ONE_BODY_POOL_ID) return entity;
    return {
      ...entity,
      life: pool.life,
      wounds: pool.wounds,
      dead: dead || entity.dead,
    };
  });
}

export function withFleshOneBodyPoolState(
  battle: BattleState,
  entities: readonly BattleEntity[],
  sharedWounds?: number,
): BattleState {
  const synced = reconcileFleshOneBodyPools(battle, entities, sharedWounds);
  const flesh = synced.filter((entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID);
  if (flesh.length === 0) return { ...battle, entities: synced };
  const member = flesh[0]!;
  const life =
    battle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]?.life ??
    flesh.find((entity) => entity.life !== undefined)?.life;
  if (life === undefined) return { ...battle, entities: synced };
  const pool: OneBodyLifePool = { life, wounds: member.wounds };
  return {
    ...battle,
    entities: synced,
    oneBodyPools: { ...battle.oneBodyPools, [FLESH_I_ONE_BODY_POOL_ID]: pool },
  };
}

/** 共骰逐名结算后，将每个部位实际增加的伤口写入同一生命池。 */
export function settleFleshHeroTargetWounds(
  state: GameState,
  entities: readonly BattleEntity[],
): BattleState {
  const battle = state.battle!;
  const pool = battle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID];
  if (!usesFleshIRoomSetup(state) || !pool) return withFleshOneBodyPoolState(battle, entities);

  const total = entities
    .filter((entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID)
    .reduce((sum, entity) => sum + Math.max(0, entity.wounds - pool.wounds), 0);
  return withFleshOneBodyPoolState(battle, entities, pool.wounds + total);
}

/** 持续状态与反击走通用伤亡入口，在补位前同步共享伤口。 */
export function settleFleshIOneBodyCasualties(result: ApplyResult, ids: readonly string[]) {
  const battle = result.state.battle;
  const previousPool = battle?.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID];
  if (!battle || !previousPool || !usesFleshIRoomSetup(result.state)) return { result, ids };

  const members = battle.entities.filter(
    (entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID,
  );
  const changed = members.some((entity) => entity.wounds !== previousPool.wounds);
  const settled = changed ? withFleshOneBodyPoolState(battle, battle.entities) : battle;
  const pool = settled.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID] ?? previousPool;
  const includeAll =
    pool.wounds >= pool.life && (changed || members.some((entity) => ids.includes(entity.id)));
  return {
    result: changed ? { ...result, state: { ...result.state, battle: settled } } : result,
    ids: includeAll ? [...new Set([...ids, ...members.map((entity) => entity.id)])] : ids,
  };
}

/** The Flesh · One Body：Boss 战 `startBattle` 写入四部位 + 共享 Life 池。 */
export function applyFleshIOneBodyBattleStart(state: GameState): ApplyResult {
  let battle = state.battle;
  const d = state.dungeon;
  if (!battle || !d) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (
    scriptId !== FLESH_I_SCRIPT_ID &&
    scriptId !== FLESH_II_SCRIPT_ID &&
    scriptId !== FLESH_III_SCRIPT_ID
  )
    return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  const level = scriptId === FLESH_III_SCRIPT_ID ? 3 : scriptId === FLESH_II_SCRIPT_ID ? 2 : 1;

  const officialRoom = usesFleshIRoomSetup(state);
  if (officialRoom) {
    const cards =
      level === 3
        ? buildFleshIIICombatCatalog()
        : level === 2
          ? buildFleshIICombatCatalog()
          : buildFleshICombatCatalog();
    const ids = new Set(cards.map((card) => card.id));
    battle = {
      ...battle,
      monsters: [...(battle.monsters ?? []).filter((card) => !ids.has(card.id)), ...cards],
      entities: battle.entities.map((entity) => {
        const card = cards.find((entry) => entry.id === entity.monsterCardId);
        return card && entity.side === "monster" ? { ...entity, dodge: card.dodge! } : entity;
      }),
    };
  }
  const existing = fleshEntities(battle, level);
  if (existing.length >= 4) {
    const synced = withFleshOneBodyPoolState(battle, battle.entities);
    if (synced === battle) return { state, events: [] };
    return {
      state: { ...state, battle: synced },
      events: [
        {
          type: "dungeonUpdated",
          message: `${script.displayName} · One Body：四部位已在场，已同步共享 Life`,
        },
      ],
    };
  }

  if (existing.length === 0) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `${script.displayName} · One Body：缺少已核实 Head 实体，不能猜开战布置`,
        },
      ],
    };
  }

  const headCard = readPartCard(battle, fleshPartCardIdAtLevel("head", level));
  if (!headCard) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `${script.displayName} · One Body：缺少已核实部位卡，不能猜开战布置`,
        },
      ],
    };
  }

  let nextBattle = battle;
  const added: string[] = [];
  const poolLife = headCard.life;
  const poolWounds = Math.max(...existing.map((entity) => entity.wounds));
  for (const part of FLESH_I_ONE_BODY_PART_ORDER) {
    const cardId = fleshPartCardIdAtLevel(part, level);
    if (nextBattle.entities.some((entity) => entity.monsterCardId === cardId && !entity.dead)) {
      continue;
    }
    const plan = readFleshIOneBodyPartBattleStartPlan(script, part);
    if (!plan || plan.summonMonsterCardId !== cardId) {
      return {
        state,
        events: [
          {
            type: "commandRefused",
            message: `${script.displayName} · One Body：部位 ${part} 召唤计划未核实`,
          },
        ],
      };
    }
    const card = readPartCard(nextBattle, cardId);
    if (!card || (officialRoom && card.dodge === undefined)) {
      return {
        state,
        events: [
          {
            type: "commandRefused",
            message: `${script.displayName} · One Body：缺少已核实 ${part} 卡`,
          },
        ],
      };
    }
    const stance = plan.fixedStance ?? fleshOneBodyPartStance(part);
    const position = STANCES.indexOf(stance);
    if (position < 0 || !stanceTrackFree(nextBattle, position, 1)) {
      return {
        state,
        events: [
          {
            type: "commandRefused",
            message: `${script.displayName} · One Body：姿态轨 ${stance} 无空间`,
          },
        ],
      };
    }
    const areaId = officialRoom
      ? battle.monsterStanceAreas?.[stance]
      : stanceAreaId(nextBattle, stance);
    if (!areaId || !battle.areas.some((area) => area.id === areaId)) {
      return {
        state,
        events: [
          {
            type: "commandRefused",
            message: `${script.displayName} · One Body：缺 ${stance} 对应区域`,
          },
        ],
      };
    }
    const id = `flesh:${part}`;
    const entity: BattleEntity = {
      id,
      side: "monster",
      hero: null,
      monsterCardId: cardId,
      life: poolLife,
      wounds: poolWounds,
      dodge: officialRoom ? (card.dodge ?? 0) : 0,
      areaId,
      stance,
      stanceSlots: 1,
      shuffleResist: officialRoom && monsterShuffleResist(card),
      skillIds: [],
      guard: false,
      dead: poolWounds >= poolLife,
      bleed: [],
      blight: [],
      oneBodyPoolId: FLESH_I_ONE_BODY_POOL_ID,
      ...(officialRoom && card.innateProtection !== undefined
        ? { innateProtection: card.innateProtection, protection: card.innateProtection }
        : {}),
    };
    const monsters = nextBattle.monsters?.some((entry) => entry.id === cardId)
      ? nextBattle.monsters
      : [...(nextBattle.monsters ?? []), card];
    nextBattle = {
      ...nextBattle,
      monsters,
      entities: [...nextBattle.entities, entity],
    };
    added.push(part);
  }

  const withPool = withFleshOneBodyPoolState(
    nextBattle,
    nextBattle.entities.map((entity) =>
      entity.monsterCardId && fleshPartCardIds(level).includes(entity.monsterCardId)
        ? {
            ...entity,
            oneBodyPoolId: FLESH_I_ONE_BODY_POOL_ID,
            life: poolLife,
            wounds: poolWounds,
            dead: poolWounds >= poolLife,
          }
        : entity,
    ),
  );

  if (added.length === 0) return { state, events: [] };

  return {
    state: { ...state, battle: withPool },
    events: [
      {
        type: "dungeonUpdated",
        message: `${script.displayName} · One Body：写入 ${added.join("、")}（共享 Life ${poolLife}；${script.displayName}）`,
      },
    ],
  };
}

/** 每轮开始 morph：随机部位表未核实，拒绝且不消耗 RNG。 */
export function applyFleshOneBodyMorphAtRoundStart(state: GameState, round: number): ApplyResult {
  if (round <= 1) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (scriptId !== FLESH_I_SCRIPT_ID) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script || !readFleshIOneBodyMorphEnabled(script)) return { state, events: [] };
  return {
    state,
    events: [
      {
        type: "commandRefused",
        message: "The Flesh I · One Body morph：随机部位表 / 位移未核实，不能猜 morph",
      },
    ],
  };
}

export function isFleshOneBodyCombatMonsterCardId(cardId: string): boolean {
  return ([1, 2, 3] as const).some((level) => fleshPartCardIds(level).includes(cardId));
}
