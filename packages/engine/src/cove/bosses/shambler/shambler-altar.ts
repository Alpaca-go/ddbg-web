import { COVE_SHAMBLER_I_CONTENT } from "./shambler-i-content";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { SHAMBLER_I_SCRIPT_ID } from "./shambler-i-content";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { assertShamblerAltarGeometry, COVE_SHAMBLER_ROOM_TILE_ID } from "./shambler-altar-geometry";
import { coveMechanicsActive } from "../../mechanics";
import { finishTurn } from "../../../shared/dungeon/encounter";

const SHAMBLER_SCRIPTS = new Set([
  SHAMBLER_I_SCRIPT_ID,
  "boss:cove:shambler:2",
  "boss:cove:shambler:3",
]);

function resolveActiveShamblerScriptId(state: GameState): string | undefined {
  const encounter = resolveEncounterBossScriptId(state);
  if (encounter && SHAMBLER_SCRIPTS.has(encounter)) return encounter;
  const dungeonScript = state.dungeon?.activeBossThreatScriptId;
  if (dungeonScript && SHAMBLER_SCRIPTS.has(dungeonScript)) return dungeonScript;
  return undefined;
}

function shamblerAltarTileId(state: GameState): string | null {
  const tileId = state.dungeon?.roomCards?.active?.tileId;
  if (tileId === COVE_SHAMBLER_ROOM_TILE_ID) return tileId;
  if (state.dungeon?.position === COVE_SHAMBLER_I_CONTENT.roomId && tileId) return tileId;
  return tileId ?? null;
}

export function useShamblersAltar(
  state: GameState,
  actorId: string,
  tileSection: "C" | "I",
): ApplyResult {
  const altar = COVE_SHAMBLER_I_CONTENT.altar;
  const geometryHold = assertShamblerAltarGeometry();
  if (geometryHold) return rejectBattleCommand(state, geometryHold);
  if (!altar.triggerTileSections.includes(tileSection)) {
    return rejectBattleCommand(state, "Shambler's Altar：板块不在已核准 C/I 列表");
  }
  const tileId = shamblerAltarTileId(state);
  if (tileId !== COVE_SHAMBLER_ROOM_TILE_ID) {
    return rejectBattleCommand(
      state,
      "Shambler's Altar：须匹配 room_tile:cove:11（Shambler's Room 板块）",
    );
  }
  const battle = state.battle;
  if (!battle) {
    return rejectBattleCommand(
      state,
      "Shambler's Altar：地城房间阶段英雄板块站位与探索行动预算未接线（待确认；room:cove:11 FRONT p11）",
    );
  }

  const scriptId = resolveActiveShamblerScriptId(state);
  if (!scriptId) {
    return rejectBattleCommand(state, "Shambler's Altar：当前威胁不是 Shambler");
  }

  if (!coveMechanicsActive(state)) {
    return rejectBattleCommand(state, "Shambler's Altar：Cove 板块机制未启用");
  }

  const turn = battle.encounter?.turn;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  const area = battle.areas.find((a) => a.id === actor?.areaId);
  if (
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < altar.actionCost ||
    turn.mustMove ||
    !actor ||
    actor.side !== "hero" ||
    actor.dead ||
    actor.areaId !== tileSection ||
    !area?.shamblerAltar ||
    battle.pending ||
    battle.skillPrefix ||
    battle.shuffleIntents.length ||
    battle.shuffleContinuation
  ) {
    return rejectBattleCommand(
      state,
      `Shambler's Altar：须在当前英雄回合、花费 ${altar.actionCost} 行动并站立于已签几何 ${tileSection} 祭坛区`,
    );
  }

  const nextLight = Math.min(5, battle.light + altar.lightGain);
  const spentActions = turn.actions - altar.actionCost;
  const withLight: GameState = {
    ...state,
    battle: {
      ...battle,
      light: nextLight,
      encounter: {
        ...battle.encounter!,
        turn: { ...turn, actions: spentActions },
      },
    },
  };
  const events = [
    {
      type: "roomInteractionResolved" as const,
      actorId,
      message: `Shambler's Altar（${tileSection}）：战斗 Torch ${battle.light} → ${nextLight}，花费 ${altar.actionCost} 行动`,
    },
  ];
  if (spentActions > 0) {
    return { state: withLight, events };
  }
  return finishTurn(withLight, actorId, events);
}
