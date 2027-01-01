import { sameJsonValue } from "../../../shared/core/stable-json";
import { distance, rejectBattleCommand, type BattleEntity } from "../../../shared/battle/battle";
import type { PlayMonsterSkillCommand } from "../../../shared/battle/battle-monster";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { selectMonsterTarget } from "../../../shared/core/monster-target";
import { finishTurn } from "../../../shared/dungeon/encounter-turn-end";
import { isCampaignExpeditionMode } from "../../../shared/hamlet/campaign-expedition-mode";
import { insertMonsterInitiative } from "../../../core/bosses/monster-initiative";
import { resolveWealdSummonAreaPlacement } from "../../monsters/monster-summon";
import { WEALD_POUNDER_I_CONTENT as content } from "./pounder-i-content";
import { createPounderIEntity } from "./pounder-i-projection";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import { readPounderRuntimeContext } from "./pounder-shared";

/** 核心盒 I 级 Brigand 系列怪物卡 ID（由 pounder-i-content.test.ts 守卫不与核心目录漂移）。 */
export const CORE_BRIGAND_LEVEL_1_CARD_IDS = [
  "monster_medium:p024",
  "monster_medium:p027",
  "monster_medium:p030",
  "monster_large:p002",
] as const;

/** 核心盒全部等级 Brigand 系列怪物卡 ID（含 III 级 Raider / Hunter）。 */
export const CORE_BRIGAND_ALL_CARD_IDS = [
  ...CORE_BRIGAND_LEVEL_1_CARD_IDS,
  "monster_medium:p056",
  "monster_medium:p059",
] as const;

// W4：按真实卡名与等级识别 Brigands，不按 Human 类型扩大清场范围。
const brigands = new Set<string>([content.faces[1].rawId, ...CORE_BRIGAND_LEVEL_1_CARD_IDS]);
const pounderCardId = content.faces[0].rawId;
const matchmanCardId = content.faces[1].rawId;
const composition = content.abilities.reinforcements;
const stances = ["aggressive", "defensive", "ranged", "support"] as const;

type Participant = Pick<BattleEntity, "id" | "side" | "dead" | "areaId" | "monsterCardId">;

function livingMonsters(entities: readonly Participant[]) {
  if (new Set(entities.map((e) => e.id)).size !== entities.length)
    throw new Error("Pounder 战斗实体 ID 重复");
  return entities.filter((e) => e.side === "monster" && !e.dead);
}

function uniquePounder(entities: readonly Participant[], cardId: string = pounderCardId) {
  const pounders = entities.filter((e) => e.monsterCardId === cardId);
  if (pounders.length > 1) throw new Error("Pounder I 战斗不能包含多个活体 Pounder");
  return pounders[0];
}

/** 调用方在能力窗口传入真实场上实体；只规划缺额，不分配卡牌或区域。 */
export function planPounderIReinforcements(
  entities: readonly Participant[],
  binding?: {
    pounderCardId: string;
    matchmanCardId: string;
    companionCardId: string;
    companions: number;
  },
) {
  const bossId = binding?.pounderCardId ?? pounderCardId;
  const matchmanId = binding?.matchmanCardId ?? matchmanCardId;
  const companionId = binding?.companionCardId ?? composition.fusilierCardId;
  const companions = binding?.companions ?? composition.fusiliers;
  const living = livingMonsters(entities);
  const pounder = uniquePounder(living, bossId);
  if (!pounder) return { kind: "none", reason: "pounderAbsent" } as const;
  if (living.some((e) => e.monsterCardId === matchmanId))
    return { kind: "none", reason: "matchmanPresent" } as const;
  const fusiliers = living.filter((e) => e.monsterCardId === companionId).length;
  return {
    kind: "reinforcements",
    sourceId: pounder.id,
    additions: [
      { cardId: matchmanId, count: composition.matchmen },
      { cardId: companionId, count: Math.max(0, companions - fusiliers) },
    ].filter((entry) => entry.count > 0),
  } as const;
}

/** Fire in the Hole! 无命中掷骰；只授予炮击触发，炮击本身仍走普通目标/命中流程。 */
export function planPounderIFireInTheHole(
  entities: readonly Participant[],
  actorId: string,
  binding?: { pounderCardId: string; matchmanCardId: string },
) {
  const bossId = binding?.pounderCardId ?? pounderCardId;
  const matchmanId = binding?.matchmanCardId ?? matchmanCardId;
  const living = livingMonsters(entities);
  const actor = living.find((e) => e.id === actorId);
  if (!actor || actor.monsterCardId !== matchmanId)
    throw new Error("Fire in the Hole! 需要存活的 I 级 Matchman");
  const pounder = uniquePounder(living, bossId);
  if (!pounder) return { kind: "none", reason: "pounderAbsent" } as const;
  if (!actor.areaId || !pounder.areaId) throw new Error("炮击触发缺少实际区域");
  if (actor.areaId !== pounder.areaId) return { kind: "none", reason: "differentArea" } as const;
  return {
    kind: "triggerSkill",
    sourceId: actor.id,
    actorId: pounder.id,
    cardId: bossId,
    slot: content.faces[0].skill.slot,
  } as const;
}

/** W4：本体刚被击败时，其余 Brigands 走已有移出与姿态补位流程。 */
export function clearPounderIBrigands(result: ApplyResult, ids: readonly string[]) {
  const b = result.state.battle;
  const d = result.state.dungeon;
  const context = readPounderRuntimeContext(result.state);
  if (
    !b ||
    !d?.pounderDungeonThreats ||
    !d.pounderHamletThreats ||
    d.roomCards?.active?.tileId !== content.tile.id ||
    !context ||
    !b.entities.some(
      (e) =>
        e.side === "monster" &&
        e.monsterCardId === context.pounderCardId &&
        e.dead &&
        ids.includes(e.id),
    )
  )
    return { result, ids };
  const actualBrigands =
    context.level === 1
      ? brigands
      : new Set<string>([context.matchmanCardId, ...CORE_BRIGAND_ALL_CARD_IDS]);
  const removed = b.entities.filter(
    (e) => e.side === "monster" && !e.dead && actualBrigands.has(e.monsterCardId!),
  );
  return {
    ids: [...ids, ...removed.map((e) => e.id)],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...b,
          entities: b.entities.map((e) => (removed.includes(e) ? { ...e, dead: true } : e)),
        },
      },
    },
  };
}

/** 沿用核心召唤实体模型，读取真实核心卡，不抽取或改写任务探索牌堆。 */
function summonEntity(
  state: GameState,
  cardId: string,
  id: string,
  stance: (typeof stances)[number],
): BattleEntity {
  const context = readPounderRuntimeContext(state)!;
  const fusilier = context.companion;
  if (cardId === context.matchmanCardId) {
    const face = context.faces[1];
    return {
      ...createPounderIEntity("matchman", id, stance),
      monsterCardId: face.rawId,
      life: face.life,
      dodge: face.dodge,
    };
  }
  if (cardId !== context.companionCardId) throw new Error("Pounder 未核准的增援卡");
  const dodge =
    fusilier.dodge ??
    fusilier.header_unlabeled_numbers?.find(
      (n) => n.anchor.type === "beside_icon" && n.anchor.inside_icon?.key === "dodge",
    )?.numeric;
  if (fusilier.verification.unverified || !Number.isSafeInteger(dodge) || dodge! < 0)
    throw new Error("Pounder I 增援缺少核准 Fusilier Dodge");
  return {
    id,
    side: "monster",
    hero: null,
    monsterCardId: cardId,
    life: fusilier.life,
    dodge: dodge!,
    wounds: 0,
    areaId: "",
    stance,
    stanceSlots: context.companionSize as 1 | 2,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    statusStacks: [],
    shuffleResist: monsterShuffleResist(fusilier),
  };
}

function continueReinforcements(
  state: GameState,
  actorId: string,
  remaining: readonly string[],
  optionId?: string,
): ApplyResult {
  const original = state;
  let next = state;
  for (let index = 0; index < remaining.length; index++) {
    const battle = next.battle!;
    const context = readPounderRuntimeContext(next);
    if (!context) return rejectBattleCommand(original, "Pounder 增援上下文或等级不符");
    const cardId = remaining[index]!;
    const size = cardId === context.companionCardId ? context.companionSize : 1;
    const occupied = new Set<number>();
    for (const entity of battle.entities.filter((e) => e.side === "monster" && !e.dead)) {
      const start = stances.indexOf(entity.stance!);
      if (start < 0 || !entity.stanceSlots || start + entity.stanceSlots > 4)
        return rejectBattleCommand(original, "Pounder 增援需要核准怪物姿态占位");
      for (let i = start; i < start + entity.stanceSlots; i++) {
        if (occupied.has(i)) return rejectBattleCommand(original, "Pounder 增援拒绝重叠姿态占位");
        occupied.add(i);
      }
    }
    const stance = stances.find(
      (_, i) =>
        i + size <= 4 &&
        Array.from({ length: size }, (_, n) => i + n).every((slot) => !occupied.has(slot)),
    );
    if (!stance) break; // 满轨召唤无效，不耗洗入先攻的 RNG。
    const areaId = battle.monsterStanceAreas?.[stance];
    if (!areaId) return rejectBattleCommand(original, "Pounder 增援缺少姿态对应区域");
    const area = battle.areas.find((a) => a.id === areaId);
    const occupants = battle.entities.filter((e) => !e.dead && e.areaId === areaId);
    const width = (e: BattleEntity) => (e.side === "hero" ? 1 : (e.stanceSlots ?? 1));
    const used = occupants.reduce((sum, e) => sum + width(e), 0);
    if (
      !next.chainCrowding &&
      size === 2 &&
      area?.capacity !== undefined &&
      used + size > area.capacity &&
      !occupants.some((e) => used - width(e) + size <= area.capacity!)
    )
      return rejectBattleCommand(
        original,
        "单次挤占后仍无空间的后续规则未定义；技术停点，不判定召唤失败",
      );
    const placement = resolveWealdSummonAreaPlacement(
      next,
      areaId,
      size,
      index === 0 ? optionId : undefined,
    );
    if ("status" in placement) {
      if (placement.status === "invalid") continue;
      if (placement.status === "refused") return rejectBattleCommand(original, placement.message);
      const choice = {
        id: `pounder-reinforcements:${battle.choiceCursor}`,
        prompt: "增援区域已满：选择角色与最近可用区域",
        options: placement.options,
      };
      return {
        state: {
          ...next,
          battle: {
            ...battle,
            choiceCursor: battle.choiceCursor + 1,
            pending: {
              type: "pounderReinforcements",
              actorId,
              remaining: remaining.slice(index),
              choice,
            },
          },
        },
        events: [],
        pendingChoice: choice,
      };
    }
    if (
      area?.capacity !== undefined &&
      placement.battle.entities
        .filter((e) => !e.dead && e.areaId === areaId)
        .reduce((sum, e) => sum + width(e), 0) +
        size >
        area.capacity
    )
      return rejectBattleCommand(
        original,
        "单次挤占后仍无空间的后续规则未定义；技术停点，不判定召唤失败",
      );
    const entity = summonEntity(
      next,
      cardId,
      `pounder-summon:${cardId}:${battle.choiceCursor}`,
      stance,
    );
    if (battle.entities.some((e) => e.id === entity.id))
      return rejectBattleCommand(original, "Pounder 增援实体 ID 冲突");
    const cards = [...context.catalog, context.companion];
    next = insertMonsterInitiative({
      ...next,
      battle: {
        ...placement.battle,
        pending: null,
        choiceCursor: battle.choiceCursor + 1,
        entities: [...placement.battle.entities, { ...entity, areaId }],
        monsters: [
          ...(battle.monsters ?? []),
          ...cards.filter((c) => !battle.monsters?.some((old) => old.id === c.id)),
        ],
      },
    });
  }
  return finishTurn({ ...next, battle: { ...next.battle!, pending: null } }, actorId, [
    {
      type: "dungeonUpdated",
      message: "Pounder I 增援完成；成功召唤逐只洗入先攻",
    },
  ]);
}

export function applyPounderIReinforcements(state: GameState, actorId: string): ApplyResult {
  const b = state.battle;
  const context = readPounderRuntimeContext(state);
  if (
    !b?.encounter ||
    b.pending ||
    b.monsterAction ||
    b.shuffleIntents.length ||
    b.encounter.turn.type !== "monster" ||
    b.encounter.turn.actorId !== actorId ||
    !context ||
    !state.dungeon?.pounderHamletThreats
  )
    return rejectBattleCommand(state, "Pounder I 增援需要显式新版本、I级 Boss 战及当前本体回合");
  const plan = planPounderIReinforcements(b.entities, context);
  if (plan.kind !== "reinforcements" || plan.sourceId !== actorId)
    return rejectBattleCommand(state, "只有活体 Pounder 且 Matchman 缺席时才能增援");
  return continueReinforcements(
    state,
    actorId,
    plan.additions.flatMap((a) => Array<string>(a.count).fill(a.cardId)),
  );
}

export function choosePounderIReinforcements(state: GameState, optionId: string): ApplyResult {
  const pending = state.battle?.pending;
  if (
    pending?.type !== "pounderReinforcements" ||
    !pending.choice.options.some((o) => o.id === optionId)
  )
    return rejectBattleCommand(state, "没有对应的 Pounder 增援挤占选项");
  return continueReinforcements(state, pending.actorId, pending.remaining, optionId);
}

/** 战斗结束时不遗留已消费的触发上下文；生命／压力待选期间继续保留。 */
export function settlePounderIFireContext(result: ApplyResult): ApplyResult {
  const b = result.state.battle;
  if (!b?.pounderFire || !b.encounter || !["finished", "halted"].includes(b.encounter.turn.type))
    return result;
  const { pounderFire: _fire, ...battle } = b;
  void _fire;
  return { ...result, state: { ...result.state, battle } };
}

/** Matchman 不掷命中骰；Pounder 炮击走既有多目标、生命和压力续接。 */
export function applyPounderIFireInTheHole(
  fire: (state: GameState, command: PlayMonsterSkillCommand) => ApplyResult,
  state: GameState,
  actorId: string,
  damageStoneWindow?: true,
): ApplyResult {
  const b = state.battle;
  const d = state.dungeon;
  const context = readPounderRuntimeContext(state);
  if (
    !b?.encounter ||
    b.pending ||
    b.monsterAction ||
    b.pounderFire ||
    b.shuffleIntents.length ||
    b.encounter.turn.type !== "monster" ||
    b.encounter.turn.actorId !== actorId ||
    d?.phase !== "inBattle" ||
    !d.pounderDungeonThreats ||
    !d.pounderHamletThreats ||
    !isCampaignExpeditionMode(d.mode) ||
    !context
  )
    return rejectBattleCommand(
      state,
      "Fire in the Hole! 需要新版本 I 级 Boss 战及当前 Matchman 回合",
    );
  let plan: ReturnType<typeof planPounderIFireInTheHole>;
  try {
    plan = planPounderIFireInTheHole(b.entities, actorId, context);
  } catch {
    return rejectBattleCommand(state, "触发炮击需要核准活体 Matchman 与 Pounder");
  }
  if (plan.kind !== "triggerSkill")
    return rejectBattleCommand(state, "Matchman 必须与活体 Pounder 同区才能触发炮击");
  const pounder = b.entities.find((e) => e.id === plan.actorId)!;
  const approvedCatalog = context.catalog;
  const approved = approvedCatalog.find((c) => c.id === plan.cardId)!;
  const matchman = b.entities.find((e) => e.id === actorId)!;
  const approvedMatchman = approvedCatalog.find((c) => c.id === matchman.monsterCardId);
  const matchmanCard = b.monsters?.find((c) => c.id === matchman.monsterCardId);
  if (
    !approvedMatchman ||
    matchman.life !== approvedMatchman.life ||
    !sameJsonValue(matchmanCard, approvedMatchman)
  )
    return rejectBattleCommand(state, "触发者需要核准 Matchman I 运行卡面");
  const card = b.monsters?.find((c) => c.id === plan.cardId);
  if (!card || !sameJsonValue(card, approved) || pounder.life !== approved.life)
    return rejectBattleCommand(state, "炮击需要核准 Pounder I 运行卡面");
  const target = selectMonsterTarget(
    { verification: card.verification, skills: [{ slot: plan.slot, target: "Crowded" }] },
    plan.slot,
    b.entities
      .filter((e) => e.side === "hero")
      .map((e) => ({
        id: e.id,
        areaId: e.areaId,
        stance: e.stance!,
        areaDistance: distance(b.areas, pounder.areaId, e.areaId),
        wounds: e.wounds,
        stress: e.stress!,
        markStacks: e.markStacks ?? 0,
        guard: e.guard,
        dead: e.dead,
      })),
  );
  if (target.status !== "selected")
    return rejectBattleCommand(
      state,
      target.status === "refused" ? target.reason : "炮击无可用英雄目标",
    );
  return fire(
    { ...state, battle: { ...b, pounderFire: { matchmanId: actorId, pounderId: pounder.id } } },
    {
      type: "playMonsterSkill",
      actorId: pounder.id,
      targetId: target.targetId,
      skillSlot: plan.slot,
      ...(damageStoneWindow ? { damageStoneWindow } : {}),
    },
  );
}

function active(state: GameState): boolean {
  return (
    !!state.dungeon?.pounderBossBattles &&
    !!state.dungeon.pounderDungeonThreats &&
    !!state.dungeon.pounderHamletThreats &&
    readPounderRuntimeContext(state) !== null
  );
}

/** 仅实际 Matchman 固定技能可对活体 Pounder 定位，不改变普通目标规则。 */
export function isPounderMatchmanAction(state: GameState, actorId: string): boolean {
  if (!active(state)) return false;
  const [pounder, matchman] = readPounderRuntimeContext(state)!.catalog;
  const b = state.battle;
  const action = b?.monsterAction;
  return (
    active(state) &&
    action?.actorId === actorId &&
    action.skillSlot === 1 &&
    b!.entities.some(
      (e) =>
        e.id === actorId && e.side === "monster" && !e.dead && e.monsterCardId === matchman!.id,
    ) &&
    b!.entities.some(
      (e) =>
        e.id === action.targetId &&
        e.side === "monster" &&
        !e.dead &&
        e.monsterCardId === pounder!.id,
    )
  );
}

/** W4：两个专属角色均不掷选招骰。 */
export function preparePounderITurn(state: GameState, actorId: string): ApplyResult | null {
  if (!active(state)) return null;
  const [pounder, matchman] = readPounderRuntimeContext(state)!.catalog;
  const b = state.battle;
  const actor = b?.entities.find((e) => e.id === actorId);
  if (!active(state) || !b || !actor || ![pounder!.id, matchman!.id].includes(actor.monsterCardId!))
    return null;
  const approved = actor.monsterCardId === pounder!.id ? pounder! : matchman!;
  const card = b.monsters?.find((c) => c.id === actor.monsterCardId);
  if (actor.life !== approved.life || !sameJsonValue(card, approved))
    return rejectBattleCommand(state, "怪物回合需要核准 Pounder／Matchman I 卡面");
  if (actor.monsterCardId === pounder!.id) {
    if (
      !b.entities.some((e) => e.side === "monster" && !e.dead && e.monsterCardId === matchman!.id)
    )
      return applyPounderIReinforcements(state, actorId);
    return finishTurn(state, actorId, [
      {
        type: "dungeonUpdated",
        message: "Matchman 已在场，Pounder 不增援也不自行炮击；行动结束",
      },
    ]);
  }
  const target = b.entities.find(
    (e) => e.side === "monster" && !e.dead && e.monsterCardId === pounder!.id,
  );
  if (!target) return rejectBattleCommand(state, "Matchman 缺少活体 Pounder 目标");
  const action = { actorId, targetId: target.id, skillSlot: 1, selectionRoll: null } as const;
  return {
    state: { ...state, battle: { ...b, monsterAction: action } },
    events: [
      {
        ...action,
        type: "monsterActionPrepared",
        skillId: `${matchman!.id}:skill1`,
        targetPriority: "Pounder",
        message: "Fire in the Hole!：固定目标 Pounder，按 Speed 移动至同区后触发炮击",
      },
    ],
  };
}
