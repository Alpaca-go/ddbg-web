import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { BattleState } from "./battle";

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
    case "heroSkillResolved":
    case "monsterSkillResolved":
      return [event.actorId, event.resolution.targetId];
    case "heroSkillTargetsResolved":
    case "monsterSkillTargetsResolved":
      return [event.actorId, ...event.resolutions.map((r) => r.targetId)];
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
      const number = monsters.findIndex((m) => m.id === id) + 1;
      return {
        id,
        hero: e?.hero,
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

/** 仅为实时战役日志和回放生成展示副本，不修改规则事件、待选或存档。 */
export function campaignEvents(state: GameState, result: ApplyResult): readonly GameEvent[] {
  const b = state.battle;
  if (!state.dungeon || !b || !result.events.length) return result.events;
  let enriched: GameEvent[] | undefined;
  result.events.forEach((event, i) => {
    const ids = participants(event);
    if (!ids) return;
    enriched ??= result.events.slice();
    enriched[i] = { ...event, battleLog: describe(b, result.state.battle, ids) };
  });
  return enriched ?? result.events;
}
