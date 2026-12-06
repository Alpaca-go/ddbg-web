import { rejectBattleCommand } from "../../../shared/battle/battle";
import type {
  ApplyResult,
  GameState,
  HeroSkillEmptyAreaResolvedEvent,
  HeroSkillResolvedEvent,
  MonsterSkillResolvedEvent,
  PendingChoice,
} from "../../../shared/core/command";
import { compileMonsterEffectPlan } from "../../../shared/core/monster-effect-plan";
import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import {
  finishTurnStartAfterStatus,
  recordEncounterSkill,
  recordMonsterSkill,
} from "../../../shared/dungeon/encounter";
import { wealdMonsterEffectLine } from "../../../../../data/src/weald/monsters/monster-effect-line";
import type { MonsterEffectPlan } from "../../../../../data/src/shared/monsters/monster-effects";
import { hagHigherPrintedFaceForRuntimeId } from "./hag-higher";
import { hagIPrintedFaceForRuntimeId } from "./hag-i-content";
import { projectHagCombatFaces } from "./hag-i-projection";
import { hagIContext, readHagRuntimeContext, type HagCaptiveContext } from "./hag-shared";

export type { HagCaptiveContext } from "./hag-shared";

const stances = ["aggressive", "defensive", "ranged", "support"] as const;

/** R-255 入锅命中效果的状态原语；选招、命中与 Self Pull 由技能入口先行完成。 */
export function captureHagIHero(state: GameState, heroId: string): ApplyResult {
  return captureHagHero(state, heroId, hagIContext());
}

export function captureHagHero(
  state: GameState,
  heroId: string,
  context: HagCaptiveContext,
): ApplyResult {
  const b = state.battle;
  const hero = b?.entities.find((e) => e.id === heroId && e.side === "hero" && !e.dead);
  const pot = b?.entities.find((e) => e.monsterCardId === context.emptyId && !e.dead);
  const turn = b?.encounter?.turn;
  if (
    !b ||
    !hero ||
    !pot ||
    b.hagCauldron ||
    b.pending ||
    !context.matchesEncounter(state) ||
    turn?.type !== "monster" ||
    !b.entities.some(
      (e) => e.id === turn.actorId && !e.dead && e.monsterCardId === context.hagId,
    ) ||
    !Number.isSafeInteger(hero.life) ||
    hero.life! <= 0 ||
    hero.wounds > hero.life! ||
    !hero.stance ||
    stances.indexOf(hero.stance) < 0
  )
    return rejectBattleCommand(state, "入锅需要 Hag 回合、空锅与存活英雄，且无其它待选");
  const full = context.catalog.find((c) => c.id === context.fullId)!;
  const { areaId: _area, stance: _stance, ...captive } = hero;
  void _area;
  void _stance;
  const position = stances.indexOf(hero.stance);
  const deck = [...b.encounter!.deck];
  if (!b.encounter!.actedIds.includes(hero.id)) {
    const index = deck.indexOf("hero");
    if (index >= 0) deck.splice(index, 1);
  }
  return {
    state: {
      ...state,
      battle: {
        ...b,
        hagCauldron: { cauldronId: pot.id, hero: captive },
        entities: b.entities
          .filter((e) => e.id !== hero.id)
          .map((e) => {
            if (e.id === pot.id)
              return {
                ...e,
                monsterCardId: full.id,
                life: full.life,
                wounds: 0,
                dodge: full.dodge!,
                innateProtection: full.innateProtection!,
                protection: full.innateProtection!,
              };
            const at = e.stance ? stances.indexOf(e.stance) : -1;
            return e.side === "hero" && !e.dead && at > position
              ? { ...e, stance: stances[at - 1]! }
              : e;
          }),
        encounter: { ...b.encounter!, deck },
      },
    },
    events: [{ type: "dungeonUpdated", message: `${hero.id} 离开板块入锅，后方英雄姿态前移` }],
  };
}

/** 只列出已核实且有剩余容量的邻接区域；无合法区时拒绝，尚不开放正式入口。 */
export function hagIReleaseAreas(state: GameState): string[] {
  const b = state.battle;
  const pot = b?.entities.find((e) => e.id === b.hagCauldron?.cauldronId);
  if (!b || !pot) return [];
  const adjacent = b.areas.find((a) => a.id === pot.areaId)?.adjacent ?? [];
  return adjacent.filter((id) => {
    const area = b.areas.find((a) => a.id === id);
    if (!area || !Number.isSafeInteger(area.capacity) || area.capacity! <= 0) return false;
    const occupants = b.entities.filter((e) => !e.dead && e.areaId === id);
    if (occupants.some((e) => e.side === "monster" && !e.stanceSlots)) return false;
    return (
      occupants.reduce((n, e) => n + (e.side === "hero" ? 1 : e.stanceSlots!), 0) < area.capacity!
    );
  });
}

/** R-255 释放状态原语；多个合法邻区始终交给玩家，不消耗 RNG。 */
export function releaseHagIHero(state: GameState, areaId?: string): ApplyResult {
  return releaseHagHero(state, hagIContext(), areaId);
}

export function releaseHagHero(
  state: GameState,
  context: HagCaptiveContext,
  areaId?: string,
): ApplyResult {
  const b = state.battle;
  const captive = b?.hagCauldron;
  const pot = b?.entities.find(
    (e) => e.id === captive?.cauldronId && e.monsterCardId === context.fullId,
  );
  if (
    !b ||
    !captive ||
    !pot ||
    !b.encounter ||
    !context.matchesEncounter(state) ||
    (b.pending && b.pending.type !== "hagRelease") ||
    b.entities.some((e) => e.id === captive.hero.id) ||
    captive.hero.dead
  )
    return rejectBattleCommand(state, "没有可释放的锅内英雄或释放上下文无效");
  const heroes = b.entities.filter((e) => e.side === "hero" && !e.dead);
  if (heroes.some((e) => !e.stance || stances.indexOf(e.stance) < 0 || e.stance === "support"))
    return rejectBattleCommand(state, "释放需要已核实且有后移空间的英雄姿态");
  const areas = hagIReleaseAreas(state);
  if (!areas.length)
    return rejectBattleCommand(state, "无已核实且有容量的邻接区域，释放尚不可交接");
  if (areaId === undefined) {
    if (b.pending?.type === "hagRelease")
      return { state, events: [], pendingChoice: b.pending.choice };
    const choice: PendingChoice = {
      id: `hag-release:${b.choiceCursor}`,
      prompt: "选择锅内英雄释放到的邻接区域",
      actorId: captive.hero.id,
      options: areas.map((id) => ({ id, label: `区域 ${id}` })),
    };
    return {
      state: {
        ...state,
        battle: { ...b, pending: { type: "hagRelease", choice }, choiceCursor: b.choiceCursor + 1 },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  if (!areas.includes(areaId)) return rejectBattleCommand(state, "释放区域非合法邻接区域");
  const empty = context.catalog.find((c) => c.id === context.emptyId)!;
  const { hagCauldron: _captive, ...rest } = b;
  void _captive;
  return {
    state: {
      ...state,
      battle: {
        ...rest,
        pending: null,
        entities: [
          ...b.entities.map((e) => {
            if (e.id === pot.id)
              return {
                ...e,
                monsterCardId: empty.id,
                life: empty.life,
                wounds: 0,
                dead: false,
                dodge: empty.dodge!,
                innateProtection: empty.innateProtection!,
                protection: empty.innateProtection!,
              };
            return e.side === "hero" && !e.dead
              ? { ...e, stance: stances[stances.indexOf(e.stance!) + 1]! }
              : e;
          }),
          { ...captive.hero, areaId, stance: "aggressive" },
        ],
        // 入锅时失去先攻；释放不凭空补牌，也不抢用其他英雄的剩余先攻。
        encounter: {
          ...b.encounter,
          actedIds: [...new Set([...b.encounter.actedIds, captive.hero.id])],
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `${captive.hero.id} 释放到 ${areaId} 并进入 Aggressive，其余英雄姿态后移`,
      },
    ],
  };
}

/** 只保存尚未完成的收尾，不保存或重放攻击、回合开始状态及其 RNG。 */
export type HagReleaseResume =
  | {
      readonly type: "heroSkill";
      readonly resolved: HeroSkillResolvedEvent | HeroSkillEmptyAreaResolvedEvent;
      readonly casualtyIds: readonly string[];
    }
  | {
      readonly type: "monsterSkill";
      readonly resolved: MonsterSkillResolvedEvent;
      readonly casualtyIds: readonly string[];
    }
  | {
      readonly type: "turnStart";
      readonly actorId: string;
      readonly dead: boolean;
      readonly stunned: boolean;
      readonly casualtyIds: readonly string[];
    }
  | { readonly type: "hagSecond" };

/** R-254／R-255／W4：先释放，再处理锅翻面、Hag 清场及原技能／回合收尾。 */
export function beginHagIRelease(
  result: ApplyResult,
  resume: HagReleaseResume,
): ApplyResult | null {
  const b = result.state.battle;
  const captive = b?.hagCauldron;
  const context = readHagRuntimeContext(result.state);
  if (!b || !captive || !context) return null;
  const pot = b.entities.find((e) => e.id === captive.cauldronId);
  if (!pot || pot.monsterCardId !== context.fullId)
    return rejectBattleCommand(result.state, "锅内英雄缺少对应 Full 实体");
  const hagDead = b.entities.some((e) => e.monsterCardId === context.hagId && e.dead);
  const atDoor = captive.hero.life !== undefined && captive.hero.wounds >= captive.hero.life;
  if (!hagDead && !pot.dead && !(pot.life !== undefined && pot.wounds >= pot.life) && !atDoor)
    return null;
  if (b.pending?.type === "hagRelease") return { ...result, pendingChoice: b.pending.choice };
  const offered = releaseHagHero(result.state, context);
  if (offered.events.some((e) => e.type === "commandRefused")) return offered;
  const pending = offered.state.battle!.pending!;
  if (pending.type !== "hagRelease") return rejectBattleCommand(result.state, "释放选择上下文缺失");
  return {
    ...offered,
    state: {
      ...offered.state,
      battle: { ...offered.state.battle!, pending: { ...pending, resume } },
    },
    events: [...result.events, ...offered.events],
  };
}

export function chooseHagIRelease(state: GameState, areaId: string): ApplyResult {
  const pending = state.battle?.pending;
  if (pending?.type !== "hagRelease") return rejectBattleCommand(state, "释放选择不存在或已过期");
  const context = readHagRuntimeContext(state);
  if (!context) return rejectBattleCommand(state, "Hag 释放上下文与核准等级不符");
  const resume = pending.resume;
  const released = releaseHagHero(state, context, areaId);
  if (!resume || released.events.some((e) => e.type === "commandRefused")) return released;
  switch (resume.type) {
    case "heroSkill":
      return recordEncounterSkill(released, resume.resolved, resume.casualtyIds);
    case "monsterSkill":
      return recordMonsterSkill(released, resume.resolved, resume.casualtyIds, true);
    case "turnStart":
      return finishTurnStartAfterStatus(
        released,
        resume.actorId,
        resume.dead,
        resume.stunned,
        resume.casualtyIds,
      );
    case "hagSecond":
      return released;
  }
}

/** R-254／R-255／R-267：核准技能提供 Self Pull 和命中，入锅由专用原语处理。 */
export function readHagIIntoPotAttack(card: MonsterCardView, skill: MonsterSkillView) {
  const face = hagIPrintedFaceForRuntimeId(card.id) ?? hagHigherPrintedFaceForRuntimeId(card.id);
  const rule = face?.skills.find((entry) => entry.slot === skill.slot);
  const pull = rule?.effects.find((effect) => effect.kind === "selfPull");
  if (
    !face ||
    face.role !== "hag" ||
    !rule ||
    !pull ||
    !rule.effects.some((effect) => effect.kind === "putInCauldron") ||
    !skill.hagIntoPot ||
    skill.name !== rule.name ||
    skill.target !== "Closest" ||
    card.life !== face.life ||
    card.verification.unverified
  )
    return { status: "refused" as const, reason: "Into the Pot 技能身份与核准记录不符" };
  const projected = projectHagCombatFaces([face], {
    hag: card.id,
    empty: "",
    full: "",
  })[0]!.skills.find((entry) => entry.slot === rule.slot)!;
  const effects: MonsterEffectPlan["effects"] = [
    { type: "shuffle", scope: "self", direction: "pull", distance: pull.distance },
  ];
  const compiled = compileMonsterEffectPlan(
    {
      id: `${card.id}:skill${rule.slot}`,
      hero: null,
      verification: card.verification,
      printed_labels: projected.printed_labels,
      unlabeled_numbers: projected.unlabeled_numbers,
      stats_line: projected.lines[0]!,
      effect_lines: [projected.effect_lines[0]!],
    },
    {
      source: "print_front",
      signatures: [wealdMonsterEffectLine({ cardId: card.id, slot: rule.slot, effects })],
      effects,
    },
  );
  return compiled.status === "refused" ? compiled : { ...compiled, hagIntoPot: true as const };
}

/** 自身位移与目标结算完成后：命中才入锅，落空仍继续同一回合第二招。 */
export function continueHagIIntoPot(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult | null {
  const b = result.state.battle;
  const context = readHagRuntimeContext(result.state);
  const actor = b?.entities.find((e) => e.id === resolved.actorId);
  const card = b?.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (
    !b ||
    !context ||
    resolved.skillSlot !== 1 ||
    actor?.dead ||
    card?.id !== context.hagId ||
    !card.skills.find((s) => s.slot === 1)?.hagIntoPot
  )
    return null;
  if (b.hagSecondSkillPending)
    return {
      state: result.state,
      events: [{ type: "commandRefused", message: "第二招不能重复 Into the Pot" }],
    };
  let next = result;
  if (resolved.resolution.outcome === "hit" || resolved.resolution.outcome === "crit") {
    const captured = captureHagHero(result.state, resolved.resolution.targetId, context);
    if (captured.events.some((e) => e.type === "commandRefused")) return captured;
    next = { ...captured, events: [...result.events, ...captured.events] };
  }
  const completed: ApplyResult = {
    ...next,
    state: {
      ...next.state,
      battle: { ...next.state.battle!, monsterAction: null, hagSecondSkillPending: true },
    },
    events: [
      ...next.events,
      { type: "dungeonUpdated", message: "Into the Pot 完成，继续本次 Hag 回合的第二招" },
    ],
  };
  return beginHagIRelease(completed, { type: "hagSecond" }) ?? completed;
}

export function finishHagISkillTurn(state: GameState, actorId: string): GameState {
  const b = state.battle;
  const context = readHagRuntimeContext(state);
  if (
    !b?.hagSecondSkillPending ||
    !context ||
    !b.entities.some((e) => e.id === actorId && e.monsterCardId === context.hagId)
  )
    return state;
  const { hagSecondSkillPending: _second, ...rest } = b;
  void _second;
  return { ...state, battle: rest };
}
