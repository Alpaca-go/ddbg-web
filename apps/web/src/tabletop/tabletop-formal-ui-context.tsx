import { createContext, useContext, type ReactNode } from "react";
import type { CampaignJournal, GameEvent } from "@ddbg/engine";

export type TabletopFormalUiApi = {
  readonly eventLog?: readonly GameEvent[];
  readonly motionOff?: boolean;
  readonly feedback?: import("./sections/battle-record").BattleFeedback | undefined;
  readonly roundOrder?: boolean;
  readonly turnReview?: boolean;
  readonly undoAction?: (() => void) | undefined;
  readonly showPartyHints?: (hints: ReadonlyMap<string, string>) => void;
  readonly partyClick?: { current: ((id: string) => boolean) | null };
  readonly seats?: readonly string[];
  readonly autoDraw?: boolean;
  readonly safeStart?: boolean;
  readonly decisionActor?: string | undefined;
  readonly owners?: ReadonlyMap<string, string | undefined> | undefined;
  readonly currentOwner?: string | undefined;
  readonly lastBattle?: CampaignJournal["last"];
  readonly quests?: CampaignJournal["quests"];
  readonly conditions?: CampaignJournal["conditions"];
  readonly battleActionHost: HTMLDivElement | null;
  readonly selectBattleEntity: (side: "hero" | "monster", entityId: string) => void;
  readonly selectQuest?: (questId: string) => void;
  readonly selectRoomCard: (roomCardId: string) => void;
  readonly selectRoomNode: (roomNodeId: string) => void;
};

const TabletopFormalUiContext = createContext<TabletopFormalUiApi | null>(null);

export function TabletopFormalUiProvider({
  value,
  children,
}: {
  readonly value: TabletopFormalUiApi;
  readonly children: ReactNode;
}) {
  return (
    <TabletopFormalUiContext.Provider value={value}>{children}</TabletopFormalUiContext.Provider>
  );
}

export function useTabletopFormalUi(): TabletopFormalUiApi | null {
  return useContext(TabletopFormalUiContext);
}
