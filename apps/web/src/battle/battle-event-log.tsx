import type { GameEvent, ResolveCard } from "@ddbg/engine";
import { EncounterEventDetails } from "./encounter-event-details";
import { MonsterActionDetails } from "./monster-action-details";
import { ResolveEventDetails } from "./resolve-event-details";
import { SkillResults } from "./skill-results";
import { StateEventDetails } from "./state-event-details";

export function BattleEventLog({
  events,
  resolveCards,
  entityName,
  skillName,
}: {
  readonly events: readonly GameEvent[];
  readonly resolveCards: readonly ResolveCard[];
  readonly entityName: (id: string) => string;
  readonly skillName: (id: string) => string;
}) {
  return (
    <section className="panel log" aria-label="战斗日志">
      <h2>
        战斗日志 <small>{events.length} 条事件</small>
      </h2>
      <ol>
        {events.map((event, i) => (
          <li key={i}>
            <span>{i + 1}.</span> {event.message}
            {"roll" in event &&
            event.roll !== null &&
            !("phase" in event && event.phase === "afterOwn")
              ? ` · d10=${event.roll}`
              : ""}
            {event.type === "heroSkillEmptyAreaResolved" && (
              <p>
                {entityName(event.actorId)} · {skillName(event.skillId)} → 空区域 {event.areaId} ·
                无目标命中 / 暴击判定
              </p>
            )}
            <StateEventDetails event={event} entityName={entityName} />
            <EncounterEventDetails event={event} entityName={entityName} />
            <MonsterActionDetails event={event} entityName={entityName} skillName={skillName} />
            <ResolveEventDetails event={event} entityName={entityName} cards={resolveCards} />
            {(event.type === "heroSkillResolved" ||
              event.type === "monsterSkillResolved" ||
              event.type === "heroSkillTargetsResolved" ||
              event.type === "monsterSkillTargetsResolved") &&
              !("phase" in event && event.phase === "ownPending") && (
                <SkillResults
                  actorName={entityName(event.actorId)}
                  entityName={entityName}
                  skillName={skillName}
                  resolutions={"resolutions" in event ? event.resolutions : [event.resolution]}
                />
              )}
          </li>
        ))}
      </ol>
      {!events.length && <p className="muted">尚无事件。</p>}
    </section>
  );
}
