import { dungeonLayoutSchema } from "../../../../data/src/shared/quests/dungeon-layout";
import { offerFamilyTrinketsReturn } from "../../warrens/quests/p003-family-trinkets";
import {
  questRoomsSchema,
  dungeonQuestSummarySchema,
  forwardCampsQuestSummarySchema,
  fungalResearchQuestSummarySchema,
  fundraiserQuestSummarySchema,
  fundraiserDonationXp,
  bossFlatQuestSummarySchema,
  circleOfWitchesQuestSummarySchema,
  disinfectionQuestSummarySchema,
  wealdSpecialTaskSummarySchema,
  deepHorrorsQuestSummarySchema,
  coveTestTheWatersQuestSummarySchema,
  covePurifySignQuestSummarySchema,
  coveShipwrecksQuestSummarySchema,
  coveTaintedTrinketsQuestSummarySchema,
  wormSquashQuestSummarySchema,
  baitThemOutQuestSummarySchema,
} from "../../../../data/src/shared/quest-summary";
import {
  matchesQuestCounts,
  readBasicQuest,
  storedDistributionMatchesQuest,
} from "../../../../data/src/shared/quests/basic-quests";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { fungalResearchXpFromBroughtBack } from "../../weald/quests/p001-fungal-research-quest";
import { disinfectionXpFromOakCount } from "../../weald/quests/p003-disinfection-quest";
import {
  isDeepHorrors,
  coveSampleXpFromWounds,
  coveUnitXpFromCount,
} from "../../cove/quests/quest-xp";
import { baitThemOutActive } from "../../warrens/quests/p008-bait-them-out";
import { baitThemOutQuest } from "../../../../data/src/warrens/quests/p008-bait-them-out";

export const FUNDRAISER_PROMPT =
  "Fundraiser：可捐献任意不超过余额的整数金币。每 20 金币得 1 XP，最多 3 XP。0 金币表示不捐献。";

/** 已核对QUEST：按初始任务身份核构成与目标，不从地图或房间名猜测。 */
export function readDungeonQuestProgress(d: DungeonState) {
  const refuse = (reason: string) => ({ status: "refused" as const, reason });
  const quest = readBasicQuest(d.questDistribution);
  const layout = dungeonLayoutSchema.safeParse(d.layout);
  const rooms = questRoomsSchema.safeParse(d.rooms);
  if (!quest || !layout.success || !rooms.success)
    return refuse("任务身份或清理记录缺失 / 无效；仅接已核对基础任务");
  const slots = layout.data.nodes.filter((n) => n.kind === "room").map((n) => n.id);
  const actualCounts = [...new Set(rooms.data.map((r) => r.kind))].map((kind) => ({
    kind,
    count: rooms.data.filter((r) => r.kind === kind).length,
  }));
  const storedDistribution = d.questDistribution;
  // p019 的卡牌 level=3 是占位；正式出征已记录实际战役等级。
  // 未记录 campaignLevel 的旧沙盒保留原占位等级，以免改变既有入口快照。
  const dungeonLevel =
    quest.id === "quest:p019" && d.campaignLevel !== undefined ? d.campaignLevel : quest.level;
  if (
    !storedDistribution ||
    !storedDistributionMatchesQuest(storedDistribution, quest.distribution) ||
    !matchesQuestCounts(actualCounts, storedDistribution.counts) ||
    rooms.data.length !== slots.length ||
    new Set(rooms.data.map((r) => r.id)).size !== slots.length ||
    rooms.data.some(
      (r) =>
        !slots.includes(r.id) ||
        (r.cleared &&
          (!r.revealed || r.kind === "trap" || (r.kind === "dark" && quest.id !== "quest:p011"))),
    ) ||
    layout.data.unresolvedMarkers?.length ||
    layout.data.nodes.some((n) => n.kind === "unresolved") ||
    d.roomCards?.active ||
    d.monsterPool?.active ||
    d.curio?.active ||
    d.pendingCurioDraw ||
    (quest.id === "quest:p019" &&
      d.campaignLevel !== undefined &&
      ![1, 2, 3].includes(d.campaignLevel)) ||
    (d.explorationSetup && d.explorationSetup.dungeonLevel !== dungeonLevel) ||
    d.exploration?.rolls?.some((r) => !r.resolved) ||
    (d.roomResolution && !d.roomResolution.completed)
  )
    return refuse("任务代币 / 房间槽 / 清理或结算记录不一致，不计算 XP");
  const clearedRoomIds = rooms.data
    .filter((r) => r.cleared)
    .map((r) => r.id)
    .sort();
  if (
    quest.xpKind === "broughtBack" &&
    d.necroticFungusBroughtBackCount !== undefined &&
    (!Number.isSafeInteger(d.necroticFungusBroughtBackCount) ||
      d.necroticFungusBroughtBackCount < 0)
  )
    return refuse("Fungal Research brought back 计数无效");
  if (
    quest.id === "quest:weald:p003" &&
    d.disinfectionOakCount !== undefined &&
    (!Number.isSafeInteger(d.disinfectionOakCount) || d.disinfectionOakCount < 0)
  )
    return refuse("Disinfection 消毒计数无效");
  if (
    quest.id === "quest:weald:p011" &&
    d.wealdBurnedOakRoomIds !== undefined &&
    (new Set(d.wealdBurnedOakRoomIds).size !== d.wealdBurnedOakRoomIds.length ||
      d.wealdBurnedOakRoomIds.some(
        (id) => !rooms.data.some((r) => r.id === id && r.kind === "objective" && r.revealed),
      ))
  )
    return refuse("No Other Way 烧毁目标记录无效");
  const completedRoomIds =
    quest.xpKind === "camp" ||
    quest.xpKind === "broughtBack" ||
    quest.xpKind === "returnedTrinkets" ||
    baitThemOutActive(d)
      ? clearedRoomIds
      : rooms.data
          .filter(
            (r) =>
              r.cleared &&
              (quest.xpKind === "all" ||
                quest.xpKind === "flat" ||
                r.kind === (quest.xpKind === "gold" ? "lair" : quest.xpKind)),
          )
          .map((r) => r.id)
          .sort();
  if (
    quest.xpKind === "camp" &&
    d.forwardCampSetups !== undefined &&
    (!Number.isSafeInteger(d.forwardCampSetups) || d.forwardCampSetups < 0)
  )
    return refuse("Forward Camps 设营记录无效");
  return { status: "matched" as const, clearedRoomIds, completedRoomIds, quest };
}

export function summarizeDungeonQuest(state: GameState): ApplyResult {
  const d = state.dungeon;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (!d || state.battle || d.phase !== "exited" || d.pending || d.questSummary)
    return refuse("须先全员离开地牢，任务摘要只能生成一次");
  const progress = readDungeonQuestProgress(d);
  if (progress.status === "refused") return refuse(progress.reason);
  const { completedRoomIds: clearedRoomIds, quest } = progress;
  if (quest.xpKind === "returnedTrinkets") return offerFamilyTrinketsReturn(state);
  if (isDeepHorrors(quest.id) && !state.legacyDeepHorrorsSummary) {
    const ucaMajorKills = d.coveUcaMajorKills ?? 0;
    const xpPerHero = coveUnitXpFromCount(ucaMajorKills, 1);
    const summary = deepHorrorsQuestSummarySchema.safeParse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      ucaMajorKills,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    if (!summary.success) return refuse("Deep Horrors 击杀记录或待发 XP 无效");
    return {
      state: { ...state, dungeon: { ...d, questSummary: summary.data } },
      events: [
        {
          type: "dungeonUpdated",
          message:
            quest.name + "：击杀 Uca Major " + ucaMajorKills + " 只，待发 " + xpPerHero + " XP",
        },
      ],
    };
  }
  if (baitThemOutActive(d)) {
    const swineSkiverKills = d.baitThemOutKills ?? 0;
    const xp = Math.min(baitThemOutQuest.maxRooms, swineSkiverKills);
    const summary = baitThemOutQuestSummarySchema.safeParse({
      questId: baitThemOutQuest.id,
      name: baitThemOutQuest.name,
      clearedRoomIds,
      swineSkiverKills,
      xpPerHero: xp,
      stagecoachXp: xp,
      awarded: false,
    });
    if (!summary.success) return refuse("Bait Them Out 击杀记录或待发 XP 无效");
    return {
      state: { ...state, dungeon: { ...d, questSummary: summary.data } },
      events: [
        {
          type: "dungeonUpdated",
          message: `Bait Them Out：击杀 Swine Skiver ${swineSkiverKills} 只，待发 ${xp} XP`,
        },
      ],
    };
  }
  if (
    quest.id === "quest:warrens:p004" &&
    (d.wormSquashKills !== undefined || d.warrensLevelOneQuests === "worm-squash")
  ) {
    const largeCarrionEaterKills = d.wormSquashKills ?? 0;
    const xpPerHero = Math.min(quest.maxRooms, largeCarrionEaterKills);
    const summary = wormSquashQuestSummarySchema.safeParse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      largeCarrionEaterKills,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    if (!summary.success) return refuse("Worm Squash 击杀记录或待发 XP 无效");
    return {
      state: { ...state, dungeon: { ...d, questSummary: summary.data } },
      events: [
        {
          type: "dungeonUpdated",
          message: `Worm Squash：击杀 Large Carrion Eater ${largeCarrionEaterKills} 只，待发 ${xpPerHero} XP`,
        },
      ],
    };
  }
  if (
    d.wealdHigherQuestOffers === "tasks-v1" &&
    ["quest:weald:p006", "quest:weald:p010", "quest:weald:p011"].includes(quest.id)
  ) {
    const taskProgress =
      quest.id === "quest:weald:p011"
        ? (d.wealdBurnedOakRoomIds ?? []).length
        : quest.id === "quest:weald:p010"
          ? (d.explorationSetup?.provisions.length ?? 0)
          : (d.wealdViragoKills ?? 0);
    const xpPerHero = Math.min(
      3,
      Math.floor(taskProgress / (quest.id === "quest:weald:p010" ? 2 : 1)),
    );
    const summary = wealdSpecialTaskSummarySchema.safeParse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      taskProgress,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    if (!summary.success) return refuse("Weald 任务专属进度无效");
    return {
      state: { ...state, dungeon: { ...d, questSummary: summary.data } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：进度${taskProgress}，待发${xpPerHero}XP`,
        },
      ],
    };
  }
  if (quest.id === "quest:p003") {
    if (!Number.isSafeInteger(d.gold) || d.gold < 0 || (d.lootPool && d.lootPool.gold !== d.gold))
      return refuse("共享金币 / 战利品金币不一致，不能捐献");
    if (!clearedRoomIds.length) {
      const questSummary = fundraiserQuestSummarySchema.parse({
        questId: quest.id,
        name: quest.name,
        clearedRoomIds,
        earlyLeave: true,
        objectiveMet: false,
        lairClearedCount: 0,
        donatedGold: 0,
        xpPerHero: 0,
        stagecoachXp: 0,
        awarded: false,
      });
      return {
        state: { ...state, dungeon: { ...d, questSummary } },
        events: [
          {
            type: "dungeonUpdated",
            message:
              "Fundraiser提前离开：最低巢穴目标未完成，保留金币，跳过捐献；不判任务或战役失败",
          },
        ],
      };
    }

    const pending = {
      id: `dungeon-fundraiser:${d.decision}`,
      prompt: FUNDRAISER_PROMPT,
      // 保留常用金额的快捷选项。更高金额由客户端数字输入，结算仍校验余额。
      options: [
        ...Array.from({ length: Math.min(60, d.gold) + 1 }, (_, gold) => ({
          id: `give:${gold}`,
          label: `捐献${gold}金币 · 待发${Math.floor(gold / 20)}XP`,
        })),
        { id: "cancel", label: "取消捐献" },
      ],
    };
    return {
      state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
      events: [
        {
          type: "dungeonUpdated",
          message: "最低巢穴目标已完成；等待捐献选择，尚未扣金币或生成摘要",
        },
      ],
      pendingChoice: pending,
    };
  }
  if (quest.xpKind === "flat") {
    if (!d.bossQuestVictory) {
      return refuse("须确认目标 Boss 全部击败后方可生成定额 XP 摘要");
    }
    if (quest.flatXp !== 3) {
      return refuse("Boss 定额 XP 配置不一致，无法结算");
    }
    const questSummary = bossFlatQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      xpPerHero: 3,
      stagecoachXp: 3,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：击败 Boss，每名英雄与驿站待发 3 XP；于兑换剩余补给并完成回村时发放`,
        },
      ],
    };
  }
  if (quest.xpKind === "broughtBack") {
    const broughtBackCount = d.necroticFungusBroughtBackCount ?? 0;
    if (!Number.isSafeInteger(broughtBackCount) || broughtBackCount < 0)
      return refuse("Fungal Research brought back 计数无效");
    const xpPerHero = fungalResearchXpFromBroughtBack(broughtBackCount, quest.roomsPerXp);
    const questSummary = fungalResearchQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      broughtBackCount,
      objectiveMet: d.fungalResearchObjectiveMet === true,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：brought back ${broughtBackCount}，每名英雄与驿站待发 ${xpPerHero} XP`,
        },
      ],
    };
  }
  if (quest.id === "quest:weald:p002") {
    const kills = d.questExceptionCroneKills ?? 0;
    const xpPerHero = Math.min(3, kills * quest.roomsPerXp);
    const questSummary = circleOfWitchesQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      croneKills: kills,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：击杀 Crone ${kills} 只，每名英雄与驿站待发 ${xpPerHero} XP；于兑换剩余补给并完成回村时发放`,
        },
      ],
    };
  }
  if ("maxSamples" in quest) {
    const wounds = d.coveSampleWoundCount ?? 0;
    if (!Number.isSafeInteger(wounds) || wounds < 0 || wounds > quest.maxSamples)
      return refuse("Test the Waters 样本伤口计数无效");
    const xpPerHero = coveSampleXpFromWounds(wounds, quest.roomsPerXp);
    const questSummary = coveTestTheWatersQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      sampleWoundCount: wounds,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：样本伤口标记 ${wounds}，待发 ${xpPerHero} XP（1 XP / 2 samples）`,
        },
      ],
    };
  }
  if (quest.id === "quest:cove:p005") {
    const signs = d.coveEldritchPurifiedCount ?? 0;
    const xpPerHero = coveUnitXpFromCount(signs, quest.roomsPerXp);
    const questSummary = covePurifySignQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      signsPurified: signs,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：净化 ${signs} 次，待发 ${xpPerHero} XP（1 XP / Eldritch Sign purified）`,
        },
      ],
    };
  }
  if (quest.id === "quest:cove:p014") {
    const idols = d.coveShipwreckIdolCount ?? 0;
    const xpPerHero = coveUnitXpFromCount(idols, quest.roomsPerXp);
    const questSummary = coveShipwrecksQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      idolsFound: idols,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：idol ${idols}，待发 ${xpPerHero} XP（1 XP / Per Idol found）`,
        },
      ],
    };
  }
  if (quest.id === "quest:cove:p015") {
    const cleansed = d.coveCleansedTrinketCount ?? 0;
    const xpPerHero = coveUnitXpFromCount(cleansed, quest.roomsPerXp);
    const questSummary = coveTaintedTrinketsQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      trinketsCleansed: cleansed,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：净化饰品 ${cleansed} 件，待发 ${xpPerHero} XP（1 XP / Cleansed Trinket）`,
        },
      ],
    };
  }
  if (quest.id === "quest:weald:p003") {
    const oaks = d.disinfectionOakCount ?? 0;
    if (!Number.isSafeInteger(oaks) || oaks < 0) return refuse("Disinfection 消毒计数无效");
    const oaksDisinfected = Math.min(3, oaks);
    const xpPerHero = disinfectionXpFromOakCount(oaks, quest.roomsPerXp);
    const questSummary = disinfectionQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      oaksDisinfected,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：消毒橡树 ${oaks} 棵，每名英雄与驿站待发 ${xpPerHero} XP；于兑换剩余补给并完成回村时发放`,
        },
      ],
    };
  }
  if (quest.xpKind === "camp") {
    const forwardCampSetups = d.forwardCampSetups ?? 0;
    const xpPerHero = Math.min(3, forwardCampSetups);
    const questSummary = forwardCampsQuestSummarySchema.parse({
      questId: quest.id,
      name: quest.name,
      clearedRoomIds,
      forwardCampSetups,
      xpPerHero,
      stagecoachXp: xpPerHero,
      awarded: false,
    });
    return {
      state: { ...state, dungeon: { ...d, questSummary } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${quest.name}：设营 ${forwardCampSetups} 次，每名英雄与驿站待发 ${xpPerHero} XP；于兑换剩余补给并完成回村时发放`,
        },
      ],
    };
  }
  if (!("roomsPerXp" in quest)) {
    return refuse("任务 XP 公式未接线");
  }
  const xpPerHero = Math.min(3, Math.floor(clearedRoomIds.length / quest.roomsPerXp));
  const parsed = dungeonQuestSummarySchema.safeParse({
    questId: quest.id,
    name: quest.name,
    clearedRoomIds,
    xpPerHero,
    stagecoachXp: xpPerHero,
    awarded: false,
  });
  if (!parsed.success) return refuse("任务清理记录或待发 XP 无效");
  const questSummary = parsed.data;
  const xpUnit =
    quest.xpKind === "lair"
      ? "巢穴"
      : quest.xpKind === "curio"
        ? "Curio 房"
        : quest.xpKind === "dark"
          ? "暗房"
          : quest.xpKind === "objective"
            ? "目标房"
            : "房间";
  return {
    state: { ...state, dungeon: { ...d, questSummary } },
    events: [
      {
        type: "dungeonUpdated",
        message: `${quest.name}：${xpUnit}清理 ${clearedRoomIds.length} 间，每名英雄与驿站待发 ${xpPerHero} XP；于兑换剩余补给并完成回村时发放`,
      },
    ],
  };
}

export function resolveFundraiserGold(
  state: GameState,
  command: { readonly choiceId: string; readonly optionId: string },
): ApplyResult {
  const d = state.dungeon;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (
    !d ||
    state.battle ||
    d.phase !== "exited" ||
    d.questSummary ||
    !d.pending?.id.startsWith("dungeon-fundraiser:") ||
    command.choiceId !== d.pending.id
  )
    return refuse("捐献选择无效或已过期");
  if (command.optionId === "cancel")
    return {
      state: { ...state, dungeon: { ...d, pending: null } },
      events: [{ type: "dungeonUpdated", message: "取消捐献选择，未扣金币" }],
    };
  const progress = readDungeonQuestProgress(d);
  const match = /^give:(0|[1-9]\d*)$/.exec(command.optionId);
  const gold = match ? Number(match[1]) : NaN;
  if (
    progress.status !== "matched" ||
    progress.quest.id !== "quest:p003" ||
    !progress.completedRoomIds.length ||
    !Number.isSafeInteger(d.gold) ||
    d.gold < 0 ||
    !Number.isSafeInteger(gold) ||
    gold > d.gold ||
    (d.lootPool && d.lootPool.gold !== d.gold)
  )
    return refuse("任务 / 最低目标 / 捐献金额 / 共享金币无效，未提交");
  const xp = fundraiserDonationXp(gold);
  const questSummary = fundraiserQuestSummarySchema.parse({
    questId: "quest:p003",
    name: "Fundraiser I",
    clearedRoomIds: progress.completedRoomIds,
    earlyLeave: false,
    objectiveMet: true,
    lairClearedCount: progress.completedRoomIds.length,
    donatedGold: gold,
    xpPerHero: xp,
    stagecoachXp: xp,
    awarded: false,
  });
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        pending: null,
        gold: d.gold - gold,
        ...(d.lootPool ? { lootPool: { ...d.lootPool, gold: d.gold - gold } } : {}),
        questSummary,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Fundraiser捐献${gold}金币，每名英雄与驿站待发${xp}XP；于兑换剩余补给并完成回村时发放`,
      },
    ],
  };
}
