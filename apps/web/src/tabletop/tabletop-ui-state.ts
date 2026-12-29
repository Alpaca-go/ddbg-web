import type { TabletopUiState } from "./tabletop-types";

export function initialTabletopUi(): TabletopUiState {
  return {
    phase: "battle",
    demoPhaseOverride: null,
    engineBridge: { game: null, questSetupActive: false },
    activeHeroId: "hero-1",
    detailTargetId: null,
    detailTargetKind: "hero",
    selectedSkillId: null,
    selectedTargetId: null,
    bottomTab: "skills",
    mockDice: null,
    logOpen: false,
    atmosphereEnabled: true,
    usedSkillIds: [],
  };
}
