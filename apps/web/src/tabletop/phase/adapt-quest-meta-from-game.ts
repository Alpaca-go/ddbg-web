import type { GameState } from "@ddbg/engine";
import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { questXpProgressShort } from "../../shared/quest-objective-line";
import type { TabletopQuestMeta } from "../tabletop-types";

function formatDungeonLevel(level: number | undefined): string {
  if (level === 1) return "DL I";
  if (level === 2) return "DL II";
  if (level === 3) return "DL III";
  return level ? `DL ${level}` : "—";
}

export function formatLocationLabel(region: string | undefined): string {
  if (region === "ruins") return "遗迹";
  if (region === "weald") return "荒野";
  if (region === "cove") return "海湾";
  if (region === "warrens") return "兽窟";
  if (region === "darkest" || region === "darkestDungeon") return "最暗地牢";
  return "—";
}

/** 从引擎地牢状态投影顶栏/详情用任务元数据（缺字段用「—」，不编造数值）。 */
export function adaptQuestMetaFromGame(game: GameState): Partial<TabletopQuestMeta> | null {
  const d = game.dungeon;
  const questId = d?.questDistribution?.questId ?? d?.rest?.questId;
  if (!questId) return null;
  const quest = basicQuests.find((entry) => entry.id === questId);
  if (!quest) return null;

  const cleared = d?.rooms?.filter((room) => room.cleared).length ?? 0;
  const roomTotal = d?.rooms?.length ?? 0;
  const region =
    quest.id === "quest:p019"
      ? (d?.bossExpeditionRegion ?? quest.expeditionRegion)
      : quest.expeditionRegion;
  const effectiveLevel =
    quest.id === "quest:p019"
      ? (d?.explorationSetup?.dungeonLevel ?? d?.campaignLevel ?? quest.level)
      : quest.level;
  const actNumber = d?.darkest || d?.finalFormSequence ? 4 : d?.campaignLevel;
  return {
    questCardId: quest.id,
    questLabel: quest.name,
    locationLabel: formatLocationLabel(region),
    dungeonLevel: formatDungeonLevel(effectiveLevel),
    actLabel: actNumber ? `第 ${actNumber} 幕` : "—",
    xpProgress: questXpProgressShort(game),
    roomsCleared: cleared,
    roomTotal: roomTotal > 0 ? roomTotal : 0,
    layoutId: d?.layout?.id ?? "—",
    currentRoomCardId: d?.roomCards?.active?.cardId ?? "—",
  };
}
