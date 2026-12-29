import { isAbsoluteNothingnessEntity } from "../ancestor/absolute-nothingness-piece";
import { GESTATING_HEART_DISPERSION } from "../../../../../data/src/core/bosses/final/gestating-heart";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import { planSummonCrowding } from "../../../shared/core/summon-crowding";
import { compareCodeUnits } from "../../../shared/core/stable-json";
import poolFile from "../../../../../data/normalized/corebox/darkest_monster_pool.json";
import { darkestMonsterPoolFileSchema } from "../../../../../data/src/core/monsters/darkest-monster-pool";
import {
  rejectBattleCommand,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { finishTurn } from "../../../shared/dungeon/encounter";
import { insertMonsterInitiative } from "../monster-initiative";
import type { SkillStance } from "../../heroes/hero-skill";
import { readCoreMonsterNoAcc, type MonsterCardView } from "../../../shared/core/monster-skill";
import { createRng } from "../../../shared/core/rng";
import { FINAL_BATTLE_MONSTER_STANCE_AREAS } from "./final-battle-areas";
import { GESTATING_HEART_MONSTER_CARD_ID } from "./gestating-heart-ichor";
import { readFinalFormSequence } from "./final-form-sequence";

const STANCE_ORDER: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

const DARKEST_SUMMON_POOL = darkestMonsterPoolFileSchema.parse(poolFile).cards;
/** 按 combatCardId 字典序固定，使同一种子和游标产生相同抽选结果。 */
const DARKEST_SUMMON_POOL_CARD_IDS = [...DARKEST_SUMMON_POOL.map((card) => card.combatCardId)].sort(
  (a, b) => compareCodeUnits(a, b),
);

function summonActive(state: GameState): boolean {
  const sequence = readFinalFormSequence(state);
  return sequence?.current?.id === "gestatingHeart" && sequence.progress.status === "fighting";
}

function livingMonsters(battle: BattleState): BattleEntity[] {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

/** 最终战形态被击败时，收起该形态的伴随怪或区域棋子。 */
export function clearFinalFormCompanions(result: ApplyResult, ids: readonly string[]) {
  const { state } = result;
  const sequence = readFinalFormSequence(state);
  if (!sequence?.current || sequence.progress.status !== "fighting") return { result, ids };
  if (sequence.current.id === "heartOfDarkness") return { result, ids };
  const bossCardId = sequence.current.actor.cardId;
  const battle = state.battle!;
  if (
    !battle.entities.some(
      (entity) =>
        entity.side === "monster" &&
        entity.monsterCardId === bossCardId &&
        entity.dead &&
        ids.includes(entity.id),
    )
  )
    return { result, ids };
  // 区域棋子不算击杀，不生成阵亡事件，不参与姿态补位。
  if (sequence.current.id === "ancestor2") {
    const entities = battle.entities.filter((entity) => !isAbsoluteNothingnessEntity(entity));
    return { result: { ...result, state: { ...state, battle: { ...battle, entities } } }, ids };
  }
  const companions = livingMonsters(battle);
  if (!companions.length) return { result, ids };
  return {
    ids: [...ids, ...companions.map((entity) => entity.id)],
    result: {
      ...result,
      state: {
        ...state,
        battle: {
          ...battle,
          entities: battle.entities.map((entity) =>
            companions.includes(entity) ? { ...entity, dead: true } : entity,
          ),
        },
      },
    },
  };
}

function gestatingHeartActor(
  state: GameState,
  actorId: string,
): { readonly battle: BattleState; readonly actor: BattleEntity } | ApplyResult {
  const battle = state.battle;
  if (!battle?.encounter) return rejectBattleCommand(state, "尚未进入战斗回合");
  if (!summonActive(state))
    return rejectBattleCommand(state, "Summon 仅适用于最终战 Gestating Heart 形态");
  const turn = battle.encounter.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, "Summon 须于 Gestating Heart 怪物回合执行");
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.monsterCardId !== GESTATING_HEART_MONSTER_CARD_ID
  )
    return rejectBattleCommand(state, "仅 Gestating Heart 实体可执行 Summon");
  return { battle, actor };
}

function occupiedMonsterStanceIndexes(battle: BattleState): Set<number> {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    const start = STANCE_ORDER.indexOf(entity.stance!);
    if (start < 0) continue;
    const width = entity.stanceSlots ?? 1;
    for (let slot = start; slot < start + width; slot += 1) occupied.add(slot);
  }
  return occupied;
}

function pickOpenMonsterStance(occupied: Set<number>, width: 1 | 2): SkillStance | undefined {
  for (const stance of STANCE_ORDER) {
    const start = STANCE_ORDER.indexOf(stance);
    if (start + width > STANCE_ORDER.length) continue;
    let fits = true;
    for (let slot = start; slot < start + width; slot += 1) {
      if (occupied.has(slot)) fits = false;
    }
    if (fits) return stance;
  }
  return undefined;
}

function readMonsterCard(
  state: GameState,
  battle: BattleState,
  cardId: string,
): (MonsterCardView & { readonly dodge?: number; readonly life?: number }) | undefined {
  const fromBattle = battle.monsters?.find((entry) => entry.id === cardId);
  if (fromBattle)
    return fromBattle as MonsterCardView & { readonly dodge?: number; readonly life?: number };
  return state.dungeon?.battleCatalog?.monsters.find((entry) => entry.id === cardId) as
    (MonsterCardView & { readonly dodge?: number; readonly life?: number }) | undefined;
}

function readMonsterDodge(card: MonsterCardView & { readonly dodge?: number }): number | undefined {
  if (Number.isSafeInteger(card.dodge) && card.dodge! >= 0) return card.dodge!;
  const printed = card.header_unlabeled_numbers?.find(
    (entry) => entry.anchor.type === "beside_icon" && entry.anchor.inside_icon?.key === "dodge",
  )?.numeric;
  return Number.isSafeInteger(printed) && printed! >= 0 ? printed! : undefined;
}

function readPoolStanceSlots(cardId: string): 1 | 2 {
  const entry = DARKEST_SUMMON_POOL.find((card) => card.combatCardId === cardId);
  return entry?.stanceSlots ?? 1;
}

function summonablePoolCardIds(state: GameState, battle: BattleState): readonly string[] {
  return DARKEST_SUMMON_POOL_CARD_IDS.filter((cardId) => {
    const card = readMonsterCard(state, battle, cardId);
    if (!card || !Number.isInteger(card.life) || card.life < 1) return false;
    return readMonsterDodge(card) !== undefined;
  });
}

function pickRandomDarkestMonsterCardId(
  state: GameState,
  battle: BattleState,
): { readonly cardId: string; readonly rngCursor: number } | { readonly error: string } {
  const eligible = summonablePoolCardIds(state, battle);
  if (!eligible.length)
    return {
      error: "Summon：最暗怪物牌池无可用 Life/Dodge 目录项",
    };
  const rng = createRng(state.seed);
  for (let index = 0; index < battle.rngCursor; index += 1) rng.next();
  const pick = Math.floor(rng.next() * eligible.length);
  return { cardId: eligible[pick]!, rngCursor: battle.rngCursor + 1 };
}

/**
 * 从最暗地牢怪物池抽选并部署到第一个可用姿态。
 * 同 cardId 已在场仍允许再召唤（卡面 random；引擎无唯一约束）。
 */
export function applyGestatingHeartSummon(state: GameState, actorId: string): ApplyResult {
  const resolved = gestatingHeartActor(state, actorId);
  if ("events" in resolved) return resolved;
  const { battle } = resolved;
  const heartCard = readMonsterCard(state, battle, GESTATING_HEART_MONSTER_CARD_ID);
  const dispersion = heartCard?.skills.find(({ slot }) => slot === GESTATING_HEART_DISPERSION.slot);
  if (
    dispersion?.rules?.coreNoAcc &&
    heartCard &&
    !readCoreMonsterNoAcc(heartCard, GESTATING_HEART_DISPERSION.slot)
  )
    return rejectBattleCommand(state, "Dispersion 缺少核准召唤规则");

  const occupied = occupiedMonsterStanceIndexes(battle);
  const picked = pickRandomDarkestMonsterCardId(state, battle);
  if ("error" in picked) return rejectBattleCommand(state, picked.error);

  const stanceSlots = readPoolStanceSlots(picked.cardId);
  const stance = pickOpenMonsterStance(occupied, stanceSlots);
  if (!stance) return rejectBattleCommand(state, "Summon：无可用怪物姿态占位");

  const card = readMonsterCard(state, battle, picked.cardId);
  if (!card || !Number.isInteger(card.life) || card.life < 1)
    return rejectBattleCommand(state, `${picked.cardId} 缺少 Life 或战斗目录条目`);
  const dodge = readMonsterDodge(card);
  if (dodge === undefined) return rejectBattleCommand(state, `${picked.cardId} 缺少已核实 Dodge`);

  const entity: BattleEntity = {
    id: `gestating-summon:${picked.cardId}:${battle.choiceCursor}`,
    side: "monster",
    hero: null,
    monsterCardId: picked.cardId,
    life: card.life,
    dodge,
    areaId: FINAL_BATTLE_MONSTER_STANCE_AREAS[stance],
    stance,
    stanceSlots,
    ...(monsterShuffleResist(card) ? { shuffleResist: true } : {}),
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    ...(card.innateProtection === undefined
      ? {}
      : { innateProtection: card.innateProtection, protection: card.innateProtection }),
  };

  const placement = state.chainCrowding
    ? planSummonCrowding(
        { ...state, battle: { ...battle, rngCursor: picked.rngCursor } },
        entity.areaId,
        stanceSlots,
      )
    : null;
  if (placement && "status" in placement)
    return finishTurn(
      { ...state, battle: { ...battle, rngCursor: picked.rngCursor, monsterAction: null } },
      actorId,
      [{ type: "dungeonUpdated", message: "Summon：连锁挤占无法腾出足够空间" }],
    );
  const placed = placement?.battle ?? battle;
  const nextBattle = {
    ...placed,
    entities: [...placed.entities, entity],
    rngCursor: placement?.battle.rngCursor ?? picked.rngCursor,
    choiceCursor: battle.choiceCursor + 1,
    monsterAction: null,
  };
  return finishTurn(insertMonsterInitiative({ ...state, battle: nextBattle }), actorId, [
    {
      type: "dungeonUpdated",
      message: `Gestating Heart · Summon：随机召唤 ${picked.cardId} → ${stance}，洗入 1 张怪物先攻`,
    },
  ]);
}

export type ApplyGestatingHeartSummonCommand = {
  readonly type: "applyGestatingHeartSummon";
  readonly actorId: string;
};

/** 最终战 Gestating Heart 怪物回合：其唯一技能 Dispersion 的效果线是 Summon，由本模块接管选招。 */
export function gestatingHeartSkillAiShouldReplacePrepare(
  state: GameState,
  actorId: string,
): boolean {
  if (!summonActive(state)) return false;
  const actor = state.battle?.entities.find((entity) => entity.id === actorId);
  return (
    actor?.side === "monster" &&
    !actor.dead &&
    actor.monsterCardId === GESTATING_HEART_MONSTER_CARD_ID
  );
}

/**
 * 自动选招：`monster_large:p019` slot 1 Dispersion 的卡面效果只有 Summon。
 * 有可用姿态位 → 走既有随机召唤；无位或召唤被拒 → 本回合结束并记录原因。
 */
export function applyGestatingHeartDispersion(state: GameState, actorId: string): ApplyResult {
  const resolved = gestatingHeartActor(state, actorId);
  if ("events" in resolved) return resolved;
  const summon = applyGestatingHeartSummon(state, actorId);
  const refused = summon.events.find((event) => event.type === "commandRefused");
  if (!refused || refused.type !== "commandRefused") return summon;
  return finishTurn(state, actorId, [
    {
      type: "dungeonUpdated",
      message: `Gestating Heart · Dispersion：召唤未执行（${refused.message}），本回合结束`,
    },
  ]);
}
