import type { GameEvent } from "../core/command";
import type { DungeonState } from "./dungeon";

// 只跟踪实际结清的骰子。序号会在下一段复用，以掷骰事件为界。
// 待定的奇物、饰品、重掷都不能提前记作已结算。
export function explorationStepLog(
  before: DungeonState,
  after: DungeonState,
  events: readonly GameEvent[],
) {
  if (events.some((e) => e.type === "commandRefused")) return;
  const route = before.exploration;
  if (!route) return;
  const { from, to, rolls } = route;
  const next = after.exploration?.rolls;
  if (!rolls && next?.length) return { kind: "start" as const, from, to };
  if (!rolls?.length) return;
  const done = rolls.filter(
    (r) =>
      !r.resolved &&
      (next?.some((v) => v.id === r.id && v.resolved) || (!next && after.position === to)),
  );
  if (!done.length) return;
  const reports = events.flatMap((e) =>
    e.type === "dungeonUpdated" && e.report ? [e.report] : [],
  );
  const results = done.map((r) => {
    const actor = before.heroes.find((h) => h.id === r.heroId);
    const hero = after.heroes.find((h) => h.id === r.heroId);
    const paid = reports.find((v) => v.kind === "hazard" && v.actorId === r.heroId);
    const curio = reports.find((v) => v.kind === "curioEnd" && v.actorId === r.heroId);
    const protectedCard = before.curio?.active?.rollId === r.id && before.curio.active.protected;
    const trap = r.face === "trap" ? events.find((e) => e.trapCheck)?.trapCheck : undefined;
    return {
      id: r.id,
      heroId: r.heroId,
      face: next?.find((v) => v.id === r.id)?.face ?? r.face,
      wounds: hero && actor ? (hero.wounds ?? 0) - (actor.wounds ?? 0) : 0,
      stress: hero && actor ? hero.stress - actor.stress : 0,
      light: (after.explorationSetup?.light ?? 0) - (before.explorationSetup?.light ?? 0),
      paid: paid?.kind === "hazard" ? paid.paid : protectedCard ? ("torch" as const) : undefined,
      curio: curio?.kind === "curioEnd" ? curio : undefined,
      trap,
    };
  });
  return { kind: "resolved" as const, from, to, results };
}
export type ExplorationStep = NonNullable<ReturnType<typeof explorationStepLog>>;
