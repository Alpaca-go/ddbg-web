import { sirenSummonHint, readPounderRuntimeContext } from "@ddbg/engine";
import { monsterForecast } from "@ddbg/engine";
import { heroSkillOptions } from "./battle-command-options";
import { areaTerrain, routeWarnings } from "./terrain";
import {
  battleAreaDistance,
  checkHeroAction,
  type HeroAction,
  heroTargetsAfterMove,
  heroMovePathLimit,
  heroSkillForecast,
  heroSkillUsesSelfTarget,
  readPrintedTargets,
  readFinalFormSequence,
  readPreparedMonsterPlan,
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
function skillCommand(
  actorId: string,
  skillId: string,
  max: number,
  ids: string[],
  empty?: string,
): HeroAction {
  if (empty) return { type: "playHeroSkillEmptyArea", actorId, skillId, areaId: empty };
  const common = {
    actorId,
    skillId,
    ...heroSkillOptions,
  } as const;
  return max > 1
    ? { ...common, type: "playHeroSkillTargets", targetIds: ids }
    : { ...common, type: "playHeroSkill", targetId: ids[0]! };
}

export type SkillOpportunity = "角色" | "自身" | "空区" | "未找到";

/** 只做前置校验。目标仍由玩家点选，不把提示作为施放许可。 */
export function currentSkillTargets(game: GameState) {
  const battle = game.battle,
    turn = battle?.encounter?.turn;
  if (
    !battle ||
    turn?.type !== "hero" ||
    turn.mustMove ||
    battle.pending ||
    battle.shuffleIntents.length
  )
    return;
  const actor = battle.entities.find((e) => e.id === turn.actorId);
  if (!actor || actor.dead) return;
  const available = new Map<string, SkillOpportunity>();
  const living = battle.entities.filter((e) => !e.dead);
  const empty = battle.areas.filter((a) => !living.some((e) => e.areaId === a.id));
  for (const id of actor.skillIds) {
    const card = battle.skills.find((s) => s.id === id);
    if (!card || turn.usedSkillIds.includes(id)) continue;
    const self = heroSkillUsesSelfTarget(card);
    const targets = readPrintedTargets(card);
    const max = targets.kind === "exact" ? targets.max : 1;
    const canAim = (target: string) =>
      !previewAction(game, skillCommand(actor.id, id, max, [target])).reason;
    if (self && canAim(actor.id)) available.set(id, "自身");
    else if (!self && living.some((e) => canAim(e.id))) available.set(id, "角色");
    else if (
      !self &&
      empty.some((a) => !previewAction(game, skillCommand(actor.id, id, max, [], a.id)).reason)
    )
      available.set(id, "空区");
    else available.set(id, "未找到");
  }
  return available;
}

/** 路径栏和无可用技能时的快捷入口共用同一次落点检查。 */
export function movementOptions(
  game: GameState,
  actor: { id: string; areaId: string },
  path: string[],
) {
  const limit = heroMovePathLimit(game, actor.id);
  const move = (steps: string[]) =>
    previewAction(game, { type: "moveHero", actorId: actor.id, path: steps });
  const exits = (steps: string[]) =>
    game.battle!.areas.find((a) => a.id === (steps.at(-1) ?? actor.areaId))?.adjacent ?? [];
  // 容量只限制落点，允许穿过不能停留的区域。
  const canContinue = (steps: string[]): boolean =>
    steps.length < limit &&
    exits(steps).some((id) => {
      const extended = [...steps, id];
      return !move(extended).reason || canContinue(extended);
    });
  const next = exits(path).map((id) => {
    const steps = [...path, id];
    const probe = steps.length <= limit ? move(steps) : undefined;
    const reason = !probe
      ? "已达移动上限"
      : probe.reason && !canContinue(steps)
        ? probe.reason
        : undefined;
    return { id, reason, through: !!probe?.reason && !reason, mustLeave: probe?.mustMove ?? false };
  });
  return { limit, next, planned: move(path) };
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
    summon: plan ? sirenSummonHint(game) : undefined,
    pounder: b.roomName && b.encounter ? readPounderRuntimeContext(game) : null,
    ...(plan?.positioned && { enemyTarget: plan.targetId, threats: monsterForecast(game) }),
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
          ...(prepared.positioned && { enemyTarget: target.id }),
          hint: prepared.positioned ? "红框为受击者 · 等待结算" : "等待怪物定位 · 可能无法攻击",
        },
      };
  }
  if (turn?.type !== "hero" || b.shuffleIntents.length) return { board: idle };
  const actorId = turn.actorId,
    actor = b.entities.find((e) => e.id === actorId)!;
  if (tab === "move") {
    const { limit, next, planned } = movementOptions(game, actor, path);
    const options = new Map(
      next.map(({ id, ...option }) => [
        id,
        { ...option, choose: option.reason ? undefined : () => setPath([...path, id]) },
      ]),
    );
    const area = (id: string): Pick =>
      options.get(id) ?? {
        reason: id === (path.at(-1) ?? actor.areaId) ? "当前路径起点或终点" : "与路径终点不相邻",
      };
    const board: BoardInput = {
      ...idle,
      confirmAfterZoom: true,
      hint: "沿亮框选路 · 金色箭头预览路线",
      moving: true,
      path: [actor.areaId, ...path],
      area,
      entity: (id) => area(b.entities.find((e) => e.id === id)!.areaId),
    };
    const projected =
      !planned.reason && path.length && turn.actions > 1 && !planned.mustMove
        ? heroTargetsAfterMove(game, campaignCommand(game, { type: "moveHero", actorId, path }))
        : undefined;
    return {
      board,
      move: planned,
      limit,
      projected,
      warnings: routeWarnings(game, path, actor.areaId),
    };
  }
  if (tab !== "skills" || !skill || turn.mustMove)
    return { board: { ...idle, hint: turn.mustMove ? "必须先移动离开当前区域" : idle.hint } };
  const skillId = skill.id;
  const targets = readPrintedTargets(skill);
  const max = targets.kind === "exact" ? targets.max : 1;
  const self = heroSkillUsesSelfTarget(skill);
  const build = (ids: string[], empty?: string) => skillCommand(actorId, skillId, max, ids, empty);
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
    const distance = battleAreaDistance(b.areas, actor.areaId, e.areaId);
    options.set(e.id, {
      reason,
      distance,
      selected,
      ...(max > 1 &&
        ids.length &&
        !selected &&
        !reason && { areaChoice: same ? ("add" as const) : ("replace" as const) }),
      ...(!selected && !reason && !self && { nextTargets: next }),
      ...(!chosen &&
        !reason &&
        !self && {
          preview: () => {
            const command = build(next);
            return command.type === "playHeroSkill" || command.type === "playHeroSkillTargets"
              ? heroSkillForecast(game, command)
              : [];
          },
        }),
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
  const emptyAreaIds = b.areas
    .filter((a) => !occupants.some((e) => e.areaId === a.id) && areas.get(a.id)?.choose)
    .map((a) => a.id);
  const canPickUnit = occupants.some((e) => options.get(e.id)?.choose);
  const canAdd =
    ids.length > 0 &&
    ids.length < max &&
    occupants.some(
      (e) =>
        !ids.includes(e.id) &&
        options.get(e.id)?.choose &&
        occupants.some((p) => ids.includes(p.id) && e.areaId === p.areaId),
    );
  const problem = blockedTargetHint(options, areas);
  const hint = aim.empty
    ? "空放至 " + aim.empty + " · 不作用于角色"
    : self
      ? "作用于自身"
      : chosen && !chosen.reason
        ? canAdd
          ? "可继续选择同区目标，或确认施放"
          : "已选定 · 确认后生效"
        : canPickUnit
          ? emptyAreaIds.length
            ? "点选亮框角色 · 空放请用下方菜单"
            : "点选亮框角色 · 确认后生效"
          : emptyAreaIds.length
            ? "没有可选角色，可对亮框空区使用"
            : "暂无目标 · 查看行动栏";
  const board: BoardInput = {
    ...idle,
    aiming: { skill, selection: aim, targets: chosen && !chosen.reason ? ids : [] },
    forecast:
      chosen &&
      !chosen.reason &&
      (chosen.command.type === "playHeroSkill" || chosen.command.type === "playHeroSkillTargets")
        ? heroSkillForecast(game, chosen.command)
        : [],
    confirmAfterZoom: true,
    hint,
    path: [],
    area: (id) => {
      const option = areas.get(id) ?? {};
      if (!emptyAreaIds.includes(id)) return option;
      // 有可选角色时空放只能从专用菜单进入，检查空区不会清空已选角色。
      if (canPickUnit && !aim.empty) return { reason: "空放请从行动栏选择，不会攻击角色" };
      return { ...option, emptyCast: true };
    },
    entity: (id) => options.get(id) ?? {},
  };
  return {
    board,
    skill: { chosen, options, areas, max, self, problem, emptyAreaIds, canPickUnit, canAdd },
  };
}

/** 汇总已校验的拒绝理由。只有真有合法落点时才引导玩家选空区。 */
export function blockedTargetHint(options: Map<string, Pick>, areas: Map<string, Pick>) {
  if ([...options.values(), ...areas.values()].some((o) => o.choose)) return;
  const reasons = [
    ...new Set([...options.values()].map((o) => o.reason).filter((r): r is string => !!r)),
  ];
  if (reasons.some((r) => r.includes("当前姿态没有点亮")))
    return "当前姿态不可用，换到卡面亮点所示姿态";
  if (
    reasons.some(
      (r) => (r.includes("Guard") && r.includes("优先")) || r.includes("有 Guard 的敌人"),
    )
  )
    return "需选中守护中的敌人，请检查它与行动者的距离";
  if (reasons.some((r) => r.includes("距离不是卡面印的射程")))
    return "没有符合射程的目标，指向角色查看距离和限制";
  return reasons[0] ?? "无合法目标，指向棋子查看限制";
}
