import { monsterShuffleResist } from "../../shared/core/monster-defence";
import { rejectBattleCommand } from "../../shared/battle/battle";
import type { BattleEntity, BattleState } from "../../shared/battle/battle";
import type { ApplyResult, GameState, MonsterSkillResolvedEvent } from "../../shared/core/command";
import { recordMonsterSkill } from "../../shared/dungeon/encounter";
import type { MonsterCardView } from "../../shared/core/monster-skill";
import { insertMonsterInitiative } from "../../core/bosses/monster-initiative";
import {
  occupiedMonsterStanceIndexes,
  pickOpenMonsterStance,
  readSummonMonsterCard,
  readSummonMonsterDodge,
  resolveSummonAreaPlacement,
  summonStanceAreaId,
  summonStanceSlotsFor,
} from "../../shared/battle/battle-monster-summon";
import { buildWealdMonsterCatalog } from "./monster-catalog";
import { wealdPackSelected } from "../mechanics";

export {
  chooseRulebook31Summon,
  pickOpenMonsterStance,
  summonMonsterRulebook31,
  type Rulebook31SummonOptions,
} from "../../shared/battle/battle-monster-summon";

/** R-034 / rulings「召唤怪物的棋子放在哪里」：Weald 召唤挤占包装。 */
export function resolveWealdSummonAreaPlacement(
  state: GameState,
  preferredAreaId: string,
  summonWidth: 1 | 2,
  optionId?: string,
) {
  return resolveSummonAreaPlacement(state, preferredAreaId, summonWidth, optionId, "Weald 召唤");
}

/** 技能结算后接 R-230 召唤：首空姿态位 + 姿态对应区域（R-034、R31）。 */
export function continueWealdMonsterSummon(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
  displacement?: string,
): ApplyResult | null {
  const { wealdSummon: summon, ...continued } = resolved;
  if (!summon) return null;
  const state = result.state;
  if (!wealdPackSelected(state.dungeon?.contentPacks))
    return rejectBattleCommand(state, "Weald 召唤仅在启用 weald 内容包时生效");
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === resolved.actorId);
  if (actor?.dead) return recordMonsterSkill(result, continued, casualtyIds);

  const card = readSummonMonsterCard(state, battle, summon.cardId);
  const dodge = card
    ? readSummonMonsterDodge(card as MonsterCardView & { dodge?: number })
    : undefined;
  if (
    !card ||
    card.verification.unverified ||
    !Number.isSafeInteger(card.life) ||
    card.life < 1 ||
    dodge === undefined
  )
    return rejectBattleCommand(state, `Weald 召唤缺少已核准目录卡 ${summon.cardId}`);

  const width = summonStanceSlotsFor(card);
  const occupied = occupiedMonsterStanceIndexes(battle);
  const stance = pickOpenMonsterStance(occupied, width);
  if (!stance) {
    return recordMonsterSkill(
      {
        ...result,
        events: [
          ...result.events,
          { type: "dungeonUpdated", message: "Weald 召唤：怪物姿态轨已满，召唤无效（R31）" },
        ],
      },
      continued,
      casualtyIds,
    );
  }
  const preferredAreaId = summonStanceAreaId(battle, stance);
  if (!preferredAreaId)
    return rejectBattleCommand(
      state,
      "Weald 召唤需要已核实 monsterStanceAreas（板块几何 R-048 / Q-45）",
    );
  const placement = resolveWealdSummonAreaPlacement(state, preferredAreaId, width, displacement);
  if ("status" in placement) {
    if (placement.status === "invalid") return recordMonsterSkill(result, continued, casualtyIds);
    if (placement.status === "refused") return rejectBattleCommand(state, placement.message);
    const choice = {
      id: `weald-summon:${battle.choiceCursor}`,
      prompt: "Weald 召唤区域已满：选择角色与最近可用区域（R-034）",
      options: placement.options,
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "wealdSummon", choice, resolved, casualtyIds },
        },
      },
      events: result.events,
      pendingChoice: choice,
    };
  }

  const areaId = placement.areaId;
  const entities = placement.battle.entities;
  const summonEntity: BattleEntity = {
    id: `weald-summon:${summon.cardId}:${battle.choiceCursor}`,
    side: "monster",
    hero: null,
    monsterCardId: card.id,
    life: card.life,
    dodge,
    areaId,
    stance,
    stanceSlots: width,
    shuffleResist: monsterShuffleResist(card),
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    statusStacks: [],
    ...(card.innateProtection === undefined
      ? {}
      : { innateProtection: card.innateProtection, protection: card.innateProtection }),
  };
  const withEntity: BattleState = {
    ...placement.battle,
    pending: null,
    entities: [...entities, summonEntity],
    monsters: battle.monsters?.some((c) => c.id === card.id)
      ? battle.monsters
      : [...(battle.monsters ?? []), card],
    choiceCursor: battle.choiceCursor + 1,
  };
  const afterInitiative = insertMonsterInitiative({ ...state, battle: withEntity });
  return recordMonsterSkill(
    {
      state: afterInitiative,
      events: [
        ...result.events,
        {
          type: "dungeonUpdated",
          message: `Weald 召唤：${card.id} → ${stance} / ${areaId}，先攻洗入当前牌堆`,
        },
      ],
    },
    continued,
    casualtyIds,
  );
}

export function chooseWealdMonsterSummon(state: GameState, optionId: string): ApplyResult {
  const pending = state.battle?.pending;
  if (pending?.type !== "wealdSummon") return rejectBattleCommand(state, "没有 Weald 召唤待选");
  return continueWealdMonsterSummon(
    { state, events: [] },
    pending.resolved,
    pending.casualtyIds,
    optionId,
  )!;
}

/** 测试夹具：合并核准 Weald 战斗目录到 battle.monsters。 */
export function mergeWealdBattleMonsters(
  state: GameState,
  medium: unknown,
  large: unknown,
): GameState {
  if (!state.battle) return state;
  const catalog = buildWealdMonsterCatalog(medium, large);
  const existing = state.battle.monsters ?? [];
  const ids = new Set(existing.map((c) => c.id));
  return {
    ...state,
    battle: {
      ...state.battle,
      monsters: [...existing, ...catalog.filter((c) => !ids.has(c.id))],
    },
  };
}
