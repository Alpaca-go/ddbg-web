import {
  ensureCampaignBossScriptsRegistered,
  type createQuestRecoveryCopy,
  prepareCompactQuestSave,
  type GameState,
  type Command,
  type QuestStart,
} from "@ddbg/engine";
import { useDungeonStore } from "../store";
import type { LoadOptions, SaveTarget } from "./save-mark";
import { runReplay } from "./replay-client";
import { slotInfo } from "./save-summary";

export async function loadCampaignHistory(report: (completed: number, total: number) => void) {
  const { questStart, commands, game } = useDungeonStore.getState();
  if (!questStart) throw new Error("当前不是可回放的战役。");
  const reply = await runReplay(
    { kind: "history", input: prepareCompactQuestSave(questStart, commands, game) },
    ({ completed, total }) => report(completed, total),
  );
  if (reply.kind !== "history" || useDungeonStore.getState().game !== game)
    throw new Error("战役进度已变化，请重新加载记录。");
  return reply.history;
}

export async function saveQuest(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
  copy?: Parameters<typeof createQuestRecoveryCopy>[2],
) {
  const reply = await runReplay({
    kind: "save",
    ...(copy ? { copy } : {}),
    input: prepareCompactQuestSave(start, commands, game),
  });
  if (reply.kind !== "save") throw new Error("存档返回类型不匹配");
  return reply.save;
}

export async function restoreQuest(
  json: string,
  source: SaveTarget,
  {
    expectedGame,
    beforeRestore,
    origin,
    progress,
  }: LoadOptions & {
    expectedGame?: GameState;
    beforeRestore?: () => void;
  } = {},
) {
  const { game, commands, questStart, restoreTask, plan } = useDungeonStore.getState();
  const changed = "读取期间进度已变化，请再次读取存档";
  if (expectedGame ? game !== expectedGame : questStart !== null) throw new Error(changed);
  const reply = await runReplay({ kind: "load", json }, progress);
  if (reply.kind !== "load") throw new Error("读档返回类型不匹配");
  const current = useDungeonStore.getState();
  if (
    current.game !== game ||
    current.commands !== commands ||
    current.questStart !== questStart ||
    current.plan !== plan
  )
    throw new Error(changed);
  if (questStart && (source === "quick" || source === "file")) {
    const loaded = reply.loaded;
    const step = loaded.commands.length;
    const { act, quest } = slotInfo(loaded.game, loaded.start, step).summary;
    const name = source === "quick" ? "快捷档" : "存档文件";
    if (
      !window.confirm(
        `读取${name} · 种子 ${loaded.start.seed} · ${act} · ${quest} · 第 ${step} 步\n读取存档会替换当前未保存的进度，确定继续吗？`,
      )
    )
      return false;
  }
  // Worker 的脚本注册表与页面隔离。只按验证后的战役恢复本线程的 Boss 逻辑和展示名。
  const dungeon = reply.loaded.game.dungeon;
  ensureCampaignBossScriptsRegistered(dungeon?.contentPacks, dungeon);
  beforeRestore?.();
  restoreTask(reply.loaded, source, origin);
  return true;
}
