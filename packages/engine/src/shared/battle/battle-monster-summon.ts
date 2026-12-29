import { monsterShuffleResist } from "../core/monster-defence";
import { compareCodeUnits } from "../core/stable-json";
import { applyHeroAreaEntryEffects } from "./battle-hero-area-entry";
import { planSummonCrowding } from "../core/summon-crowding";
import { applyVvulfBrigandThreat } from "../../warrens/bosses/encounter";
import { distance, rejectBattleCommand } from "./battle";
import type { BattleEntity, BattleState } from "./battle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { MonsterCardView } from "../core/monster-skill";
import { insertMonsterInitiative } from "../../core/bosses/monster-initiative";
import { readDungeonBossThreatScript } from "../../core/bosses/threat-script";
import { withLargeMonsterSpawnStatus } from "../../core/bosses/threat-passive-runtime";

export const MONSTER_SUMMON_STANCES = ["aggressive", "defensive", "ranged", "support"] as const;

function livingEntities(battle: BattleState) {
  return battle.entities.filter((e) => !e.dead);
}

export function occupiedMonsterStanceIndexes(battle: BattleState): Set<number> {
  const occupied = new Set<number>();
  for (const entity of livingEntities(battle).filter((e) => e.side === "monster")) {
    const start = MONSTER_SUMMON_STANCES.indexOf(
      entity.stance as (typeof MONSTER_SUMMON_STANCES)[number],
    );
    if (start < 0) continue;
    const width = entity.stanceSlots ?? 1;
    for (let slot = start; slot < start + width; slot += 1) occupied.add(slot);
  }
  return occupied;
}

export function pickOpenMonsterStance(
  occupied: Set<number>,
  width: 1 | 2,
): (typeof MONSTER_SUMMON_STANCES)[number] | undefined {
  for (const stance of MONSTER_SUMMON_STANCES) {
    const start = MONSTER_SUMMON_STANCES.indexOf(stance);
    if (start + width > MONSTER_SUMMON_STANCES.length) continue;
    let fits = true;
    for (let slot = start; slot < start + width; slot += 1) {
      if (occupied.has(slot)) fits = false;
    }
    if (fits) return stance;
  }
  return undefined;
}

export function readSummonMonsterCard(
  state: GameState,
  battle: BattleState,
  cardId: string,
): MonsterCardView | undefined {
  return (
    battle.monsters?.find((c) => c.id === cardId) ??
    state.dungeon?.battleCatalog?.monsters.find((c) => c.id === cardId)
  );
}

export function summonStanceSlotsFor(card: MonsterCardView): 1 | 2 {
  const tagged = card.type_position_tags?.includes("Large");
  if (tagged) return 2;
  const fromProfile = (card as MonsterCardView & { stanceSlots?: 1 | 2 }).stanceSlots;
  if (fromProfile === 1 || fromProfile === 2) return fromProfile;
  return 1;
}

export function readSummonMonsterDodge(
  card: MonsterCardView & { dodge?: number },
): number | undefined {
  if (Number.isSafeInteger(card.dodge) && card.dodge! >= 0) return card.dodge!;
  const printed = card.header_unlabeled_numbers?.find(
    (entry) => entry.anchor.type === "beside_icon" && entry.anchor.inside_icon?.key === "dodge",
  )?.numeric;
  return Number.isSafeInteger(printed) && printed! >= 0 ? printed! : undefined;
}

function zeroCapacityMechanicsActive(state: GameState): boolean {
  const packs = state.dungeon?.contentPacks;
  const battle = state.battle;
  if (!packs || !battle) return false;
  return (
    (packs.includes("weald") && battle.wealdMechanics === true) ||
    (packs.includes("cove") && battle.coveMechanics === true)
  );
}

function areaLegalForSummonEnd(state: GameState, areaId: string): boolean {
  const battle = state.battle!;
  const area = battle.areas.find((a) => a.id === areaId);
  if (!area || !Number.isSafeInteger(area.capacity)) return false;
  if (zeroCapacityMechanicsActive(state) && area.zeroCapacity === true) return false;
  return area.capacity! >= 1;
}

function entityWidth(entity: BattleEntity): number {
  return entity.side === "hero" ? 1 : entity.stanceSlots!;
}

function areaOccupancy(battle: BattleState, areaId: string, excludeId?: string): number {
  return livingEntities(battle)
    .filter((e) => e.areaId === areaId && e.id !== excludeId)
    .reduce((sum, e) => sum + entityWidth(e), 0);
}

function areaHasSpace(
  state: GameState,
  battle: BattleState,
  areaId: string,
  width: number,
  excludeId?: string,
): boolean {
  if (!areaLegalForSummonEnd(state, areaId)) return false;
  const area = battle.areas.find((a) => a.id === areaId)!;
  return areaOccupancy(battle, areaId, excludeId) + width <= area.capacity!;
}

/** 规则「召唤怪物的棋子放在哪里」：姿态对应区域挤占，与 Collector 规则对齐。 */
export function resolveSummonAreaPlacement(
  state: GameState,
  preferredAreaId: string,
  summonWidth: 1 | 2,
  optionId?: string,
  label = "战斗召唤",
  chainCrowding = state.chainCrowding === true,
):
  | { readonly battle: BattleState; readonly areaId: string }
  | {
      readonly status: "choice";
      readonly options: readonly { readonly id: string; readonly label: string }[];
    }
  | { readonly status: "invalid" }
  | { readonly status: "refused"; readonly message: string } {
  const battle = state.battle!;
  if (chainCrowding) return planSummonCrowding(state, preferredAreaId, summonWidth);
  const preferred = battle.areas.find((a) => a.id === preferredAreaId);
  if (!preferred || !areaLegalForSummonEnd(state, preferredAreaId))
    return {
      status: "refused",
      message: `${label}：姿态对应区域未核实或为零容量禁居格`,
    };
  if (areaHasSpace(state, battle, preferredAreaId, summonWidth))
    return optionId === undefined
      ? { battle, areaId: preferredAreaId }
      : { status: "refused", message: `${label}：挤占选择已过期` };

  const occupants = livingEntities(battle).filter((e) => e.areaId === preferredAreaId);
  const monsters = occupants.filter((e) => e.side === "monster");
  const monstersFull = monsters.reduce((n, e) => n + e.stanceSlots!, 0) >= preferred.capacity!;
  const movers = monstersFull ? monsters : occupants.filter((e) => e.side === "hero");
  const options = movers
    .flatMap((entity) => {
      const width = entityWidth(entity);
      const available = battle.areas
        .filter(
          (a) => a.id !== preferredAreaId && areaHasSpace(state, battle, a.id, width, entity.id),
        )
        .map((a) => ({ areaId: a.id, steps: distance(battle.areas, preferredAreaId, a.id) }))
        .filter((a) => a.steps !== null);
      if (!available.length) return [];
      const nearest = Math.min(...available.map((a) => a.steps!));
      return available
        .filter((a) => a.steps === nearest)
        .map((a) => ({
          id: JSON.stringify([entity.id, a.areaId]),
          label: `${entity.id} → ${a.areaId}`,
          entityId: entity.id,
          areaId: a.areaId,
        }));
    })
    .sort((a, b) => compareCodeUnits(a.id, b.id));
  if (!options.length) return { status: "refused", message: `${label}：挤占没有最近可用区域` };
  if (optionId !== undefined && !options.some((o) => o.id === optionId))
    return { status: "refused", message: `${label}：挤占选择已过期` };
  if (optionId === undefined && (monstersFull || options.length > 1))
    return {
      status: "choice",
      options: options.map(({ id, label: optLabel }) => ({ id, label: optLabel })),
    };
  const chosen = options.find((o) => o.id === optionId) ?? options[0]!;
  return {
    battle: {
      ...battle,
      entities: battle.entities.map((e) =>
        e.id === chosen.entityId ? { ...e, areaId: chosen.areaId } : e,
      ),
    },
    areaId: preferredAreaId,
  };
}

export function summonStanceAreaId(
  battle: BattleState,
  stance: (typeof MONSTER_SUMMON_STANCES)[number],
): string | null {
  const areaId = battle.monsterStanceAreas?.[stance];
  if (!areaId) return null;
  return areaId;
}

export type Rulebook31SummonOptions = {
  readonly entityId: string;
  readonly targetAreaId?: string;
  readonly chainCrowding?: true;
  readonly displacement?: string;
  readonly logLabel?: string;
  readonly withInitiative?: boolean;
  readonly chainEvents?: readonly GameEvent[];
};

/** 规则书 p.31：首空怪物姿态位 + 姿态对应板块区域；轨满则召唤无效。 */
export function summonMonsterRulebook31(
  state: GameState,
  cardId: string,
  options: Rulebook31SummonOptions,
): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const label = options.logLabel ?? "战斗召唤";
  const card = readSummonMonsterCard(state, battle, cardId);
  const dodge = card
    ? readSummonMonsterDodge(card as MonsterCardView & { dodge?: number })
    : undefined;
  if (
    !card ||
    card.verification.unverified ||
    !Number.isSafeInteger(card.life) ||
    card.life < 1 ||
    dodge === undefined
  ) {
    return rejectBattleCommand(state, `${label}：缺少已核准目录卡 ${cardId}`);
  }
  const width = summonStanceSlotsFor(card);
  const stance = pickOpenMonsterStance(occupiedMonsterStanceIndexes(battle), width);
  if (!stance) {
    return {
      state,
      events: [
        ...(options.chainEvents ?? []),
        { type: "dungeonUpdated", message: `${label}：姿态轨已满，召唤无效（规则书 p.31）` },
      ],
    };
  }
  const preferredAreaId = options.targetAreaId ?? summonStanceAreaId(battle, stance);
  if (!preferredAreaId) {
    return rejectBattleCommand(
      state,
      `${label}：缺少已核实 monsterStanceAreas（几何 hold；规则书 p.31）`,
    );
  }
  const placement = resolveSummonAreaPlacement(
    state,
    preferredAreaId,
    width,
    options.displacement,
    label,
    options.chainCrowding,
  );
  if ("status" in placement) {
    if (placement.status === "invalid") return { state, events: options.chainEvents ?? [] };
    if (placement.status === "refused") return rejectBattleCommand(state, placement.message);
    const choice = {
      id: `rulebook31-summon:${battle.choiceCursor}`,
      prompt: "召唤区域已满：选择角色与最近可用区域",
      options: placement.options,
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: {
            type: "rulebook31Summon",
            choice,
            cardId,
            entityId: options.entityId,
            ...(options.targetAreaId ? { targetAreaId: options.targetAreaId } : {}),
            ...(options.logLabel ? { logLabel: options.logLabel } : {}),
            ...(options.chainEvents?.length ? { chainEvents: options.chainEvents } : {}),
          },
        },
      },
      events: options.chainEvents ?? [],
      pendingChoice: choice,
    };
  }
  const areaId = placement.areaId;
  const entities = placement.battle.entities;
  const summonEntity: BattleEntity = {
    id: options.entityId,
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
  // 旧直接指定威胁的日志当时没有召唤触发。正式描述卡才在战中应用。
  const threat =
    width === 2 && state.dungeon ? readDungeonBossThreatScript(state.dungeon) : undefined;
  const description = threat?.combatEntry?.descriptionAbilityCardId;
  const spawned =
    description && state.dungeon?.imminentThreatDescriptionCardId === description
      ? withLargeMonsterSpawnStatus(state.dungeon, summonEntity, card)
      : { status: "ok" as const, entity: summonEntity };
  if (spawned.status === "refused") return rejectBattleCommand(state, spawned.reason);
  const withEntity: BattleState = {
    ...placement.battle,
    pending: null,
    entities: [...entities, spawned.entity],
    monsters: battle.monsters?.some((c) => c.id === card.id)
      ? battle.monsters
      : [...(battle.monsters ?? []), card],
    choiceCursor: battle.choiceCursor + 1,
  };
  const nextState = options.withInitiative
    ? insertMonsterInitiative({ ...state, battle: withEntity })
    : { ...state, battle: withEntity };
  let summonResult: ApplyResult = {
    state: nextState,
    events: [
      ...(options.chainEvents ?? []),
      {
        type: "dungeonUpdated",
        message: `${label}：${card.id} → ${stance} / ${areaId}（规则书 p.31）`,
      },
    ],
  };
  const prevAreaByEntityId = new Map(battle.entities.map((entry) => [entry.id, entry.areaId]));
  const displacedHeroes = entities
    .filter(
      (entry) =>
        entry.side === "hero" &&
        !entry.dead &&
        prevAreaByEntityId.get(entry.id) !== undefined &&
        prevAreaByEntityId.get(entry.id) !== entry.areaId,
    )
    .sort((a, b) => compareCodeUnits(a.id, b.id));
  for (const displacedHero of displacedHeroes) {
    const tele = applyHeroAreaEntryEffects(
      summonResult.state,
      displacedHero.id,
      [displacedHero.areaId],
      summonResult.events,
    );
    if (
      tele.events.some((event) => event.type === "commandRefused") ||
      tele.state.battle?.encounter?.turn.type === "finished" ||
      tele.state.battle?.encounter?.turn.type === "halted"
    )
      return tele;
    summonResult = tele;
  }
  return applyVvulfBrigandThreat(summonResult, [card.id]);
}

export function chooseRulebook31Summon(state: GameState, optionId: string): ApplyResult {
  const pending = state.battle?.pending;
  if (pending?.type !== "rulebook31Summon") {
    return rejectBattleCommand(state, "没有规则书 p.31 召唤挤占待选");
  }
  return summonMonsterRulebook31(state, pending.cardId, {
    entityId: pending.entityId,
    ...(pending.targetAreaId ? { targetAreaId: pending.targetAreaId } : {}),
    displacement: optionId,
    ...(pending.logLabel ? { logLabel: pending.logLabel } : {}),
    ...(pending.chainEvents?.length ? { chainEvents: pending.chainEvents } : {}),
    withInitiative: true,
  });
}
