import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import type { completeDungeonHazard } from "../../../shared/dungeon/dungeon-exploration";
import { runBossHook } from "../../../core/bosses/hooks";
import { readDungeonBossThreatScript } from "../../../core/bosses/threat-script";
import { createRng } from "../../../shared/core/rng";
import { explorationDieSchema } from "../../../../../data/src/shared/exploration";
import die from "../../../../../data/normalized/corebox/exploration_die.json";

const explorationFaces = explorationDieSchema.parse(die).faces;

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
function sirenExplorationBlankMayReroll(d: DungeonState, rollId: string): boolean {
  if (!blankRerollThreatActive(d)) return false;
  const used = d.exploration?.sirenBlankRerolls ?? {};
  return used[rollId] !== true;
}

function rerollSirenExplorationBlankFace(state: GameState, rollId: string): ApplyResult {
  const d = state.dungeon;
  const exploration = d?.exploration;
  if (!d || !exploration?.rolls || !sirenExplorationBlankMayReroll(d, rollId)) {
    return { state, events: [] };
  }
  const rng = createRng(state.seed, d.cursor);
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

const refuseReroll = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});

export function resolveCoveExplorationReroll(
  state: GameState,
  d: DungeonState,
  optionId: string,
  complete: typeof completeDungeonHazard,
  resume: (result: ApplyResult) => ApplyResult,
): ApplyResult | undefined {
  if (!d.pending?.id.startsWith("siren-blank-reroll:")) return undefined;
  const rolls = d.exploration!.rolls!;
  const rollId = d.pending.id.split(":").slice(2).join(":");
  const roll = rolls.find((r) => r.id === rollId);
  if (!roll) return refuseReroll(state, "Songs in the Dark II 重掷状态无效");
  const activeDungeon = { ...d, pending: null };
  if (optionId === "accept") {
    return complete(
      state,
      activeDungeon,
      roll.id,
      "空白：不重掷，无事发生（Songs in the Dark II）",
    );
  }
  if (optionId !== "reroll") return refuseReroll(state, "选择不存在、已过期或无效");
  const rerolled = rerollSirenExplorationBlankFace({ ...state, dungeon: activeDungeon }, roll.id);
  if (!rerolled.events.length) return refuseReroll(state, "Songs in the Dark II 重掷不可用");
  const nextRoll = rerolled.state.dungeon!.exploration!.rolls!.find((r) => r.id === roll.id)!;
  if (nextRoll.face === "blank") {
    return complete(
      rerolled.state,
      rerolled.state.dungeon!,
      roll.id,
      "空白：重掷仍为空白，无事发生（Songs in the Dark II）",
    );
  }
  return resume({
    ...rerolled,
    events: [...rerolled.events],
  });
}

export function offerCoveExplorationReroll(
  state: GameState,
  dungeon: DungeonState,
  roll: { readonly id: string; readonly heroId: string },
): ApplyResult | undefined {
  if (!sirenExplorationBlankMayReroll(dungeon, roll.id)) return undefined;
  const pending = {
    id: `siren-blank-reroll:${dungeon.decision}:${roll.id}`,
    prompt: `${roll.heroId} · 空白面：可重掷一次（Songs in the Dark II）`,
    options: [
      { id: "reroll", label: "重掷探索骰" },
      { id: "accept", label: "不重掷，按空白结算" },
    ],
  };
  return {
    state: { ...state, dungeon: { ...dungeon, decision: dungeon.decision + 1, pending } },
    events: [{ type: "dungeonUpdated", message: "Songs in the Dark II：等待是否重掷空白探索骰" }],
    pendingChoice: pending,
  };
}
