import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { PROVISION_LABELS } from "../../shared/trinkets/loot";
import type { finishQuestProvisionFlow as resumeAfterFlip } from "../../shared/dungeon/dungeon-starting-provisions";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./quest-active";

/** Potion 瓶形语义 dfb88662b8；face 仍以引擎 potion 键表示。 */
export function beginCovePurifyProvisionFlip(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    d.phase !== "awaitingProvisions" ||
    !covePackSelected(d.contentPacks) ||
    !coveQuestActive(d, "quest:cove:p005") ||
    !d.covePurifyProvisionFlip ||
    d.pending ||
    !d.explorationSetup
  )
    return rejectBattleCommand(state, "Cove 补给翻 Potion 待选无效");
  const provisions = d.explorationSetup.provisions;
  const options = [
    ...provisions.map((p) => ({
      id: `flip:${p.id}`,
      label: `将 ${p.id}（${PROVISION_LABELS[p.face]}）翻为 Potion`,
    })),
    { id: "done", label: "完成翻转，开始探索" },
  ];
  const pending = {
    id: `cove-provision-flip:${d.decision}`,
    prompt: "Purify the Eldritch Signs：可将任意补给翻为 Potion",
    options,
  };
  return {
    state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
    events: [
      {
        type: "dungeonUpdated",
        message: "任务开始：选择要翻为 Potion 的补给，或完成翻转",
      },
    ],
    pendingChoice: pending,
  };
}

export function chooseCovePurifyProvisionFlip(
  finishQuestProvisionFlow: typeof resumeAfterFlip,
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    !d.pending ||
    d.pending.id !== choiceId ||
    !d.pending.id.startsWith("cove-provision-flip:") ||
    !d.explorationSetup
  )
    return rejectBattleCommand(state, "补给翻转选择已过期");
  if (optionId === "done") {
    const { covePurifyProvisionFlip: _flip, ...dungeon } = d;
    void _flip;
    const cleared = {
      ...state,
      dungeon: { ...dungeon, pending: null },
    };
    return finishQuestProvisionFlow(cleared, [
      {
        type: "dungeonUpdated",
        message: "Purify：补给翻转结束，进入探索",
      },
    ]);
  }
  if (!optionId.startsWith("flip:")) return rejectBattleCommand(state, "无效的翻转选项");
  const id = optionId.slice(5);
  const provisions = d.explorationSetup.provisions.map((p) =>
    p.id === id ? { ...p, face: "potion" as const } : p,
  );
  if (!provisions.some((p) => p.id === id)) return rejectBattleCommand(state, "补给不存在");
  const nextDungeon = {
    ...d,
    explorationSetup: { ...d.explorationSetup, provisions },
    pending: null as null,
    decision: d.decision + 1,
  };
  const next = { ...state, dungeon: nextDungeon };
  return beginCovePurifyProvisionFlip(next);
}
