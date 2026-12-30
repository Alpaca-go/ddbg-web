import { heroSkillOptions } from "./battle-command-options";
import { areaTerrain, routeWarnings } from "./terrain";
import {
  checkHeroAction,
  readPreparedMonsterPlan,
  heroTargetsAfterMove,
  type HeroAction,
  heroMovePathLimit,
  heroSkillForecast,
  heroSkillUsesSelfTarget,
  readPrintedTargets,
  readFinalFormSequence,
  type GameState,
  type Command,
  type HeroSkillCardView,
  type PendingChoice,
} from "@ddbg/engine";
import { playerText } from "../shared/hero-name";
import { campaignCommand } from "../dungeon-sandbox/campaign-command";
import type { BoardInput, Pick } from "./tactical-board";
import type { BattleTab } from "../tabletop/sections/battle-actions-surface";

export type Aim = { ids: string[]; empty?: string };
export function previewAction(game: GameState, command: HeroAction) {
  // 只展示拒绝原因和移动约束。试算不派发命令，也不透露骰面、命中结果或后续事件。
  try {
    const { reason, mustMove } = checkHeroAction(game, campaignCommand(game, command));
    return { command, reason: reason && playerText(game, reason), mustMove };
  } catch {
    return { command, reason: "无法预览这次行动，请重新选择", mustMove: false };
  }
}
export function battleIntent(
  game: GameState,
  tab: BattleTab,
  skill: HeroSkillCardView | undefined,
  aim: Aim,
  setAim: (next: Aim) => void,
  path: string[],
  setPath: (path: string[]) => void,
  pending: PendingChoice | undefined | null,
  send: (command: Command) => void,
) {
  const b = game.battle!,
    turn = b.encounter?.turn;
  const sequence = readFinalFormSequence(game);
  const plan = turn?.type === "monster" ? readPreparedMonsterPlan(game) : undefined;
  const route = plan?.routes.length === 1 ? plan.routes[0]! : [];
  const idle: BoardInput = {
    hint: "选择棋子查看详情 · 悬停查看相邻区域",
    path: route,
    plan,
    ...(plan && { enemyTarget: plan.targetId }),
    terrain: (a) => areaTerrain(game, a),
    phase:
      sequence?.progress.status === "fighting"
        ? { current: sequence.progress.completedForms.length + 1, total: sequence.forms.length }
        : undefined,
    area: () => ({}),
    entity: () => ({}),
  };
  if (pending) {
    const choose = (id: string): Pick =>
      pending.options.some((o) => o.id === id)
        ? { choose: () => send({ type: "resolveChoice", choiceId: pending.id, optionId: id }) }
        : {};
    const displaced = b.entities.find((e) => e.id === b.shuffleIntents[0]?.entityId);
    const forced =
      b.pending?.type === "shuffleArea" ||
      b.pending?.type === "monsterMove" ||
      b.pending?.type === "invokerMove";
    return {
      board: {
        ...idle,
        path:
          b.pending?.type === "shuffleArea" && displaced
            ? [displaced.areaId, ...b.pending.path]
            : route,
        hint: forced
          ? "点选亮框区域提交决定"
          : b.entities.some((e) => pending.options.some((o) => o.id === e.id))
            ? "点选亮框角色提交决定"
            : "请先处理下方决定",
        area: forced
          ? (id: string) =>
              pending.options.some((o) => o.id === id)
                ? choose(id)
                : { reason: "不在本次可选区域内" }
          : idle.area,
        entity: choose,
      },
    };
  }
  const prepared = b.monsterAction;
  if (turn?.type === "monster" && prepared && !b.shuffleIntents.length && !prepared.selfAfterMove) {
    const target = b.entities.find((e) => e.id === prepared.targetId && !e.dead);
    if (target)
      return {
        board: {
          ...idle,
          enemyTarget: target.id,
          hint: "红框为已选目标 · " + (prepared.positioned ? "等待结算" : "等待怪物定位"),
        },
      };
  }
  if (turn?.type !== "hero" || b.shuffleIntents.length) return { board: idle };
  const actorId = turn.actorId,
    actor = b.entities.find((e) => e.id === actorId)!;
  if (tab === "move") {
    const limit = heroMovePathLimit(game, actorId);
    const move = (steps: string[]) =>
      previewAction(game, { type: "moveHero", actorId, path: steps });
    const exits = (steps: string[]) =>
      b.areas.find((a) => a.id === (steps.at(-1) ?? actor.areaId))?.adjacent ?? [];
    // 容量只限制落点，允许穿过不能停留的区域。
    const canFinish = (steps: string[]): boolean =>
      !move(steps).reason ||
      (steps.length < limit && exits(steps).some((id) => canFinish([...steps, id])));
    const next = exits(path);
    const options = new Map(
      next.map((id) => {
        const steps = [...path, id];
        const probe = steps.length <= limit ? move(steps) : undefined;
        const reason = !probe
          ? "已达移动上限"
          : probe.reason && !canFinish(steps)
            ? probe.reason
            : undefined;
        return [
          id,
          {
            reason,
            through: !!probe?.reason && !reason,
            mustLeave: probe?.mustMove ?? false,
            choose: reason ? undefined : () => setPath(steps),
          },
        ];
      }),
    );
    const area = (id: string): Pick =>
      options.get(id) ?? {
        reason: id === (path.at(-1) ?? actor.areaId) ? "当前路径起点或终点" : "与路径终点不相邻",
      };
    const board: BoardInput = {
      ...idle,
      confirmAfterZoom: true,
      hint: "点亮框逐步移动 · 金线为已选路线",
      path: [actor.areaId, ...path],
      area,
      entity: (id) => area(b.entities.find((e) => e.id === id)!.areaId),
    };
    const projected = path.length
      ? heroTargetsAfterMove(
          game,
          campaignCommand(game, { type: "moveHero" as const, actorId, path }),
        )
      : undefined;
    return {
      board,
      projected,
      move: move(path),
      limit,
      warnings: routeWarnings(game, path, actor.areaId),
    };
  }
  if (tab !== "skills" || !skill || turn.mustMove)
    return { board: { ...idle, hint: turn.mustMove ? "必须先移动离开当前区域" : idle.hint } };
  const skillId = skill.id;
  const targets = readPrintedTargets(skill);
  const max = targets.kind === "exact" ? targets.max : 1;
  const self = heroSkillUsesSelfTarget(skill);
  const build = (ids: string[], empty?: string): HeroAction => {
    if (empty) return { type: "playHeroSkillEmptyArea", actorId, skillId, areaId: empty };
    const common = {
      actorId,
      skillId,
      ...heroSkillOptions,
    } as const;
    return max > 1
      ? { ...common, type: "playHeroSkillTargets", targetIds: ids }
      : { ...common, type: "playHeroSkill", targetId: ids[0]! };
  };
  const ids = self ? [actorId] : aim.ids;
  const chosen = ids.length || aim.empty ? previewAction(game, build(ids, aim.empty)) : undefined;
  const occupants = b.entities.filter((e) => !e.dead);
  const options = new Map<string, Pick>();
  for (const e of occupants) {
    if (self && e.id !== actorId) {
      options.set(e.id, { reason: "此技能仅对自身生效" });
      continue;
    }
    const selected = ids.includes(e.id);
    const same =
      max > 1 &&
      ids.some((id) => occupants.some((other) => other.id === id && other.areaId === e.areaId));
    const next = selected ? ids.filter((id) => id !== e.id) : same ? [...ids, e.id] : [e.id];
    const reason =
      selected && !self
        ? undefined
        : next.length > max
          ? "已达到目标上限，先取消一名目标"
          : previewAction(game, build(self ? [actorId] : next)).reason;
    options.set(e.id, {
      reason,
      selected,
      choose: reason || self ? undefined : () => setAim({ ids: next }),
    });
  }
  const areas = new Map<string, Pick>();
  for (const a of b.areas) {
    const here = occupants.filter((e) => e.areaId === a.id).map((e) => options.get(e.id)!);
    const available = here.filter((option) => option.choose);
    if (here.length)
      areas.set(
        a.id,
        available.length === 1
          ? available[0]!
          : { reason: available.length ? "有多名目标，请点选棋子" : here[0]!.reason },
      );
    else {
      const reason = self ? "此技能仅对自身生效" : previewAction(game, build([], a.id)).reason;
      areas.set(a.id, {
        reason,
        selected: aim.empty === a.id,
        choose: reason
          ? undefined
          : () => setAim(aim.empty === a.id ? { ids: [] } : { ids: [], empty: a.id }),
      });
    }
  }
  const board: BoardInput = {
    ...idle,
    forecast:
      chosen &&
      !chosen.reason &&
      (chosen.command.type === "playHeroSkill" || chosen.command.type === "playHeroSkillTargets")
        ? heroSkillForecast(game, chosen.command)
        : [],
    confirmAfterZoom: true,
    hint: self ? "作用于自身" : "点选亮框棋子或空区 ＋ · 确认后生效",
    path: [],
    area: (id) => areas.get(id) ?? {},
    entity: (id) => options.get(id) ?? {},
  };
  return { board, skill: { chosen, options, areas, max, self } };
}
