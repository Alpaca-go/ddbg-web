import { createContext, useContext, type ReactNode } from "react";
import type { CampaignJournal } from "@ddbg/engine";

export type TabletopFormalUiApi = {
  readonly currentOwner?: string | undefined;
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
