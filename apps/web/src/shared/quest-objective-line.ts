import {
  skippedFormLabel,
  isDeepHorrors,
  baitThemOutActive,
  type GameState,
  type DungeonState,
  type CampaignJournal,
  isBossQuestId,
  dungeonExitRewards,
  REGULAR_QUESTS_PER_ACT_BEFORE_FACE_THE_THREAT as regularLimit,
} from "@ddbg/engine";
import {
  questPrintedXpCap,
  readBasicQuest,
  type QuestXpKind,
} from "../../../../packages/data/src/shared/quests/basic-quests";
import {
  coveSampleXpFromWounds,
  testTheWatersQuest,
} from "../../../../packages/data/src/cove/quests/p001-test-the-waters";
import type { DungeonQuestSummary } from "../../../../packages/data/src/shared/quest-summary";

const roomUnits: Partial<Record<QuestXpKind, string>> = {
  lair: "巢穴",
  dark: "暗房",
  objective: "目标房",
  curio: "奇物房",
  treasure: "宝藏房",
};

function settledObjective(s: DungeonQuestSummary, kind: QuestXpKind | undefined) {
  if ("sampleWoundCount" in s)
    return `水样 ${s.sampleWoundCount} 份（每 ${testTheWatersQuest.roomsPerXp} 份 1 XP）`;
  if ("signsPurified" in s) return `已净化印记 ${s.signsPurified} 个`;
  if ("idolsFound" in s) return `已找到神像 ${s.idolsFound} 个`;
  if ("trinketsCleansed" in s) return `已净化饰品 ${s.trinketsCleansed} 件`;
  if ("taskProgress" in s) {
    if (s.questId === "quest:weald:p006") return `击杀 Hateful Virago ${s.taskProgress} 只`;
    if (s.questId === "quest:weald:p010") return `带回 ${s.taskProgress} 颗补给（每 2 颗 1 XP）`;
    return `已烧毁 ${s.taskProgress} 棵目标橡树`;
  }
  if ("ucaMajorKills" in s) return `击杀 Uca Major ${s.ucaMajorKills} 只`;
  if ("swineSkiverKills" in s) return `击杀 Swine Skiver ${s.swineSkiverKills} 只`;
  if ("largeCarrionEaterKills" in s)
    return `击杀 Large Carrion Eater ${s.largeCarrionEaterKills} 只`;
  if ("returnedTrinketIds" in s) return `已交还 ${s.returnedTrinketIds.length} 件 II 级饰品`;
  if ("broughtBackCount" in s)
    return `带回 ${s.broughtBackCount} 个坏死真菌 · 任务目标${s.objectiveMet ? "已取得" : "未取得"}`;
  if ("croneKills" in s) return `击杀 Crone ${s.croneKills} 只`;
  if ("oaksDisinfected" in s) return `已消毒 ${s.oaksDisinfected} 棵橡树`;
  if ("forwardCampSetups" in s) return `已设营 ${s.forwardCampSetups} 次`;
  if ("donatedGold" in s)
    return s.objectiveMet ? `捐献${s.donatedGold}金币` : "提前离开，目标未达，跳过捐献";
  const unit = kind && roomUnits[kind];
  return unit ? `其中${unit} ${s.clearedRoomIds.length} 间` : undefined;
}

/** 结算后物资和饰品可能已经兑换，目标数量只读当次摘要。 */
export function questSettlementLine(d: DungeonState, kind: QuestXpKind | undefined) {
  const total = d.rooms.filter((room) => room.cleared).length;
  const quest = readBasicQuest(d.questDistribution);
  if (quest && d.questSummary && (quest.xpKind === "camp" || quest.xpKind === "all")) {
    const camp = quest.xpKind === "camp";
    const count = camp
      ? "forwardCampSetups" in d.questSummary
        ? d.questSummary.forwardCampSetups
        : (d.forwardCampSetups ?? 0)
      : d.questSummary.clearedRoomIds.length;
    const gap = quest.roomsPerXp - (count % quest.roomsPerXp);
    return (
      "已清理 " +
      total +
      " 间房 · " +
      (camp ? "已设营 " : "已计 ") +
      count +
      "/" +
      quest.maxRooms +
      (camp ? " 次" : " 间") +
      (d.questSummary.xpPerHero < questPrintedXpCap(quest)
        ? " · 距下一档还差 " + gap + (camp ? " 次设营" : " 间房")
        : " · 已达上限")
    );
  }
  const objective = d.questSummary && settledObjective(d.questSummary, kind);
  return [`已清理 ${total} 间房`, objective].filter(Boolean).join(" · ");
}

/** 任务目标进度文案（只读引擎与任务表，缺字段用「—」）。 */
export function questObjectiveProgressLine(game: GameState): string {
  const d = game.dungeon;
  if (!d) return "—";
  const quest = readBasicQuest(d.questDistribution);
  if (!quest) return "—";
  if (d.questSummary?.questId === quest.id) {
    return `${quest.name} · 任务 XP ${d.questSummary.xpPerHero} · ${questSettlementLine(d, quest.xpKind)}`;
  }
  // 特殊任务的计数器来自当前战役，不以已清理的目标房代替样本、击杀或捐款。
  if (quest.xpKind === "gold") {
    const lairs = d.rooms.filter((r) => r.cleared && r.kind === "lair").length;
    if (!lairs)
      return `${quest.name} · 任务 XP 0 · 已清宝藏 ${d.rooms.filter((r) => r.cleared && r.kind === "treasure").length} · ${d.gold} 金 · 尚未清理巢穴，现在离开不捐献`;
    return `${quest.name} · 任务 XP 待捐献 · 已清理 ${lairs} 间巢穴 · 每捐 20 金得 1 XP`;
  }
  const counter = (label: string, count = 0, perXp = 1) =>
    `${quest.name} · 任务 XP ${Math.min(3, Math.floor(count / perXp))}/3 · ${label} ${count}`;
  if (isDeepHorrors(quest.id) && (!d.questSummary || "ucaMajorKills" in d.questSummary))
    return counter("已击杀 Uca Major", d.coveUcaMajorKills);
  if ("maxSamples" in quest) {
    const samples = d.coveSampleWoundCount ?? 0;
    return `${quest.name} · 任务 XP ${coveSampleXpFromWounds(samples)}/${questPrintedXpCap(quest)} · 水样 ${samples}`;
  }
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
    const skip = d.darkest && skippedFormLabel(quest.id);
    return [
      quest.name,
      d.bossQuestVictory ? "首领已击败" : "首领尚未击败",
      d.bossQuestVictory
        ? "回村领 " + quest.flatXp + " XP"
        : "击败后回村领 " + quest.flatXp + " XP",
      skip && "最终战跳过 " + skip,
    ]
      .filter(Boolean)
      .join(" · ");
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
  const unit = roomUnits[quest.xpKind] ?? "房间";
  const progressDetail =
    quest.xpKind === "camp"
      ? `已设营 ${clearedForXp}/${quest.maxRooms} 次`
      : `已计 ${clearedForXp}/${quest.maxRooms} ${unit}${quest.roomsPerXp > 1 && xpEarned < maxXp ? " · 再计 " + (quest.roomsPerXp - (clearedForXp % quest.roomsPerXp)) + " 间得 1 XP" : ""}`;

  return `${quest.name} · 任务 XP ${xpEarned}/${maxXp} · ${progressDetail}`;
}

export function questXpProgressShort(game: GameState): string {
  const line = questObjectiveProgressLine(game);
  const xpPart = line.split(" · ").find((part) => part.startsWith("任务 XP"));
  return xpPart ?? (line.includes("首领") ? line.split(" · ").slice(1, 3).join(" · ") : "—");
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
    supplies: stock
      ? `现有 ${stock} 份补给，回村前可先使用，每剩 1 份兑换 1 金。全部保留可换 ${stock} 金。`
      : undefined,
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
