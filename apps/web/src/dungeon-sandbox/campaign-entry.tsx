import { DiceTray } from "../dice/dice-tray";
import { useEffect, useState } from "react";
import { AppErrorBoundary } from "../shared/error-boundary";
import { CampaignSaveControls } from "./save/campaign-save-controls";
import { watchAutosaves } from "./save/automatic-save";
import { CampaignRecovery } from "./save/campaign-recovery";
import { useDungeonStore } from "./store";

export { QuestExpedition } from "./quest-setup/quest-expedition";
export { restoreQuest } from "./save/quest-save-runtime";

/** 出征和读档共用此入口。版图脚本尚未到达时，战役和存档操作已可用。 */
export function CampaignSession({ sandbox = false }: { sandbox?: boolean }) {
  const session = useDungeonStore((s) => s.session);
  const rolling = useDungeonStore((s) => !!s.beforeRoll && !s.beforeRoll.game.battle);
  useEffect(() => (sandbox ? undefined : watchAutosaves()), [sandbox, session]);
  const [board, setBoard] = useState<typeof import("./dungeon-sandbox") | "failed" | null>(null);
  const [savingSession, setSavingSession] = useState<number>();
  useEffect(() => {
    let active = true;
    void import("./dungeon-sandbox").then(
      (module) => {
        if (active) setBoard(module);
      },
      () => {
        if (active) setBoard("failed");
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return (
    <AppErrorBoundary
      key={session}
      fallback={
        <main className="shell">
          <CampaignRecovery view="地牢" />
          <CampaignSaveControls />
        </main>
      }
    >
      {board && board !== "failed" && savingSession !== session ? (
        <>
          <div style={{ display: "contents" }} inert={rolling}>
            <board.DungeonSandbox formal />
          </div>
          <DiceTray key={session} />
        </>
      ) : (
        <main className="shell">
          {board === "failed" ? (
            <CampaignRecovery view="地牢" />
          ) : (
            <p aria-live="polite">
              {board ? "版图已就绪，完成存档操作后继续。" : "正在加载地牢版图…"}
            </p>
          )}
          {/* 保留正在编辑的名称、预览版本和覆盖确认，关闭后再交给版图内的存档栏。 */}
          <CampaignSaveControls onSaving={(busy) => setSavingSession(busy ? session : undefined)} />
        </main>
      )}
    </AppErrorBoundary>
  );
}
