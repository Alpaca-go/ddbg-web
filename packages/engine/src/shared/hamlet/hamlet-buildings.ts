import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import { vvulfUpgradeSurcharge } from "../../warrens/bosses/hamlet";
import { survivalistProvisionDiceReduction } from "../../core/bosses/threat-hamlet";

export const recoveryBuildings = ["abbey", "tavern", "sanitarium"] as const;
export type RecoveryBuilding = (typeof recoveryBuildings)[number];
export const upgradableBuildings = [
  ...recoveryBuildings,
  "survivalist",
  "stagecoach",
  "blacksmith",
  "nomadWagon",
] as const;
export type UpgradableBuilding = (typeof upgradableBuildings)[number];
export type BuildingLevels = Partial<Readonly<Record<UpgradableBuilding, 1 | 2 | 3>>>;
export type UpgradeHamletBuildingCommand = {
  readonly type: "upgradeHamletBuilding";
  readonly building: UpgradableBuilding;
};
export function buildingLevelsProblem(d: DungeonState) {
  if (d.buildingLevels === undefined) return null;
  if (!d.buildingLevels || typeof d.buildingLevels !== "object" || Array.isArray(d.buildingLevels))
    return "建筑等级结构无效";
  return d.buildingLevels &&
    Object.entries(d.buildingLevels).some(
      ([id, level]) =>
        !upgradableBuildings.includes(id as UpgradableBuilding) || ![1, 2, 3].includes(level),
    )
    ? "建筑等级无效，不能补默认值"
    : null;
}
export function recoveryBuildingLevel(d: DungeonState, building: UpgradableBuilding) {
  return d.buildingLevels?.[building] ?? 1;
}
/** 首次设置两枚；旧I级存档不补字段，升级/后续消费才记录余额。坏数据不当作初始值。 */
export function stagecoachWaitingTokens(d: DungeonState): number | null {
  if (buildingLevelsProblem(d)) return null;
  const level = recoveryBuildingLevel(d, "stagecoach");
  const count = d.waitingHeroTokens === undefined && level === 1 ? 2 : d.waitingHeroTokens;
  return count !== undefined && Number.isSafeInteger(count) && count >= 0 && count <= level + 1
    ? count
    : null;
}
export function hamletUpgradeCost(building: UpgradableBuilding, dungeon?: DungeonState) {
  const base = building === "blacksmith" || building === "nomadWagon" ? 10 : 20;
  return base + vvulfUpgradeSurcharge(dungeon);
}
/** 付费升级与Labor Force共享一级升级/驿站发放，免费事件不走付款入口。 */
export function raiseHamletBuilding(d: DungeonState, building: UpgradableBuilding): DungeonState {
  const level = (recoveryBuildingLevel(d, building) + 1) as 2 | 3;
  return {
    ...d,
    buildingLevels: { ...d.buildingLevels, [building]: level },
    ...(building === "stagecoach" ? { waitingHeroTokens: stagecoachWaitingTokens(d)! + 1 } : {}),
  };
}
/** 只读可用性查询：避免 UI 在渲染期试跑修改型命令。 */
export function canUpgradeHamletBuilding(state: GameState, building: UpgradableBuilding): boolean {
  const d = state.dungeon;
  return Boolean(
    d &&
    !state.battle &&
    d.phase === "inHamlet" &&
    d.hamletReturn?.phase === "complete" &&
    !d.pending &&
    d.hamlet?.phase !== "eventBlocked" &&
    !buildingLevelsProblem(d) &&
    (building !== "stagecoach" || stagecoachWaitingTokens(d) !== null) &&
    upgradableBuildings.includes(building) &&
    Number.isSafeInteger(d.gold) &&
    d.gold >= hamletUpgradeCost(building, d) &&
    recoveryBuildingLevel(d, building) < 3,
  );
}

/** 团队共同支付，不是英雄访问，不占建筑、不耗天数或RNG。 */
export function upgradeHamletBuilding(
  state: GameState,
  command: UpgradeHamletBuildingCommand,
): ApplyResult {
  if (!canUpgradeHamletBuilding(state, command.building))
    return rejectBattleCommand(
      state,
      "升级须在已完成回村、没有待选或未结算事件时进行；建筑/代币数据有效、每级20金（铁匠/游商10金）、最高III级",
    );
  const d = state.dungeon!;
  const next = raiseHamletBuilding(d, command.building),
    level = recoveryBuildingLevel(next, command.building),
    cost = hamletUpgradeCost(command.building, d);
  return {
    state: {
      ...state,
      dungeon: {
        ...next,
        gold: d.gold - cost,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        report: {
          kind: "upgrade",
          building: command.building,
          level,
          cost,
          balance: d.gold - cost,
        },
        message: `团队支付${cost}金，将${command.building}升至${level === 2 ? "II" : "III"}级${command.building === "stagecoach" ? "，增加1枚等待英雄代币" : ""}；不消耗英雄行动`,
      },
    ],
  };
}
const definitions = {
  tavern3: ["tavern", "stress", 3, 1, 1],
  tavern6: ["tavern", "stress", 6, 3, 1],
  tavern9: ["tavern", "stress", 9, 9, 2],
  heal5: ["sanitarium", "heal", 5, 1, 1, 1],
  heal10: ["sanitarium", "heal", 10, 3, 1, 1],
  heal7: ["sanitarium", "heal", 7, 1, 2, 2],
  heal14: ["sanitarium", "heal", 14, 3, 2, 2],
  heal9: ["sanitarium", "heal", 9, 1, 3],
  heal18: ["sanitarium", "heal", 18, 3, 3],
  cureDisease: ["sanitarium", "disease", 0, 2, 1],
  removeQuirks: ["abbey", "quirks", 0, 2, 1],
  abbeyPositiveQuirk: ["abbey", "positiveQuirk", 1, 3, 2],
  tavernHeal5: ["tavern", "heal", 5, 1, 3],
  tavernHeal10: ["tavern", "heal", 10, 3, 3],
  tavernCureDisease: ["tavern", "disease", 0, 2, 3],
  abbeyStress3: ["abbey", "stress", 3, 1, 3],
  abbeyStress6: ["abbey", "stress", 6, 3, 3],
} as const;
export type RecoveryServiceId = keyof typeof definitions;
export type SurvivalistServiceId = "survivalist1" | "survivalist2" | "survivalist3";
export const graveyardServices = [
  {
    id: "graveyardVirtue",
    building: "graveyard",
    effect: "virtue",
    amount: 1,
    cost: 0,
    level: 1,
    label: "墓地：免费获得美德；下次压力到10直接死亡",
  },
] as const;
/** 官方：III级一颗免费；奖励在下个任务掷出，村庄不掷骰。 */
export function survivalistServices(d: DungeonState) {
  if (buildingLevelsProblem(d)) return [];
  const level = recoveryBuildingLevel(d, "survivalist");
  const costs = { 1: [1], 2: [1, 3], 3: [0, 2, 4] } as const;
  const reduction = survivalistProvisionDiceReduction(d);
  return costs[level].map((cost, i) => {
    const amount = Math.max(0, i + 1 - reduction);
    return {
      id: `survivalist${i + 1}` as SurvivalistServiceId,
      building: "survivalist" as const,
      effect: "provisions" as const,
      amount,
      cost,
      level,
      label: `生存专家 ${["I", "II", "III"][level - 1]}：下次任务 +${amount} 颗补给骰（${cost} 金）`,
    };
  });
}
/** §4.5：原语、数值、价格和开放等级来自官方表。 */
export function recoveryServices(d: DungeonState) {
  if (buildingLevelsProblem(d)) return [];
  const names = { abbey: "修道院", tavern: "酒馆", sanitarium: "疗养院" };
  return (Object.keys(definitions) as RecoveryServiceId[]).flatMap((id) => {
    const [building, effect, amount, baseCost, min, max = 3] = definitions[id];
    const level = recoveryBuildingLevel(d, building);
    if (level < min || level > max) return [];
    const cost = effect === "quirks" && level === 3 ? 1 : baseCost;
    const label = `${names[building]} ${["I", "II", "III"][level - 1]}：${effect === "stress" ? `压力 −${amount}` : effect === "heal" ? `治疗 ${amount}` : effect === "disease" ? "移除疾病" : effect === "positiveQuirk" ? "获得 1 张正面怪癖" : "移除怪癖"}（${cost} 金）`;
    return [{ id, building, effect, amount, cost, label, level }];
  });
}
