import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { BattleState } from "./battle";
import { explorationStepLog } from "../dungeon/exploration-log";
import { monsterStatusImmunities, monsterStatusResistances } from "../core/monster-defence";
import { readHeroPassiveDefence } from "./battle-skill-status";

// 仅保留动作发生时的公开信息。换房后实体编号会复用，不能再用当前战场反查旧目标。
function unit(battle: BattleState, id: string) {
  return (
    battle.entities.find((e) => e.id === id) ??
    (battle.hagCauldron?.hero.id === id ? battle.hagCauldron.hero : undefined)
  );
}

function life(battle: BattleState | undefined, id: string) {
  if (!battle) return;
  const e = unit(battle, id);
  if (!e) return;
  const pool = e.oneBodyPoolId ? battle.oneBodyPools?.[e.oneBodyPoolId] : undefined;
  const max = pool?.life ?? e.life;
  if (max !== undefined) return Math.max(0, max - (pool?.wounds ?? e.wounds));
}

function participants(event: GameEvent) {
  switch (event.type) {
    case "turnStarted":
    case "turnEnded":
    case "casualtyRemoved":
      return event.actorId ? [event.actorId] : undefined;
    case "passiveTriggered":
    case "statusTurnStarted":
      return [event.entityId];
    case "stanceChanged":
      return event.actorId
        ? [event.actorId, ...(event.stanceChange?.otherId ? [event.stanceChange.otherId] : [])]
        : undefined;
    case "heroSkillResolved":
    case "monsterSkillResolved":
      return [event.actorId, event.resolution.targetId];
    case "heroSkillTargetsResolved":
    case "monsterSkillTargetsResolved":
      return [event.actorId, ...event.resolutions.map((r) => r.targetId)];
    case "monsterSupportResolved":
    case "monsterActionPrepared":
      return [event.actorId, event.targetId];
    case "heroSkillEmptyAreaResolved":
    case "monsterSelfSkillResolved":
    case "monsterPositioned":
    case "heroMoved":
      return [event.actorId];
  }
}

function describe(before: BattleState, after: BattleState | undefined, ids: string[]) {
  const monsters = before.entities.filter((e) => e.side === "monster");
  return {
    round: before.encounter?.round,
    units: Array.from(new Set(ids), (id) => {
      const e = unit(before, id);
      const areaId = before.entities.find((u) => u.id === id)?.areaId;
      const number = monsters.findIndex((m) => m.id === id) + 1;
      return {
        id,
        hero: e?.hero,
        ...(areaId && { areaId }),
        monsterCardId: e?.monsterCardId,
        number: number || undefined,
        from: life(before, id),
        to: life(after, id),
        shared: !!e?.oneBodyPoolId,
      };
    }),
  };
}
export type BattleLog = ReturnType<typeof describe>;

function skillDefence(battle: BattleState, event: GameEvent) {
  if (
    event.type !== "heroSkillResolved" &&
    event.type !== "heroSkillTargetsResolved" &&
    event.type !== "monsterSkillResolved" &&
    event.type !== "monsterSkillTargetsResolved"
  )
    return [];
  if (event.phase === "ownPending") return [];
  const rows = "resolutions" in event ? event.resolutions : [event.resolution];
  return rows.flatMap((r) => {
    const e = unit(battle, r.targetId);
    if (!e || r.status !== "resolved" || r.outcome === "miss" || r.targetDead) return [];
    const card = e.monsterCardId && battle.monsters?.find((c) => c.id === e.monsterCardId);
    const def = card
      ? { resistances: monsterStatusResistances(card), immunities: monsterStatusImmunities(card) }
      : e.side === "hero"
        ? readHeroPassiveDefence(battle, e)
        : undefined;
    const conditions = (r.targetStatusEffects ?? []).flatMap(({ kind }) => {
      const immune = !!def?.immunities?.includes(kind);
      return immune || def?.resistances?.includes(kind) ? [{ kind, immune }] : [];
    });
    return conditions.length ? [{ id: e.id, conditions }] : [];
  });
}

// 只记录命令实际改变的公开数值。不从读档、撤销或两次渲染的差异推断伤害。
function describeStep(before: BattleState, after: BattleState, events: readonly GameEvent[]) {
  const byPool = new Set<string>();
  const changes = before.entities.flatMap((e) => {
    if (e.dead) return [];
    const next = unit(after, e.id);
    const dead =
      next?.dead || events.some((v) => v.type === "casualtyRemoved" && v.actorId === e.id);
    if (!next && !dead) return [];
    const from = life(before, e.id);
    const to = life(after, e.id) ?? (dead ? 0 : undefined);
    const pool = e.oneBodyPoolId;
    const health =
      from !== undefined && to !== undefined && from !== to && (!pool || !byPool.has(pool))
        ? { from, to, shared: !!pool }
        : undefined;
    if (pool && health) byPool.add(pool);
    const stress = (next?.stress ?? e.stress ?? 0) - (e.stress ?? 0);
    const prev = e.statusStacks ?? [];
    const current = next?.statusStacks ?? [];
    const kinds = new Set([...prev, ...current].map((s) => s.kind));
    const statuses = dead
      ? []
      : [...kinds].flatMap((kind) => {
          const stacks = current.filter((s) => s.kind === kind);
          const count = stacks.length - prev.filter((s) => s.kind === kind).length;
          return count
            ? [
                {
                  kind,
                  count,
                  cleared: !stacks.length,
                  added: count > 0 ? stacks.slice(-count) : [],
                },
              ]
            : [];
        });
    const location = after.entities.find((u) => u.id === e.id)?.areaId ?? e.areaId;
    const area = location !== e.areaId ? { from: e.areaId, to: location } : undefined;
    if (!dead && !health && !stress && !statuses.length && !area) return [];
    const dots = events.some((v) => v.type === "statusTurnStarted" && v.entityId === e.id)
      ? prev.filter((s) => s.kind === "bleed" || s.kind === "blight").map((s) => s.kind)
      : [];
    return [{ id: e.id, health, stress, statuses, area, dead, dots, location }];
  });
  return {
    round: before.encounter?.round ?? after.encounter?.round ?? 1,
    changes,
    defences: events.flatMap((e) => skillDefence(before, e)),
  };
}
export type BattleStepLog = ReturnType<typeof describeStep>;

function heroAt(state: GameState, id: string) {
  const d = state.dungeon;
  if (!d) return;
  const hero =
    d.heroes.find((h) => h.id === id) ?? d.fallenHeroes?.find((f) => f.hero.id === id)?.hero;
  return (
    hero &&
    (hero.combat?.hero ?? d.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId)?.name)
  );
}

function heroNames(before: GameState, after: GameState, event: GameEvent) {
  const ids = new Set(event.message.match(/\b(?:hero|replacement)-\d+\b/g) ?? []);
  if ("entityId" in event) ids.add(event.entityId);
  if ("actorId" in event && event.actorId) ids.add(event.actorId);
  if (event.type === "dungeonUpdated" && event.report && "actorId" in event.report)
    ids.add(event.report.actorId);
  if (
    event.type === "dungeonUpdated" &&
    event.report?.kind === "bossSkill" &&
    event.report.targetId
  )
    ids.add(event.report.targetId);
  let names: Record<string, string> | undefined;
  for (const id of ids) {
    const name = heroAt(before, id) ?? heroAt(after, id);
    if (name) (names ??= {})[id] = name;
  }
  return names;
}

function provisionValue(
  state: GameState,
  event: Extract<GameEvent, { type: "provisionConsumed" }>,
) {
  if (event.effect === "raiseLight")
    return state.battle?.light ?? state.dungeon?.explorationSetup?.light;
  const hero = state.battle
    ? unit(state.battle, event.entityId)
    : state.dungeon?.heroes.find((h) => h.id === event.entityId);
  if (event.effect === "reduceStress") return hero?.stress;
  if (event.effect === "heal" && hero?.life !== undefined && hero.wounds !== undefined)
    return Math.max(0, hero.life - hero.wounds);
}

/** 仅为实时战役日志和回放生成展示副本，不修改规则事件、待选或存档。 */
export function campaignEvents(state: GameState, result: ApplyResult): readonly GameEvent[] {
  const b = state.battle ?? result.state.battle;
  if (!state.dungeon || !result.events.length) return result.events;
  let enriched: GameEvent[] | undefined;
  const journey =
    !b && result.state.dungeon
      ? explorationStepLog(state.dungeon, result.state.dungeon, result.events)
      : undefined;
  result.events.forEach((event, i) => {
    let ids = b && participants(event);
    if (b && !ids && /[:-]/.test(event.message)) {
      // 被动和入场事件有时只在文字中提到单位。按完整标识符匹配，避免 1 命中 10。
      const tokens = event.message.match(/[\w.-]+(?::[\w.-]+)*/g);
      if (tokens)
        ids = b.entities
          .filter((e) => e.side === "monster" && tokens.includes(e.id))
          .map((e) => e.id);
    }
    const battleLog = b && ids?.length ? describe(b, result.state.battle, ids) : undefined;
    const names = heroNames(state, result.state, event);
    const from = event.type === "provisionConsumed" ? provisionValue(state, event) : undefined;
    const to = event.type === "provisionConsumed" ? provisionValue(result.state, event) : undefined;
    const change = from !== undefined && to !== undefined ? { from, to } : undefined;
    const battleStep =
      i === 0 && state.battle && result.state.battle && event.type !== "commandRefused"
        ? describeStep(state.battle, result.state.battle, result.events)
        : undefined;
    if (!battleLog && !names && !change && !battleStep && !(i === 0 && journey)) return;
    enriched ??= result.events.slice();
    enriched[i] = {
      ...event,
      ...(battleLog && { battleLog }),
      ...(battleStep && { battleStep }),
      ...(i === 0 && journey && { explorationStep: journey }),
      ...(names && { heroNames: names }),
      ...(change && { change }),
    };
  });
  return enriched ?? result.events;
}
