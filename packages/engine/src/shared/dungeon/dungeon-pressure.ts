import type { DungeonState } from "./dungeon";
import { settleDungeonStress } from "./dungeon-stress";
import { settleFreeTrinket } from "../trinkets/trinket-lifecycle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { continueDungeonExploration } from "./dungeon-exploration";
import { completeDungeonBacktrack } from "./dungeon-backtracking";
import { continueDungeonTrap, completeDungeonDarkRoom } from "./dungeon-room";
import { resolveCurioRows } from "./dungeon-curio-effects";
import { completeScoutAheadAction } from "../hamlet/hamlet-scout-ahead";
import { completeExperimentalVapoursAction } from "../hamlet/hamlet-experimental-vapours";
import { completeDarkRitualAction } from "../hamlet/hamlet-dark-ritual";
import { completeCoreHamletSkillAction } from "../hamlet/hamlet-core-skills";

/** 侦察支付压力后恢复；沿英雄数组顺序，完整牌堆与 RNG 游标属于本次地牢。 */
export function resolveDungeonPressure(
  state: GameState,
  options: { readonly settleOnly?: true } = {},
): ApplyResult {
  return settleDungeonStress(state, options.settleOnly ? undefined : resumePressureSource);
}

function syncResolveFields(heroes: DungeonState["heroes"]): DungeonState["heroes"] {
  return heroes.map((h) =>
    h.combat
      ? {
          ...h,
          combat: {
            ...h.combat,
            stress: h.stress,
            wounds: h.wounds!,
            dead: h.dead ?? false,
            resolveTested: h.resolveTested ?? false,
            resolveCardId: h.resolveCardId ?? null,
          },
        }
      : h,
  );
}

function resumePressureSource(state: GameState): ApplyResult {
  let d = state.dungeon!;
  const events: GameEvent[] = [];
  if (d.pressureSource === "freeTrinket" && d.freeTrinketResume) {
    const { freeTrinketResume: resume, pressureSource: _source, ...rest } = d;
    void _source;
    const continued = settleFreeTrinket({
      ...state,
      dungeon: {
        ...rest,
        phase: resume.phase,
        ...(resume.pressureSource ? { pressureSource: resume.pressureSource } : {}),
      },
    });
    return { ...continued, events: [...events, ...continued.events] };
  }
  if (d.pressureSource === "hamletScout") {
    return completeScoutAheadAction(state);
  }
  if (d.pressureSource === "hamletVapours") {
    return completeExperimentalVapoursAction(state);
  }
  if (d.pressureSource === "hamletDarkRitual") {
    return completeDarkRitualAction(state);
  }
  if (d.pressureSource === "hamletCoreSkill") {
    return completeCoreHamletSkillAction(state);
  }
  if (
    d.pressureSource === "curio" ||
    (d.pressureSource === "curioProvision" &&
      d.heroes.find((h) => h.id === d.curio?.active?.heroId)?.dead) ||
    (d.pressureSource === "curioRoom" &&
      d.heroes.find((h) => h.id === d.curio?.active?.heroId)?.dead)
  ) {
    const continued = resolveCurioRows({
      ...state,
      dungeon: { ...d, phase: "awaitingCurio", pending: null },
    });
    return { ...continued, events: [...events, ...continued.events] };
  }
  if (d.pressureSource === "room") {
    const roomState: GameState = { ...state, dungeon: { ...d, phase: "awaitingRoom" } };
    const continued =
      d.roomResolution?.kind === "dark"
        ? completeDungeonDarkRoom(roomState)
        : continueDungeonTrap(roomState);
    return { ...continued, events: [...events, ...continued.events] };
  }
  if (d.pressureSource === "hamletThreat") {
    d = {
      ...d,
      phase: d.heroes.some((h) => h.dead) ? "awaitingReplacement" : "inHamlet",
      pending: null,
      ...(d.heroes.some((h) => h.dead) ? { replacementResume: "hamletThreat" as const } : {}),
    };
    return { state: { ...state, dungeon: d }, events };
  }
  if (d.heroes.some((h) => h.dead)) {
    d = {
      ...d,
      phase: "awaitingReplacement",
      scoutBonus: false,
      ...(d.pressureSource === "dungeonEntry"
        ? { pending: null, heroes: syncResolveFields(d.heroes) }
        : {}),
      replacementResume:
        d.pressureSource === "backtracking"
          ? "backtracking"
          : d.pressureSource === "exploration"
            ? "exploration"
            : d.pressureSource === "curioProvision" || d.pressureSource === "curioRoom"
              ? "curio"
              : d.pressureSource === "provision" || d.pressureSource === "dungeonEntry"
                ? "ready"
                : "scout",
    };
    events.push({
      type: "dungeonUpdated",
      message: "已记录心脏病；等待驿站替换接口，不追加侦察揭示，不推定战役失败",
    });
  } else if (d.pressureSource === "curioProvision") {
    d = { ...d, phase: "awaitingCurio", pending: null };
    events.push({
      type: "dungeonUpdated",
      message: "Curio行间补给意志检定完成；原牌保留，不重复补给或已完成行",
    });
  } else if (d.pressureSource === "curioRoom" && d.curio?.active?.roomId === d.position) {
    d = { ...d, phase: "awaitingCurio", pending: null };
    events.push({
      type: "dungeonUpdated",
      message: "房间Curio交互前意志检定完成；不重抽、不重复交互被动",
    });
  } else if (d.pressureSource === "provision" || d.pressureSource === "dungeonEntry") {
    // 入场尚未选择路线。若村庄的 Scout Ahead 已生成选择，保留原决定编号和候选。
    const entry = d.pressureSource === "dungeonEntry";
    const reveal = entry && d.pending?.id.startsWith("dungeon-scout-ahead:") ? d.pending : null;
    d = {
      ...d,
      phase: reveal ? "awaitingScoutAhead" : "ready",
      pressureSource: "provision",
      pending: reveal,
      heroes: syncResolveFields(d.heroes),
    };
    events.push({
      type: "dungeonUpdated",
      message: entry
        ? reveal
          ? "入场意志检定完成，继续选择侦察房间"
          : "入场意志检定完成，可以开始探索"
        : "补给的意志检定完成；不重复消耗补给或触发侦察",
    });
    if (reveal) return { state: { ...state, dungeon: d }, events, pendingChoice: reveal };
  } else if (d.pressureSource === "backtracking") {
    const completed = completeDungeonBacktrack({ ...state, dungeon: d });
    return { ...completed, events: [...events, ...completed.events] };
  } else if (d.pressureSource === "exploration") {
    d = { ...d, phase: "awaitingHazards", pending: null };
    events.push({ type: "dungeonUpdated", message: "意志检定完成，续接剩余探索骰；不触发侦察" });
    return continueDungeonExploration({ state: { ...state, dungeon: d }, events });
  } else {
    const nearby = d.layout.edges.flatMap(([a, b]) =>
      a === d.position ? [b] : b === d.position ? [a] : [],
    );
    d = {
      ...d,
      phase: "ready",
      scoutBonus: true,
      rooms: d.rooms.map((r) => (nearby.includes(r.id) ? { ...r, revealed: true } : r)),
    };
    events.push({ type: "dungeonUpdated", message: "意志检定完成，续接侦察揭示；下次探索减骰" });
  }
  return { state: { ...state, dungeon: d }, events };
}
