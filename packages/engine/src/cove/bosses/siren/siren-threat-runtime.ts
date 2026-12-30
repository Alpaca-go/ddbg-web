import type { ApplyResult, GameState } from "../../../shared/core/command";
import { runBossHook } from "../../../core/bosses/hooks";
import { readDungeonBossThreatScript } from "../../../core/bosses/threat-script";
import { changeDungeonLight, settleDungeonLight } from "../../../shared/dungeon/dungeon-light";

export function scoutTorchDropOnScoutFromBossThreat(
  script: Parameters<typeof runBossHook>[0],
): number {
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (passive.status !== "ok" || passive.effect !== "scoutTorchDropOnScout") return 0;
  return passive.torchDrop;
}

export function applySirenScoutTorchDrop(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (!d) return { state, events: [] };
  const script = readDungeonBossThreatScript(d);
  if (!script) return { state, events: [] };
  const drop = scoutTorchDropOnScoutFromBossThreat(script);
  if (drop <= 0 || !d.explorationSetup) return { state, events: [] };
  const before = d.explorationSetup.light;
  const nextLight = Math.max(0, before - drop);
  if (nextLight === before) return { state, events: [] };
  const changed = settleDungeonLight(
    changeDungeonLight({ ...state, dungeon: { ...d, pressureSource: "provision" } }, nextLight),
  );
  return {
    ...changed,
    events: [
      ...changed.events,
      {
        type: "dungeonUpdated",
        message: `迫近威胁 · Songs in the Dark：侦察 Torch ${before} → ${nextLight}（${script.displayName}）`,
      },
    ],
  };
}
