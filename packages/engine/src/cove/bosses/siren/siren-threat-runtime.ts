import type { ApplyResult, GameState } from "../../../shared/core/command";
import { runBossHook } from "../../../core/bosses/hooks";
import { readDungeonBossThreatScript } from "../../../core/bosses/threat-passive-runtime";
import { changeDungeonLight, settleDungeonLight } from "../../../shared/dungeon/dungeon-light";
import { createRng } from "../../../shared/core/rng";
import { explorationDieSchema } from "../../../../../data/src/shared/exploration";
import die from "../../../../../data/normalized/corebox/exploration_die.json";
import type { DungeonState } from "../../../shared/dungeon/dungeon";

const explorationFaces = explorationDieSchema.parse(die).faces;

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

function blankRerollThreatActive(d: DungeonState): boolean {
  const script = readDungeonBossThreatScript(d);
  if (!script) return false;
  const passive = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  return passive.status === "ok" && passive.effect === "explorationBlankFaceRerollOnce";
}

/** Songs in the Dark II：探索骰空白面可重掷一次（每段走廊每骰一次）。 */
export function sirenExplorationBlankMayReroll(d: DungeonState, rollId: string): boolean {
  if (!blankRerollThreatActive(d)) return false;
  const used = d.exploration?.sirenBlankRerolls ?? {};
  return used[rollId] !== true;
}

export function rerollSirenExplorationBlankFace(state: GameState, rollId: string): ApplyResult {
  const d = state.dungeon;
  const exploration = d?.exploration;
  if (!d || !exploration?.rolls || !sirenExplorationBlankMayReroll(d, rollId)) {
    return { state, events: [] };
  }
  const rng = createRng(state.seed);
  for (let index = 0; index < d.cursor; index += 1) rng.next();
  const face = explorationFaces[Math.floor(rng.next() * explorationFaces.length)]!;
  const rolls = exploration.rolls.map((roll) =>
    roll.id === rollId ? { ...roll, face, resolved: false } : roll,
  );
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor: d.cursor + 1,
        exploration: {
          ...exploration,
          rolls,
          sirenBlankRerolls: { ...(exploration.sirenBlankRerolls ?? {}), [rollId]: true },
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `迫近威胁 · Songs in the Dark II：${rollId} 空白重掷 → ${face}`,
      },
    ],
  };
}
