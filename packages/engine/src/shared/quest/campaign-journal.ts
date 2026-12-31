import type { GameState, Command, GameEvent } from "../core/command";
import type { BattleState } from "../battle/battle";
import type { DungeonState } from "../dungeon/dungeon";
import { observeStatuses, type StatusOrigins } from "./status-origins";

/** 从已接受命令的前后状态提取公开信息。独立于 GameState，不参与存档、判定和随机数。 */
function attendance(b: BattleState) {
  const entities = b.hagCauldron ? [...b.entities, b.hagCauldron.hero] : b.entities;
  return entities
    .filter((e) => e.side === "hero")
    .map((e) => ({
      id: e.id,
      hero: e.hero,
      dead: e.dead,
      wounds: e.wounds,
      stress: e.stress ?? 0,
      disease: e.diseaseId ?? null,
      quirks: e.quirkIds ?? [],
    }));
}
function opening(b: BattleState) {
  return {
    party: attendance(b),
    gold: b.loot?.gold ?? 0,
    supplies: b.provisions?.length ?? 0,
    damage: 0,
    spent: 0,
  };
}
type Opening = ReturnType<typeof opening>;
function report(start: Opening, b: BattleState, step: number) {
  const end = attendance(b);
  const turn = b.encounter!.turn;
  return {
    step,
    room: b.roomName,
    round: b.encounter!.round,
    outcome: turn.type === "finished" ? turn.outcome : ("halted" as const),
    gold: (b.loot?.gold ?? 0) - start.gold,
    supplies: (b.provisions?.length ?? 0) - start.supplies,
    damage: start.damage,
    spent: start.spent,
    party: start.party.flatMap((old) => {
      const now = end.find((h) => h.id === old.id);
      if (!now) return [];
      return [
        {
          id: old.id,
          hero: old.hero,
          dead: now.dead && !old.dead,
          wounds: now.wounds - old.wounds,
          stress: now.stress - old.stress,
          disease: now.disease === old.disease ? undefined : now.disease,
          gained: now.quirks.filter((q) => !old.quirks.includes(q)),
          lost: old.quirks.filter((q) => !now.quirks.includes(q)),
        },
      ];
    }),
  };
}
export type CampaignJournal = {
  readonly conditions?: StatusOrigins | undefined;
  /** 建队席位对应的当前英雄。换位不换玩家，补员按确认的替换关系接手。 */
  readonly seats?: readonly string[];
  readonly quests: readonly {
    readonly act: number;
    readonly name: string;
    readonly xp: number;
    readonly cleared: number;
    readonly boss: DungeonState["activeBossThreatScriptId"];
    readonly bossVictory: boolean;
  }[];
  readonly current?: Opening;
  readonly last?: ReturnType<typeof report>;
};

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

export function updateCampaignJournal(
  journal: CampaignJournal,
  before: GameState,
  after: GameState,
  command: Command,
  events: readonly GameEvent[],
  step: number,
): CampaignJournal {
  const d = after.dungeon,
    b = after.battle;
  if (!d || events.some((e) => e.type === "commandRefused")) return journal;
  const conditions = observeStatuses(journal.conditions, after, events, step);
  if (conditions !== journal.conditions) journal = { ...journal, conditions };
  if (before.dungeon && before.dungeon.heroes !== d.heroes) {
    const previous = journal.seats ?? before.dungeon.heroes.map((h) => h.id);
    const seats = followPartySeats(previous, d.heroes, before.dungeon.preparedReplacements);
    if (seats !== previous || (!journal.seats && seats.some((id, i) => d.heroes[i]?.id !== id)))
      journal = { ...journal, seats };
  }
  const summary = d.questSummary;
  if (summary?.awarded && !before.dungeon?.questSummary?.awarded) {
    return {
      ...journal,
      quests: [
        ...journal.quests,
        {
          act: d.darkest ? 4 : (d.campaignLevel ?? 1),
          name: summary.name,
          xp: summary.xpPerHero,
          // 摘要可能只含符合任务条件的房间，战役概览记录本趟实际清房总数。
          cleared: d.rooms.filter((room) => room.cleared).length,
          boss:
            d.faceTheThreatEmbarkPlan?.resolvedScriptId ??
            d.darkest?.bossDeployment?.resolvedScriptId,
          bossVictory: d.bossQuestVictory === true,
        },
      ],
    };
  }
  if (!b) return journal;
  // 最终战在两次部署之间保留上一形态的战斗对象。
  let current =
    command.type === "deployFinalBattleForm" || !before.battle ? opening(b) : journal.current;
  if (!current) return journal;
  let damage = 0,
    spent = 0;
  for (const event of events) {
    if (event.type === "provisionConsumed") spent++;
    if (event.type === "heroSkillResolved" || event.type === "heroSkillTargetsResolved") {
      if ("phase" in event && event.phase === "ownPending") continue;
      for (const row of "resolutions" in event ? event.resolutions : [event.resolution])
        if (b.entities.some((e) => e.id === row.targetId && e.side === "monster"))
          damage += row.damageDealt ?? 0;
    }
  }
  if (damage || spent)
    current = { ...current, damage: current.damage + damage, spent: current.spent + spent };
  const turn = b.encounter?.turn;
  if (turn?.type === "finished" || turn?.type === "halted")
    return {
      quests: journal.quests,
      ...(journal.seats && { seats: journal.seats }),
      ...(journal.conditions && { conditions: journal.conditions }),
      last: report(current, b, step),
    };
  return current === journal.current ? journal : { ...journal, current };
}
