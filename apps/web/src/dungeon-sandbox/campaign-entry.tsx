import { lazy, Suspense, useEffect } from "react";
import { AppErrorBoundary } from "../shared/error-boundary";
import { CampaignSaveControls } from "./save/campaign-save-controls";
import { watchAutosaves } from "./save/automatic-save";
import { CampaignRecovery } from "./save/campaign-recovery";
import { useDungeonStore } from "./store";

export { QuestExpedition } from "./quest-setup/quest-expedition";
export { restoreQuest } from "./save/quest-save-runtime";

const DungeonSandbox = lazy(() =>
  import("./dungeon-sandbox").then(({ DungeonSandbox }) => ({ default: DungeonSandbox })),
);

/** 出征和读档共用此入口。版图脚本尚未到达时，战役和存档操作已可用。 */
export function CampaignSession({ sandbox = false }: { sandbox?: boolean }) {
  const session = useDungeonStore((s) => s.session);
  useEffect(() => (sandbox ? undefined : watchAutosaves()), [sandbox, session]);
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
      <Suspense
        fallback={
          <main className="shell">
            <p aria-live="polite">正在加载地牢版图…</p>
            <CampaignSaveControls />
          </main>
        }
      >
        <DungeonSandbox formal />
      </Suspense>
    </AppErrorBoundary>
  );
}
