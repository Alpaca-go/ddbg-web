import type { Command, GameState } from "@ddbg/engine";

// 实际派发和试选使用相同的战役选项，试选不进入存档日志。
export function campaignCommand<T extends Command>(game: GameState, command: T): T {
  return {
    ...command,
    allTrinkets: true,
    inventoryOverflow: true,
    ...(command.type === "startBattle" && game.dungeon?.contentPacks?.includes("cove")
      ? { coveShanties: "stance-tie" as const }
      : {}),
    ...(!game.battle?.pending &&
    !game.dungeon?.pending &&
    !game.trinketChoice &&
    !game.inventoryOverflowHold
      ? { chainCrowding: true as const }
      : {}),
    ...(game.dungeon?.shriekerProvisionSkipRolls ||
    ((game.dungeon?.wealdHigherBosses ||
      (command.type === "establishImminentThreat" && command.wealdHigherBosses)) &&
      !game.dungeon?.pending &&
      !game.battle?.pending &&
      !game.trinketChoice &&
      !game.inventoryOverflowHold)
      ? { shriekerProvisionSkipRolls: true as const }
      : {}),
    ...(command.type === "restDungeon" && game.dungeon?.rest?.questId === "quest:weald:p008"
      ? { printedRestBudget: true as const }
      : {}),
    ...(command.type === "prepareDungeonBattle" &&
    game.dungeon?.bossExpeditionRegion === "warrens" &&
    game.dungeon?.questDistribution?.questId === "quest:p019"
      ? { warrensBossTwoStep: true as const }
      : {}),
    ...(command.type === "resolveChoice" ? { bossEdgeRooms: true } : {}),
  };
}
