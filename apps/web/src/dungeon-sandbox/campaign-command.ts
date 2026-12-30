import {
  hasUnfinishedObjectiveHere,
  protectingCurioRoll,
  type Command,
  type GameState,
} from "@ddbg/engine";

// 实际派发和试选使用相同的战役选项，试选不进入存档日志。
export function campaignCommand<T extends Command>(game: GameState, command: T): T {
  return {
    ...command,
    allTrinkets: true,
    inventoryOverflow: true,
    ...(command.type === "rollDungeonProvisions" &&
    game.dungeon?.phase === "awaitingProvisions" &&
    game.dungeon.contentPacks?.includes("cove") &&
    game.dungeon.questDistribution?.questId === "quest:cove:p005" &&
    !game.dungeon.covePurifyProvisionFlip
      ? { covePurifyProvisionFlip: true as const }
      : {}),
    ...(command.type === "resolveChoice" &&
    protectingCurioRoll(game.dungeon, command.choiceId, command.optionId)
      ? { keepDrawnCurio: true as const }
      : {}),
    ...(command.type === "joinPreparedReplacements" && hasUnfinishedObjectiveHere(game.dungeon)
      ? { resumeObjective: true as const }
      : {}),
    ...(command.type === "prepareDungeonMonsters" &&
    game.dungeon?.contentPacks?.includes("cove") &&
    game.dungeon.curioRoom?.stage === "guarded"
      ? { printedCurioGuard: true as const }
      : {}),
    ...(command.type === "offerNextQuest" &&
    game.dungeon?.initialQuestDrawMode &&
    game.dungeon.contentPacks?.length === 1 &&
    !game.dungeon.completedRegularQuests
      ? { trackCompletedQuests: true as const }
      : {}),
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
