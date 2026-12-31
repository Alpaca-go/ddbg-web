import type { GameEvent, GameState } from "../core/command";
import type { StatusStack } from "../core/status";

type Observed = StatusStack & { readonly step: number; readonly skill?: string | undefined };
export type StatusOrigins = Readonly<Record<string, readonly Observed[]>>;

function recordedSkill(
  game: GameState,
  events: readonly GameEvent[],
  id: string,
  stack: StatusStack,
) {
  const battle = game.battle;
  if (!battle) {
    const source = events.find(
      (e) =>
        e.type === "dungeonUpdated" && e.message.includes("迫近威胁") && e.message.includes(id),
    );
    return source?.message.match(/迫近威胁 · ([^：]+)/)?.[1];
  }
  for (const event of events) {
    if (
      event.type !== "heroSkillResolved" &&
      event.type !== "heroSkillTargetsResolved" &&
      event.type !== "monsterSkillResolved" &&
      event.type !== "monsterSkillTargetsResolved"
    )
      continue;
    const rows = "resolutions" in event ? event.resolutions : [event.resolution];
    for (const row of rows) {
      if (!(
        (row.targetId === id &&
          row.targetStatusEffects?.some((effect) => effect.kind === stack.kind)) ||
        (event.actorId === id &&
          row.actorStatusEffects?.some((effect) => effect.kind === stack.kind))
      ))
        continue;
      if ("skillSlot" in event) {
        const actor = battle.entities.find((e) => e.id === event.actorId);
        return battle.monsters
          ?.find((m) => m.id === actor?.monsterCardId)
          ?.skills.find((s) => s.slot === event.skillSlot)?.name;
      }
      const skill = battle.skills.find((s) => s.id === row.skillId);
      if (skill && "name" in skill && typeof skill.name === "string") return skill.name;
    }
  }
}

/** 仅保存当前仍可见的各堆首次观察步骤。没有公开技能事件时不推断来源。 */
export function observeStatuses(
  previous: StatusOrigins | undefined,
  game: GameState,
  events: readonly GameEvent[],
  step: number,
) {
  const b = game.battle;
  const updated: Record<string, readonly Observed[]> = {};
  let any = false;
  function record(id: string, stacks: readonly StatusStack[] | undefined) {
    if (!stacks?.length) return;
    any = true;
    const old = previous?.[id] ?? [];
    const tick = Number(events.some((e) => e.type === "statusTurnStarted" && e.entityId === id));
    const same = (a: Observed | undefined, s: StatusStack) =>
      a && s.kind === a.kind && s.amount === a.amount && s.remaining === a.remaining - tick;
    if (!tick && old.length === stacks.length && stacks.every((s, i) => same(old[i], s))) {
      updated[id] = old;
      return;
    }
    const left = old.slice();
    updated[id] = stacks.map((stack) => {
      const index = left.findIndex((o) => same(o, stack));
      if (index < 0) return { ...stack, step, skill: recordedSkill(game, events, id, stack) };
      const [matched] = left.splice(index, 1);
      return { ...matched!, remaining: stack.remaining };
    });
  }
  if (b) {
    for (const entity of b.entities) record(entity.id, entity.statusStacks);
    if (b.hagCauldron) record(b.hagCauldron.hero.id, b.hagCauldron.hero.statusStacks);
  } else {
    for (const h of game.dungeon?.heroes ?? [])
      record(h.id, h.statusStacks ?? h.combat?.statusStacks);
  }
  return any ? updated : undefined;
}

export function followPartySeats(
  seats: readonly string[],
  current: readonly { id: string }[],
  replacements: readonly { deadHeroId: string; hero: { id: string } }[] = [],
): readonly string[] {
  if (
    current.length !== seats.length ||
    seats.every((id) => current.some((hero) => hero.id === id))
  )
    return seats;
  const next = seats.map((id) => {
    const joined = replacements.find((p) => p.deadHeroId === id)?.hero.id;
    return joined && current.some((h) => h.id === joined) ? joined : id;
  });
  const incoming = current.filter((h) => !next.includes(h.id));
  // 驿站交换等单人更换可唯一配对。无法配对时不把其余英雄按姿态重新分派。
  return incoming.length === 1
    ? next.map((id) => (current.some((h) => h.id === id) ? id : incoming[0]!.id))
    : next;
}
