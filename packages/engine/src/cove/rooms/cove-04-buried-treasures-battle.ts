import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import trinketFile from "../../../../data/normalized/corebox/trinket.json";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import { drawTrinketAtLevel } from "../../shared/trinkets/trinket-acquisition";
import { openBattleTrinketChoice } from "../../shared/battle/battle-trinket";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { finishTurn } from "../../shared/dungeon/encounter";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";
import { coveAreaEmptyOfMonsters, coveHeroInteractProblem } from "./room-interact";

const trinketCatalog = () => normalizedTrinketFileSchema.parse(trinketFile).cards;

function unearthEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "unearth" }> | undefined {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "unearth" ? e : undefined;
}

export function coveUnearth(
  state: GameState,
  actorId: string,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  if (!coveRoomEffectActive(state, "unearth"))
    return rejectBattleCommand(state, "当前房间无 Unearth 效果");
  const effect = unearthEffect(state);
  if (!effect) return rejectBattleCommand(state, "缺少 Unearth 效果数据");
  const b = state.battle!;
  const actor = b.entities.find((e) => e.id === actorId);
  const area = b.areas.find((a) => a.id === actor?.areaId);
  if (!area?.coveUnearth) return rejectBattleCommand(state, "Unearth：须站在已标记区域");
  const problem = coveHeroInteractProblem(state, actorId, () => true, 1);
  if (problem) return rejectBattleCommand(state, problem);
  if (!coveAreaEmptyOfMonsters(state, actor!.areaId))
    return rejectBattleCommand(state, "Unearth：区域内不能有存活怪物");
  const shovelIndex = b.provisions?.findIndex((p) => p.face === "tool") ?? -1;
  if (shovelIndex < 0) return rejectBattleCommand(state, "Unearth：需要一枚铲子（tool）补给");
  if (!b.trinkets) return rejectBattleCommand(state, "缺少与地牢等级匹配的饰品牌池");
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "需要英雄回合");
  if (mode === "validate") return { state, events: [] };
  const provisions = b.provisions!.filter((_, i) => i !== shovelIndex);
  let paid: ApplyResult = { state, events: [] };
  if (effect.searchStress > 0) {
    const passive = triggerBattlePassive(b, state.seed, [actorId], { type: "stress", amount: 1 });
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    paid = resolveBattlePressure({
      state: { ...state, battle: passive.battle },
      events: passive.events,
    });
    if (paid.events.some((e) => e.type === "commandRefused"))
      return rejectBattleCommand(state, "Unearth 压力结算失败");
  }
  const level = state.dungeon?.explorationSetup?.dungeonLevel ?? 1;
  const live = paid.state.battle!;
  const drawn = drawTrinketAtLevel(
    live.trinkets!,
    live.entities
      .filter((e) => e.side === "hero")
      .map((h) => ({ id: h.id, dead: h.dead, level: h.heroLevel ?? 1 })),
    actorId,
    level as 1 | 2 | 3,
    paid.state.seed,
    live.rngCursor,
    trinketCatalog(),
  );
  if (drawn.status === "refused") return rejectBattleCommand(state, drawn.reason);
  const next = {
    ...paid.state,
    battle: {
      ...live,
      provisions,
      trinkets: drawn.pool,
      rngCursor: drawn.cursor,
      encounter: { ...live.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
    },
  };
  const opened = openBattleTrinketChoice(next, actorId, "Unearth：抽 1 张饰品", [
    ...paid.events,
    {
      type: "roomInteractionResolved",
      actorId,
      message: "Unearth：花费 1 行动与 1 把铲子抽饰品",
    },
  ]);
  if (opened.pendingChoice) return opened;
  return turn.actions - 1 <= 0 ? finishTurn(opened.state, actorId, opened.events) : opened;
}
