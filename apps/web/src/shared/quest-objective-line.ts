import {
  isDeepHorrors,
  baitThemOutActive,
  type GameState,
  type CampaignJournal,
  isBossQuestId,
  dungeonExitRewards,
  REGULAR_QUESTS_PER_ACT_BEFORE_FACE_THE_THREAT as regularLimit,
} from "@ddbg/engine";
import {
  questPrintedXpCap,
  readBasicQuest,
} from "../../../../packages/data/src/shared/quests/basic-quests";

/** 任务目标进度文案（只读引擎与任务表，缺字段用「—」）。 */
export function questObjectiveProgressLine(game: GameState): string {
  const d = game.dungeon;
  if (!d) return "—";
  const quest = readBasicQuest(d.questDistribution);
  if (!quest) return "—";
  // 特殊任务的计数器来自当前战役，不以已清理的目标房代替样本、击杀或捐款。
  if (quest.xpKind === "gold") {
    const lairs = d.rooms.filter((r) => r.cleared && r.kind === "lair").length;
    if (!lairs) return `${quest.name} · 任务 XP 0 · 尚未清理巢穴，现在离开不捐献`;
    return `${quest.name} · 任务 XP 待捐献 · 已清理 ${lairs} 间巢穴 · 每捐 20 金得 1 XP`;
  }
  const counter = (label: string, count = 0, perXp = 1) =>
    `${quest.name} · 任务 XP ${Math.min(3, Math.floor(count / perXp))}/3 · ${label} ${count}`;
  if (isDeepHorrors(quest.id) && (!d.questSummary || "ucaMajorKills" in d.questSummary))
    return counter("已击杀 Uca Major", d.coveUcaMajorKills);
  if (quest.id === "quest:cove:p001")
    return counter("水样", d.coveSampleWoundCount, quest.roomsPerXp);
  if (quest.id === "quest:cove:p005") return counter("已净化印记", d.coveEldritchPurifiedCount);
  if (quest.id === "quest:cove:p014") return counter("已找到神像", d.coveShipwreckIdolCount);
  if (quest.id === "quest:cove:p015") return counter("已净化饰品", d.coveCleansedTrinketCount);
  if (quest.id === "quest:weald:p002") return counter("已击杀 Crone", d.questExceptionCroneKills);
  if (quest.id === "quest:weald:p003") return counter("已消毒橡树", d.disinfectionOakCount);
  if (d.wealdHigherQuestOffers === "tasks-v1") {
    if (quest.id === "quest:weald:p006")
      return counter("已击杀 Hateful Virago", d.wealdViragoKills);
    if (quest.id === "quest:weald:p010")
      return counter("剩余补给", d.explorationSetup?.provisions.length, 2);
    if (quest.id === "quest:weald:p011")
      return counter("已烧毁橡树", d.wealdBurnedOakRoomIds?.length);
  }
  if (baitThemOutActive(d)) return counter("已击杀 Swine Skiver", d.baitThemOutKills);
  if (
    quest.id === "quest:warrens:p004" &&
    (d.wormSquashKills !== undefined || d.warrensLevelOneQuests === "worm-squash")
  ) {
    const kills = d.wormSquashKills ?? 0;
    return `${quest.name} · 任务 XP ${Math.min(quest.maxRooms, kills)}/${quest.maxRooms} · 已击杀 Large Carrion Eater ${kills} 只`;
  }

  if (quest.xpKind === "flat") {
    return `${quest.name} · 任务 XP —/${quest.flatXp} · 击败 Boss 后固定 ${quest.flatXp} XP`;
  }
  if (quest.xpKind === "returnedTrinkets") {
    const returned =
      d.questSummary && "returnedTrinketIds" in d.questSummary
        ? d.questSummary.returnedTrinketIds.length
        : (d.familyTrinketsReturned?.length ?? 0);
    return `${quest.name} · 任务 XP ${returned}/${quest.maxReturnedTrinkets} · 每交还一件本次地牢取得的 II 级饰品得 1 XP`;
  }

  if (quest.xpKind === "broughtBack") {
    const broughtBack = d.necroticFungusBroughtBackCount ?? 0;
    const xpEarned = Math.min(3, broughtBack);
    const objective = d.fungalResearchObjectiveMet === true ? "已获得" : "未获得";
    return `${quest.name} · 任务 XP ${xpEarned}/3 · 带回坏死真菌 ${broughtBack} · 任务目标 ${objective}`;
  }

  const clearedRooms = d.rooms.filter((r) => r.cleared);
  const clearedForXp =
    quest.xpKind === "camp"
      ? (d.forwardCampSetups ?? 0)
      : quest.xpKind === "all"
        ? clearedRooms.length
        : clearedRooms.filter((r) => r.kind === quest.xpKind).length;

  const maxXp = questPrintedXpCap(quest);
  const xpEarned = Math.min(maxXp, Math.floor(clearedForXp / quest.roomsPerXp));
  const unit =
    quest.xpKind === "lair"
      ? "巢穴"
      : quest.xpKind === "curio"
        ? "奇物房"
        : quest.xpKind === "dark"
          ? "暗房"
          : quest.xpKind === "objective"
            ? "目标房"
            : quest.xpKind === "camp"
              ? "次设营"
              : "房间";
  const progressDetail =
    quest.xpKind === "camp"
      ? `已设营 ${clearedForXp}/${quest.maxRooms} 次`
      : `已计 ${clearedForXp}/${quest.maxRooms} ${unit}`;

  return `${quest.name} · 任务 XP ${xpEarned}/${maxXp} · ${progressDetail}`;
}

export function questXpProgressShort(game: GameState): string {
  const line = questObjectiveProgressLine(game);
  const xpPart = line.split(" · ").find((part) => part.startsWith("任务 XP"));
  return xpPart ?? "—";
}

export function exitConsequences(game: GameState, history?: CampaignJournal["quests"]) {
  const d = game.dungeon;
  const quest = d && readBasicQuest(d.questDistribution);
  if (!d || !quest) return;
  const regular = history && !d.darkest && !d.faceTheThreatEmbarkPlan && !isBossQuestId(quest.id);
  const count = regular
    ? history.filter((q) => q.act === (d.campaignLevel ?? 1) && !q.bossVictory).length
    : undefined;
  const reward = dungeonExitRewards(game);
  const stock = d.explorationSetup?.provisions.length;
  return {
    progress: questObjectiveProgressLine(game),
    reward: reward ? `回村发放 · 每人 ${reward.xp} XP · 驿站 ${reward.stagecoach} XP` : undefined,
    supplies: stock ? `现有 ${stock} 份补给，回村前可先使用，每剩 1 份兑换 1 金。` : undefined,
    slot:
      count !== undefined && count < regularLimit
        ? `本幕普通任务 ${count}/${regularLimit} → ${count + 1}/${regularLimit}，提前离开也占用一次。`
        : undefined,
    pending: reward
      ? undefined
      : quest.xpKind === "gold"
        ? "经验待离开后选择捐献金额再结算。"
        : quest.xpKind === "returnedTrinkets"
          ? "经验待交还饰品后结算。"
          : undefined,
  };
}
