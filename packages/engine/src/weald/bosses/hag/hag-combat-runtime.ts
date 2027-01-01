import { sameJsonValue } from "../../../shared/core/stable-json";
import { readHagRuntimeContext } from "./hag-shared";
import { stygianBossCritApplies } from "../../../core/bosses/stygian-boss-crit";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import {
  rejectBattleCommand,
  skillTargetView,
  writeResolution,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { applySkillHealth } from "../../../shared/battle/battle-health";
import { resolveMonsterSkillEffects } from "../../../shared/core/monster-skill";
import { resolveBattlePressure } from "../../../shared/core/pressure";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import { recordMonsterSkill } from "../../../shared/dungeon/encounter-skills";
import type {
  ApplyResult,
  GameState,
  MonsterSkillResolvedEvent,
} from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import type { SkillTargetSide } from "../../../core/heroes/hero-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import {
  HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID,
  HAG_I_CAULDRON_FULL_MONSTER_CARD_ID,
  HAG_I_COMBAT_MONSTER_CARD_ID,
  HAG_I_INTO_THE_POT_SKILL_SLOT,
  HAG_I_SCRIPT_ID,
  hagICauldronBattleStartStance,
} from "./hag-i";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;

/** W4：Hag 被击败时移出空锅 满锅释放的自动续接另行接线。 */
export function clearHagIEmptyCauldron(result: ApplyResult, ids: readonly string[]) {
  const battle = result.state.battle;
  const context = readHagRuntimeContext(result.state);
  if (
    !battle ||
    !context ||
    !battle.entities.some(
      (e) =>
        e.side === "monster" && e.monsterCardId === context.hagId && e.dead && ids.includes(e.id),
    )
  )
    return { result, ids };
  const empty = emptyCauldronEntity(battle, context.emptyId);
  if (!empty) return { result, ids };
  return {
    ids: [...ids, empty.id],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...battle,
          entities: battle.entities.map((e) => (e.id === empty.id ? { ...e, dead: true } : e)),
        },
      },
      events: [
        ...result.events,
        { type: "dungeonUpdated" as const, message: "Weald W4：Hag 被击败，移出空锅；不追加伤口" },
      ],
    },
  };
}

/** W4：Hag 两张，锅一张；已有两个实体各贡献一张，仅补 Hag 的第二张。 */
export function expandHagIInitiativeDeckSides(
  deck: readonly SkillTargetSide[],
  battle: BattleState,
  state: GameState,
): SkillTargetSide[] {
  const context = readHagRuntimeContext(state);
  if (!context || !hagEntity(battle, context.hagId)) return [...deck];
  return [...deck, "monster"];
}

/** finishTurn 先累加行动数，第二次结束才从本轮候选中移除 Hag。 */
export function hagShouldEnterActedIdsAfterTurn(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  const context = readHagRuntimeContext(state);
  if (!battle || !context) return true;
  if (hagEntity(battle, context.hagId)?.id !== actorId) return true;
  return (battle.hagActionsThisRound ?? 0) >= 2;
}

/** W4：空锅仍有先攻与回合，但在回合开始触发／状态结算后不执行动作。 */
export function hagIEmptyCauldronSkipsAction(state: GameState, actorId: string): boolean {
  const context = readHagRuntimeContext(state);
  return (
    !!state.battle &&
    !!context &&
    emptyCauldronEntity(state.battle, context.emptyId)?.id === actorId
  );
}

export function readHagICauldronBattleStartPlan(
  script: BossScriptDefinition,
): BossSummonOk["value"] | null {
  if (script.id !== HAG_I_SCRIPT_ID) return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "battleStartCauldron",
  });
  if (result.status !== "ok") return null;
  return result.value;
}

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function hagEntity(
  battle: BattleState,
  cardId: string = HAG_I_COMBAT_MONSTER_CARD_ID,
): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) => entity.monsterCardId === cardId);
}

function cauldronEntity(battle: BattleState): BattleEntity | undefined {
  return livingMonsters(battle).find(
    (entity) =>
      entity.monsterCardId === HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID ||
      entity.monsterCardId === HAG_I_CAULDRON_FULL_MONSTER_CARD_ID,
  );
}

function emptyCauldronEntity(
  battle: BattleState,
  cardId: string = HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID,
): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) => entity.monsterCardId === cardId);
}

export function readHagICauldronFullMorphPlan(
  script: BossScriptDefinition,
): BossSummonOk["value"] | null {
  if (script.id !== HAG_I_SCRIPT_ID) return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "cauldronFullMorph",
  });
  if (result.status !== "ok") return null;
  return result.value;
}

export function readHagIIntoThePotEnabled(script: BossScriptDefinition): boolean {
  if (!/^boss:weald:hag:[123]$/.test(script.id)) return false;
  const result = runBossHook(script, "intoThePot", { scriptId: script.id });
  return (
    result.status === "ok" &&
    result.effect === "forceIntoThePotWhileCauldronEmptyEachTurn" &&
    result.skillSlot === HAG_I_INTO_THE_POT_SKILL_SLOT
  );
}

export function readHagIIntoThePotSkillSlot(script: BossScriptDefinition): number | null {
  if (!readHagIIntoThePotEnabled(script)) return null;
  const result = runBossHook(script, "intoThePot", { scriptId: script.id });
  if (result.status !== "ok") return null;
  return result.skillSlot;
}

export function hagActionIndexBeforeTurn(battle: BattleState): number {
  return battle.hagActionsThisRound ?? 0;
}

export function bumpHagIActionRoundCount(state: GameState, actorId: string): GameState {
  const battle = state.battle;
  const context = readHagRuntimeContext(state);
  if (!battle?.encounter || !context) return state;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.side !== "monster" || actor.dead || actor.monsterCardId !== context.hagId) {
    return state;
  }
  const count = battle.hagActionsThisRound ?? 0;
  return { ...state, battle: { ...battle, hagActionsThisRound: count + 1 } };
}

/** 每次 Hag 回合且空锅在场，均先用 Into the Pot；不是每轮仅首次。 */
export function hagIntoThePotShouldForceSkill(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  const context = readHagRuntimeContext(state);
  if (!context || !battle?.encounter || battle.monsterAction || battle.hagSecondSkillPending)
    return false;
  const turn = battle.encounter.turn;
  if (turn.type !== "monster" || turn.actorId !== actorId) return false;
  if (!emptyCauldronEntity(battle, context.emptyId)) return false;

  const scriptId = context.scriptId as `boss:${string}`;
  const script = scriptId ? getBossScript(scriptId) : undefined;
  if (!script || !readHagIIntoThePotEnabled(script)) return false;

  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.monsterCardId !== context.hagId || actor.dead) {
    return false;
  }
  return true;
}

function readMonsterCard(battle: BattleState, cardId: string): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === cardId);
  if (!card || card.verification.unverified) return null;
  if (!Number.isInteger(card.life) || card.life < 1) return null;
  return card;
}

/** Into the Pot! 结算后：Empty Cauldron 实体 morph 为 Full（同格、同 area；英雄入锅语义 hold）。 */
export function applyHagICauldronEmptyToFullMorph(
  state: GameState,
  hagActorId: string,
  skillSlot: number,
): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (scriptId !== HAG_I_SCRIPT_ID) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script || !readHagIIntoThePotEnabled(script)) return { state, events: [] };
  if (skillSlot !== HAG_I_INTO_THE_POT_SKILL_SLOT) return { state, events: [] };

  const hag = battle.entities.find((entity) => entity.id === hagActorId);
  if (!hag || hag.monsterCardId !== HAG_I_COMBAT_MONSTER_CARD_ID || hag.dead) {
    return { state, events: [] };
  }

  const empty = emptyCauldronEntity(battle);
  if (!empty) return { state, events: [] };

  const plan = readHagICauldronFullMorphPlan(script);
  if (!plan || plan.summonMonsterCardId !== HAG_I_CAULDRON_FULL_MONSTER_CARD_ID) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "Hag Cauldron Full morph 计划未核实",
        },
      ],
    };
  }

  const fullCard = readMonsterCard(battle, HAG_I_CAULDRON_FULL_MONSTER_CARD_ID);
  if (!fullCard) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Hag Cauldron Full 缺少已核实 ${HAG_I_CAULDRON_FULL_MONSTER_CARD_ID}`,
        },
      ],
    };
  }

  const entities = battle.entities.map((entity) => {
    if (entity.id !== empty.id) return entity;
    return {
      ...entity,
      monsterCardId: fullCard.id,
      life: fullCard.life,
      wounds: 0,
      ...(fullCard.innateProtection === undefined
        ? {}
        : { innateProtection: fullCard.innateProtection, protection: fullCard.innateProtection }),
    };
  });

  return {
    state: {
      ...state,
      battle: {
        ...battle,
        entities,
        monsters: battle.monsters?.some((entry) => entry.id === fullCard.id)
          ? battle.monsters
          : [...(battle.monsters ?? []), fullCard],
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Hag I · Cauldron Empty→Full：${empty.id} → ${fullCard.id}（Into the Pot! slot ${skillSlot}；英雄入锅 / 42418 hold）`,
      },
    ],
  };
}

/** Hag Into the Pot! 怪物技能结算后链接 Empty→Full morph。 */
export function chainHagICauldronFullAfterIntoThePot(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  const morphed = applyHagICauldronEmptyToFullMorph(
    result.state,
    resolved.actorId,
    resolved.skillSlot,
  );
  if (morphed.events.some((event) => event.type === "commandRefused")) return morphed;
  if (morphed.events.length === 0) return result;
  return {
    state: morphed.state,
    events: [...result.events, ...morphed.events],
  };
}

function readCauldronCard(battle: BattleState): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID);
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
  // W4：使用已核实的怪物部署标记，英雄当前位置不能充当部署区域。
  return battle.monsterStanceAreas?.[stance] ?? null;
}

/** Hag I · Empty Cauldron：Boss 战 `startBattle` 前写入 Cauldron 实体（姿态轨 + 对应区域）。 */
export function applyHagICauldronBattleStart(state: GameState): ApplyResult {
  const battle = state.battle;
  const d = state.dungeon;
  if (!battle || !d) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (scriptId !== HAG_I_SCRIPT_ID) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  if (!hagEntity(battle)) return { state, events: [] };
  if (cauldronEntity(battle)) return { state, events: [] };

  const plan = readHagICauldronBattleStartPlan(script);
  if (!plan || plan.summonMonsterCardId !== HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID) {
    return { state, events: [] };
  }
  const fixedStance = plan.fixedStance ?? hagICauldronBattleStartStance();
  if (fixedStance !== hagICauldronBattleStartStance()) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "Hag Cauldron 开战姿态未核实",
        },
      ],
    };
  }

  const card = readCauldronCard(battle);
  if (!card) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Hag Cauldron 缺少已核实 ${HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID}，不能猜开战布置`,
        },
      ],
    };
  }

  const width = 2 as const;
  const position = STANCES.indexOf(fixedStance);
  if (!stanceTrackFree(battle, position, width)) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "Hag Cauldron 姿态轨无空间，不能猜开战布置",
        },
      ],
    };
  }

  const areaId = stanceAreaId(battle, fixedStance);
  if (!areaId || !battle.areas.some((area) => area.id === areaId)) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: "Hag Cauldron 缺对应姿态区域，不能猜落点",
        },
      ],
    };
  }

  const cauldronId = "boss:hag:cauldron-empty";
  const dodge =
    (card as MonsterCardView & { readonly dodge?: number }).dodge ??
    (card as { readonly dodge?: number }).dodge ??
    0;
  const entity: BattleEntity = {
    id: cauldronId,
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
        message: `Hag I · Cauldron Empty：开局写入 ${cauldronId}（${areaId}；${script.displayName}）`,
      },
    ],
  };
}

/** –：锅内英雄只在内部生命／压力结算视图中出现，不参与板块选区。 */
export function applyHagIBoil(state: GameState, actorId: string): ApplyResult {
  const b = state.battle;
  const captive = b?.hagCauldron;
  const actor = b?.entities.find((e) => e.id === actorId);
  const context = readHagRuntimeContext(state);
  const full = context?.catalog.find((c) => c.id === context.fullId);
  const card = b?.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (
    !b ||
    !context ||
    !full ||
    !captive ||
    !actor ||
    actor.dead ||
    captive.hero.dead ||
    b.pending ||
    b.monsterAction ||
    captive.cauldronId !== actorId ||
    b.encounter?.turn.type !== "monster" ||
    b.encounter.turn.actorId !== actorId ||
    card?.id !== full.id ||
    actor.life !== full.life ||
    card.verification.unverified ||
    !sameJsonValue(card.skills, full.skills)
  )
    return rejectBattleCommand(state, "Boil 需要核准 Full 卡面、当前锅回合和锅内英雄");
  const captiveView = { ...captive.hero, areaId: actor.areaId };
  const roll = nextBattleRoll(state.seed, b.rngCursor);
  const effects = resolveMonsterSkillEffects(
    card,
    1,
    {
      actor: { id: actor.id, wounds: actor.wounds },
      target: skillTargetView(captiveView, b),
      areaDistance: 0,
      light: b.light,
      stygianBossCrit: stygianBossCritApplies(state.dungeon?.mode, card.id),
    },
    roll,
  );
  if (effects.status === "refused") return rejectBattleCommand(state, effects.reason);
  const view = { ...b, entities: [...b.entities, captiveView] };
  const entities = view.entities.map((e) =>
    writeResolution(e, actorId, captive.hero.id, effects.resolution, false),
  );
  const health = applySkillHealth(view, entities, effects, state.seed, b.rngCursor + 1, actorId);
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  const pressure = resolveBattlePressure({
    state: {
      ...state,
      battle: { ...view, entities: health.entities, rngCursor: health.rngCursor },
    },
    events: health.events,
  });
  if (pressure.events.some((e) => e.type === "commandRefused"))
    return rejectBattleCommand(state, "Boil 锅内生命／压力结算缺少核准数据");
  const next = pressure.state.battle!;
  const { areaId: _area, ...hero } = next.entities.find((e) => e.id === captive.hero.id)!;
  void _area;
  const event: MonsterSkillResolvedEvent = {
    type: "monsterSkillResolved",
    actorId,
    skillSlot: 1,
    roll,
    actorDead: false,
    resolution: effects.resolution,
    message: "Boil：结算锅内英雄",
  };
  const { hagCauldron: _old, ...rest } = next;
  void _old;
  const empty = context.catalog.find((c) => c.id === context.emptyId)!;
  const result: ApplyResult = {
    state: {
      ...pressure.state,
      battle: {
        ...rest,
        ...(hero.dead ? {} : { hagCauldron: { ...captive, hero } }),
        entities: next.entities
          .filter((e) => hero.dead || e.id !== hero.id)
          .map((e) =>
            hero.dead && e.id === actorId
              ? {
                  ...e,
                  monsterCardId: empty.id,
                  life: empty.life,
                  wounds: 0,
                  dodge: empty.dodge!,
                  innateProtection: empty.innateProtection!,
                  protection: empty.innateProtection!,
                }
              : e,
          ),
      },
    },
    events: [event, ...pressure.events],
  };
  return recordMonsterSkill(result, event, hero.dead ? [hero.id] : []);
}
