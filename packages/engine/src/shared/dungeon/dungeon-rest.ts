import { COLLECTOR_CAMP_REST_POINTS } from "../../../../data/src/core/bosses/collector/collector";
import { finishExcavationRest } from "../../core/quests/darkest-excavation";
import { higherRuinsThreat } from "../../core/bosses/ruins/higher-ruins-threat";
import { campingTrinketReaction } from "../trinkets/trinket-exploration-reactions";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import { scoutRestBudget, scoutRestSchema } from "../../../../data/src/shared/quests/scout-rest";
import type { ScoutRest } from "../../../../data/src/shared/quests/scout-rest";
import type { ApplyResult, GameState, PendingChoice } from "../core/command";
import type { DungeonState } from "./dungeon";
import { readDungeonQuestProgress } from "./dungeon-quest";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";

function effectiveRestPoints(d: DungeonState, rest: ScoutRest) {
  return (
    rest.restPointOverride ??
    (higherRuinsThreat(d, "dungeon")?.kind === "campFour"
      ? COLLECTOR_CAMP_REST_POINTS
      : scoutRestBudget(rest))
  );
}

/** 营火界面只投影已分配的点数，不运行可选饰品、不掷骰。老档已开始的分配沿用原预算。 */
export function readCampPlan(d: DungeonState, preview: readonly string[] = []) {
  const rest = d.rest;
  if (!rest || rest.used || !scoutRestSchema.safeParse(rest).success) return;
  const next =
    rest.questId === "quest:weald:p008" && !rest.plan && !d.pending?.id.startsWith("dungeon-rest:")
      ? { ...rest, printedRestBudget: true as const }
      : rest;
  const total = effectiveRestPoints(d, next);
  // 最后一点也可预览，不把它写成非法的未结算满额存档。
  const spent =
    (rest.plan?.spend.reduce((sum, s) => sum + s.heal + s.stress, 0) ?? 0) + preview.length;
  if (spent > total || preview.some((id) => !d.pending?.options.some((o) => o.id === id))) return;
  if (preview.length) {
    if (!rest.plan || !d.pending?.id.startsWith("dungeon-rest:")) return;
    if (rest.plan.mode === "equal") {
      const row = rest.plan.spend.find((r) => r.heroId === d.pending?.actorId);
      if (!row || row.heal + row.stress + preview.length > total / 4) return;
    }
  }
  return {
    mode: rest.plan?.mode,
    total,
    spent,
    heroes: d.heroes.map((hero, i) => {
      const row = rest.plan?.spend.find((s) => s.heroId === hero.id);
      const heal = (row?.heal ?? 0) + preview.filter((p) => p === "heal:" + i).length,
        stress = (row?.stress ?? 0) + preview.filter((p) => p === "stress:" + i).length;
      const recovery = heal > 0 ? passiveHeal(hero, heal) : 0;
      return {
        id: hero.id,
        heal,
        stress,
        afterLife:
          hero.life === undefined || hero.wounds === undefined
            ? undefined
            : hero.life - Math.max(0, hero.wounds - recovery),
        afterStress: Math.max(
          0,
          hero.stress +
            (stress > 0 ? passiveStress(hero, -stress, d.explorationSetup?.light ?? 5).amount : 0),
        ),
      };
    }),
  };
}

function restContext(state: GameState): DungeonState | null {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "ready" ||
    d.questSummary ||
    d.mustLeaveRoomId === d.position ||
    !scoutRestSchema.safeParse(d.rest).success ||
    d.rest!.used ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.id)).size !== 4 ||
    d.heroes.some(
      (h) =>
        h.dead ||
        h.attributesVerified !== true ||
        !Number.isSafeInteger(h.stress) ||
        h.stress < 0 ||
        h.stress > 9 ||
        resolveHeroHealth(
          { life: h.life!, wounds: h.wounds!, dead: false },
          { type: "heal", amount: 0 },
        ).status !== "resolved",
    )
  )
    return null;
  const progress = readDungeonQuestProgress(d);
  if (
    progress.status !== "matched" ||
    progress.quest.id !== d.rest!.questId ||
    (!progress.clearedRoomIds.includes(d.position) &&
      !(d.darkest?.excavation?.stage === "rest" && d.darkest.excavation.roomId === d.position))
  )
    return null;
  if (d.rest!.plan && d.rest!.plan.spend.some((s, i) => s.heroId !== d.heroes[i]!.id)) return null;
  return d;
}
export function canRestDungeon(state: GameState): boolean {
  const d = restContext(state);
  return !!d && !d.pending && !d.rest!.plan;
}
function allocate(d: DungeonState, rest: ScoutRest): PendingChoice {
  const plan = rest.plan!;
  const spent = plan.spend.reduce((n, s) => n + s.heal + s.stress, 0);
  const actor =
    plan.mode === "equal"
      ? plan.spend.find((s) => s.heal + s.stress < effectiveRestPoints(d, rest) / 4)!.heroId
      : undefined;
  return {
    id: `dungeon-rest:${d.decision}`,
    prompt: `分配休息点：剩余 ${effectiveRestPoints(d, rest) - spent} / ${effectiveRestPoints(d, rest)}${actor ? `；${actor} 自选用途（每人${effectiveRestPoints(d, rest) / 4}点）` : "；全队共同分配"}，分配完成后恢复并弃柴火`,
    ...(actor ? { actorId: actor } : {}),
    options: d.heroes.flatMap((h, i) =>
      actor && h.id !== actor
        ? []
        : [
            { id: `heal:${i}`, label: `${h.id}：1点恢复Life` },
            { id: `stress:${i}`, label: `${h.id}：1点恢复压力` },
          ],
    ),
  };
}
export function restDungeon(
  state: GameState,
  command:
    | { readonly type: "restDungeon"; readonly printedRestBudget?: true | undefined }
    | { readonly type: "resolveChoice"; readonly choiceId: string; readonly optionId: string },
): ApplyResult {
  const d = restContext(state);
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (!d) return refuse("休息须有当前任务的已核实柴火、四名存活英雄与已清理房间；先完成当前结算");
  const finish = (
    rest: ScoutRest,
    pending: PendingChoice | null,
    message: string,
    detail?: string,
  ): ApplyResult => ({
    state: { ...state, dungeon: { ...d, rest, pending, decision: d.decision + 1 } },
    events: [{ type: "dungeonUpdated", message, ...(detail ? { detail } : {}) }],
    ...(pending ? { pendingChoice: pending } : {}),
  });
  if (command.type === "restDungeon") {
    if (!canRestDungeon(state)) return refuse("请先完成当前决定；不能重新开始休息");
    const rest = d.rest!;
    const nextRest: ScoutRest = {
      ...rest,
      ...(higherRuinsThreat(d, "dungeon")?.kind === "campFour"
        ? { restPointOverride: COLLECTOR_CAMP_REST_POINTS }
        : {}),
      ...(command.printedRestBudget && rest.questId === "quest:weald:p008"
        ? { printedRestBudget: true }
        : {}),
    };
    return finish(
      nextRest,
      {
        id: `dungeon-rest:${d.decision}`,
        prompt: "全员是否同意休息？",
        options: [
          { id: "collective", label: "全员同意休息，共同分配" },
          {
            id: "equal",
            label: `全员同意休息，分配意见不一：每人${effectiveRestPoints(d, nextRest) / 4}点`,
          },
          { id: "decline", label: "取消休息" },
        ],
      },
      "等待全员同意休息；尚未消耗柴火",
    );
  }
  if (
    !d.pending?.id.startsWith("dungeon-rest:") ||
    d.pending.id !== command.choiceId ||
    !d.pending.options.some((o) => o.id === command.optionId)
  )
    return refuse("休息选择无效或已过期");
  if (!d.rest!.plan) {
    if (command.optionId === "decline") return finish(d.rest!, null, "取消休息，保留柴火");
    if (command.optionId !== "collective" && command.optionId !== "equal")
      return refuse("休息分配模式无效");
    const rest: ScoutRest = {
      ...d.rest!,
      plan: {
        mode: command.optionId,
        spend: d.heroes.map((h) => ({ heroId: h.id, heal: 0, stress: 0 })),
      },
    };
    return finish(
      rest,
      allocate(d, rest),
      `已同意休息；等待分配${effectiveRestPoints(d, rest)}点，尚未恢复或消耗柴火`,
    );
  }
  if (!allocate(d, d.rest!).options.some((o) => o.id === command.optionId))
    return refuse("分配对象 / 均分额度无效");
  const [kind, index] = command.optionId.split(":") as ["heal" | "stress", string];
  const plan = {
    ...d.rest!.plan,
    spend: d.rest!.plan.spend.map((s, i) =>
      i === Number(index) ? { ...s, [kind]: s[kind] + 1 } : s,
    ),
  };
  const rest = { ...d.rest!, plan };
  if (plan.spend.reduce((n, s) => n + s.heal + s.stress, 0) < effectiveRestPoints(d, rest))
    return finish(rest, allocate(d, rest), "已记录分配；全部休息点分配完成前不恢复英雄");
  const heroes: DungeonState["heroes"][number][] = [];
  for (const [i, h] of d.heroes.entries()) {
    const s = plan.spend[i]!;
    const health = resolveHeroHealth(
      { life: h.life!, wounds: h.wounds!, dead: false },
      {
        type: "heal",
        amount: s.heal > 0 ? passiveHeal(h, healingTrinketReaction(d, undefined, h.id, s.heal)) : 0,
      },
    );
    if (health.status !== "resolved") return refuse("英雄恢复校验失败，未消耗柴火");
    const stress = Math.max(
      0,
      h.stress +
        (s.stress > 0 ? passiveStress(h, -s.stress, d.explorationSetup?.light ?? 5).amount : 0),
    );
    heroes.push({
      ...h,
      wounds: health.state.wounds,
      stress,
      ...(h.combat ? { combat: { ...h.combat, wounds: health.state.wounds, stress } } : {}),
    });
  }
  const result = finish(
    { ...rest, used: true },
    null,
    "休息完成，按分配恢复生命与压力，弃置柴火。金币、光照和补给不变。",
    "休息分配未推进 RNG",
  );
  const camping = campingTrinketReaction({ ...result.state.dungeon!, heroes }, state.seed);
  return finishExcavationRest({
    ...result,
    state: { ...result.state, dungeon: camping.dungeon },
    events: [...result.events, ...camping.events],
  });
}
