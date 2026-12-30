import { applyPackHeroSpeedModifiers, checkPackAreaEntryAllowed } from "../core/pack-hooks";
import { speedTrinketReaction } from "../trinkets/trinket-reactions";
import { rejectBattleCommand } from "./battle";
import type { ApplyResult, GameState } from "../core/command";
import {
  finishTurn,
  removeCasualties,
  endAfterCasualties,
  newlyDefeatedIds,
} from "../dungeon/encounter";
import { finishTurnWithTemplarsSpikes } from "../../core/bosses/templars/templars-spikes";
import { resolveBattlePressure } from "../core/pressure";
import { triggerBattlePassive } from "./battle-passive";
import { canDisplaceSmallForHeroEntry, isSmallMonster } from "./battle-small";
import { clearAncestorConditions } from "../../core/rooms/ruins-07-tomb-of-ancestor-battle";
import { applyHeroAreaEntryEffects } from "./battle-hero-area-entry";
import { templarsProductionCombatActive } from "../../core/bosses/templars/templars-i-deploy";

export type MoveHeroCommand = {
  readonly type: "moveHero";
  readonly actorId: string;
  /** 玩家明确选择的路径，不含起点；每项是相邻区域。 */
  readonly path: readonly string[];
};

export type HeroMovedEvent = {
  readonly type: "heroMoved";
  readonly actorId: string;
  readonly from: string;
  readonly to: string;
  readonly path: readonly string[];
  readonly mustMove: boolean;
  readonly message: string;
};

/** 官方 Move：只改区域，不改姿态，不消费 RNG。 */
export function moveHero(
  state: GameState,
  command: MoveHeroCommand,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  const battle = state.battle;
  const turn = battle?.encounter?.turn;
  const actor = battle?.entities.find((entity) => entity.id === command.actorId);
  if (
    !battle ||
    !actor ||
    actor.side !== "hero" ||
    actor.dead ||
    turn?.type !== "hero" ||
    turn.actorId !== actor.id ||
    turn.actions <= 0
  )
    return rejectBattleCommand(state, "当前不是这名存活英雄的行动回合");
  const stat = battle.heroStats?.find((entry) => entry.id === actor.heroStatId);
  if (
    stat?.attributesVerified !== true ||
    stat.name !== actor.hero ||
    stat.life !== actor.life ||
    !Number.isSafeInteger(stat.speed) ||
    stat.speed! < 0
  )
    return rejectBattleCommand(state, "移动需要关联已核实 Speed 的英雄属性面");
  if (
    !Array.isArray(command.path) ||
    (!command.path.length && !battle.trinketRuntime) ||
    command.path.length > heroMovePathLimit(state, actor.id)
  )
    return rejectBattleCommand(state, "移动路径无效或超过所有可用速度修正");
  const speed =
    mode === "validate"
      ? heroMovePathLimit(state, actor.id)
      : applyPackHeroSpeedModifiers(
          state,
          actor,
          speedTrinketReaction(battle, actor.id, stat.speed!),
        );
  if (
    !Array.isArray(command.path) ||
    (command.path.length === 0 && !battle.trinketRuntime) ||
    command.path.length > speed
  )
    return rejectBattleCommand(state, "移动路径步数不得超过本次 Speed");
  let from = actor.areaId;
  for (const id of command.path) {
    if (!battle.areas.find((area) => area.id === from)?.adjacent.includes(id))
      return rejectBattleCommand(state, "移动路径必须逐步相邻，不可穿墙或跨断图");
    const entryCheck = checkPackAreaEntryAllowed(battle.entities, actor, id);
    if (!entryCheck.allowed) return rejectBattleCommand(state, entryCheck.reason);
    from = id;
  }
  if (turn.mustMove && from === actor.areaId)
    return rejectBattleCommand(state, "必须移动离开无空间区域");
  const area = battle.areas.find((entry) => entry.id === from)!;
  if (!Number.isSafeInteger(area.capacity) || area.capacity! < 0)
    return rejectBattleCommand(state, "落点缺少已核实容量");
  const others = battle.entities.filter(
    (entity) => !entity.dead && entity.id !== actor.id && entity.areaId === from,
  );
  if (
    others.some(
      (entity) => entity.side === "monster" && entity.stanceSlots !== 1 && entity.stanceSlots !== 2,
    )
  )
    return rejectBattleCommand(state, "落点怪物缺少已核实占格数");
  const occupied = others.reduce(
    (sum, entity) => sum + (entity.side === "hero" ? 1 : entity.stanceSlots!),
    0,
  );
  const mustMove = occupied + 1 > area.capacity! && !others.some((e) => isSmallMonster(battle, e));
  if (turn.actions === 1 && occupied + 1 > area.capacity!) {
    if (mustMove) return rejectBattleCommand(state, "最后行动不能停在无空间区域");
    if (!canDisplaceSmallForHeroEntry(battle, actor.id, from))
      return rejectBattleCommand(state, "Small 没有合法相邻去处；不能在最后行动进入该区域");
  }
  const events: HeroMovedEvent[] = [
    {
      type: "heroMoved",
      actorId: actor.id,
      from: actor.areaId,
      to: from,
      path: [...command.path],
      mustMove,
      message: mustMove ? "消耗移动行动，下一行动必须离开无空间区域" : "消耗移动行动，只改变区域",
    },
  ];
  if (mode === "validate") return { state, events };
  let next: GameState = {
    ...state,
    battle: {
      ...battle,
      entities: clearAncestorConditions(
        battle.areas,
        battle.entities.map((entity) =>
          entity.id === actor.id ? { ...entity, areaId: from } : entity,
        ),
      ),
      encounter: { ...battle.encounter!, turn: { ...turn, actions: turn.actions - 1, mustMove } },
    },
  };
  const passive = triggerBattlePassive(next.battle!, state.seed, [actor.id], "moveAction");
  if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
  next = { ...next, battle: passive.battle };
  const teleporter = applyHeroAreaEntryEffects(next, actor.id, command.path, [
    ...events,
    ...passive.events,
  ]);
  if (teleporter.events.some((e) => e.type === "commandRefused")) return teleporter;
  const pressure = resolveBattlePressure(teleporter);
  if (pressure.events.some((e) => e.type === "commandRefused")) return pressure;
  let removed = removeCasualties(
    pressure,
    newlyDefeatedIds(battle, pressure.state.battle!.entities),
  );
  const heroAfterMove = removed.state.battle!.entities.find((e) => e.id === actor.id)!;
  const destArea = removed.state.battle!.areas.find((a) => a.id === heroAfterMove.areaId);
  /** Templars 房内移动结束停在尖刺区时结算（与 shuffle 进入并列；沙盒图虽有同名格也不误伤）。 */
  if (
    templarsProductionCombatActive(removed.state) &&
    !heroAfterMove.dead &&
    command.path.length > 0 &&
    destArea?.templarsSpikes === true
  ) {
    const spikes = finishTurnWithTemplarsSpikes(
      removed.state,
      actor.id,
      removed.events,
      command.path.join(">"),
    );
    if (spikes) {
      if (
        spikes.events.some((e) => e.type === "commandRefused") ||
        spikes.state.battle!.encounter?.turn.type === "halted" ||
        spikes.state.battle!.encounter?.turn.type === "finished"
      )
        return spikes;
      removed = { state: spikes.state, events: spikes.events };
    }
  }
  const ended = endAfterCasualties(removed);
  return (
    ended ??
    (turn.actions === 1 || removed.state.battle!.entities.find((e) => e.id === actor.id)!.dead
      ? finishTurn(removed.state, actor.id, removed.events, false)
      : removed)
  );
}

/** UI只展示潜在路径上限；是否使用Speed Stone仍由PendingChoice决定。 */
export function heroMovePathLimit(state: GameState, actorId: string): number {
  const b = state.battle,
    actor = b?.entities.find((e) => e.id === actorId),
    stat = b?.heroStats?.find((s) => s.id === actor?.heroStatId);
  if (!b || !actor || !Number.isSafeInteger(stat?.speed)) return 0;
  return applyPackHeroSpeedModifiers(
    state,
    actor,
    stat!.speed! +
      Number(
        !!b.trinkets?.held.some(
          (h) => h.heroId === actorId && h.cardId === "trinket:p010" && h.face === "upright",
        ) && !b.usedTrinketIds?.includes("trinket:p010"),
      ),
  );
}
