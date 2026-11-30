import { COVE_SHAMBLER_I_CONTENT } from "./shambler-i-content";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { SHAMBLER_I_SCRIPT_ID } from "./shambler-i-content";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { changeDungeonLight } from "../../../shared/dungeon/dungeon-light";

const SHAMBLER_SCRIPTS = new Set([
  SHAMBLER_I_SCRIPT_ID,
  "boss:cove:shambler:2",
  "boss:cove:shambler:3",
]);

export function useShamblersAltar(
  state: GameState,
  actorId: string,
  tileSection: "C" | "I",
): ApplyResult {
  const altar = COVE_SHAMBLER_I_CONTENT.altar;
  if (!altar.triggerTileSections.includes(tileSection)) {
    return rejectBattleCommand(state, "Shambler's Altar：板块不在已核准 C/I 列表");
  }
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !SHAMBLER_SCRIPTS.has(scriptId)) {
    return rejectBattleCommand(state, "Shambler's Altar：当前威胁不是 Shambler");
  }
  const d = state.dungeon;
  const battle = state.battle;
  const hero = battle
    ? battle.entities.find((entity) => entity.id === actorId)
    : d?.heroes.find((entry) => entry.id === actorId);
  if (!hero || hero.dead) {
    return rejectBattleCommand(state, "Shambler's Altar：需要存活英雄");
  }
  if (d?.rooms.some((room) => room.id === COVE_SHAMBLER_I_CONTENT.roomId) && d.position) {
    const here = d.rooms.find((room) => room.id === d.position);
    if (here?.id !== COVE_SHAMBLER_I_CONTENT.roomId && !battle) {
      return rejectBattleCommand(state, "Shambler's Altar：须在 Shambler's Room");
    }
  }

  if (battle) {
    const nextLight = Math.min(5, battle.light + altar.lightGain);
    return {
      state: {
        ...state,
        battle: { ...battle, light: nextLight },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `Shambler's Altar（${tileSection}）：战斗 Torch ${battle.light} → ${nextLight}`,
        },
      ],
    };
  }

  if (!d?.explorationSetup) {
    return rejectBattleCommand(state, "Shambler's Altar：地城光照未配置");
  }
  const nextLight = Math.min(5, d.explorationSetup.light + altar.lightGain);
  const changed = changeDungeonLight(
    {
      ...state,
      dungeon: {
        ...d,
        explorationSetup: { ...d.explorationSetup, light: nextLight },
      },
    },
    nextLight,
  );
  return {
    ...changed,
    events: [
      ...changed.events,
      {
        type: "dungeonUpdated",
        message: `Shambler's Altar（${tileSection}）：地城 Torch +${altar.lightGain}`,
      },
    ],
  };
}
