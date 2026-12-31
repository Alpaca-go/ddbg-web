import type { DungeonState, GameState } from "@ddbg/engine";
import { needsInitialThreat } from "../../dungeon-sandbox/initial-threat";
import { partyName } from "../../shared/hero-name";
import {
  heroSkillSlotCount,
  stagecoachRoster,
  missingObjectivePotion,
  guildChoiceSummary,
  readCurioRoomAlwaysGuarded,
  darkestActEntryPending,
  requiresRuinsActAdvance,
} from "@ddbg/engine";

export function curioGuardAction(d: DungeonState) {
  return readCurioRoomAlwaysGuarded(d) ? "确认奇物房守卫（无需掷骰）" : "投掷奇物房守卫骰";
}

/** 与引擎 phase / 子状态一一对应的步骤文案（原 dungeon-checkpoint 逻辑）。 */
export function dungeonFlowStep(game: GameState): string {
  const d = game.dungeon;
  if (!d) return "等待开始任务";
  if (d.deathTrinketChoice) return "先分配阵亡英雄的饰品，再准备替补";
  if (d.replacementPreparation)
    return d.replacementPreparation.stage === "hero"
      ? "选择驿站替补"
      : d.replacementPreparation.stage === "skills"
        ? "选择初始技能，核对入队姿态"
        : d.replacementPreparation.choice.prompt;
  if (game.inventoryOverflowDecision) return "库存超限 · 选择要丢弃的物资";
  const currentRoom = d.rooms?.find((r) => r.id === d.position);
  const choice = d.pending?.id ?? "";
  if (d.hamlet?.finalPreparation && choice.startsWith("dungeon-starting-provisions:"))
    return "为最终战选择补给，已掷结果保留";
  if (choice.startsWith("dungeon-rest:")) return "分配休息点，确认后生效";
  if (choice.startsWith("dungeon-exit:")) return "确认离开与返程收益";
  if (choice.startsWith("hamlet-next-quest:"))
    return d.pending?.options.length === 1
      ? "查看本次任务，确认后出征"
      : "选择保留的任务，确认出征后永久弃置另一张";
  if (d.pending && choice.startsWith("hamlet-guild:"))
    return guildChoiceSummary(d.pending.options, d.hamlet?.guildUpgrades);
  if (d.hamlet) {
    if (!choice && d.hamlet.phase === "preparationComplete" && !d.finalBattleProvisions) {
      const empty = d.heroes.find(
        (h) => !h.dead && h.level && (h.skillIds?.length ?? 0) < heroSkillSlotCount(h.level),
      );
      if (empty) return "出征前补齐技能 · " + partyName(game, empty.id);
    }
    if (d.hamlet.phase === "preparationComplete")
      return d.hamlet.finalPreparation
        ? d.finalFormSequence
          ? "确认形态顺序，部署后立即开战"
          : d.finalBattleProvisions === "awaiting"
            ? "掷最终战补给骰"
            : d.finalBattleProvisions
              ? "核对补给，确认最终战形态"
              : "最终战准备完成，领取开战补给"
        : darkestActEntryPending(d)
          ? "村庄准备完成，第 4 幕进入最暗地牢"
          : "村庄准备完成，抽取下一任务";
    const today = "村庄第 " + d.hamlet.day + " 天 · ";
    if (choice || d.hamlet.phase === "eventBlocked") return today + "完成当前选择";
    if (d.hamlet.phase === "awaitingCaretaker") return today + "开始看守人行动";
    if (d.hamlet.phase === "heroActions") return today + "选择本次行动";
    return today + "查看村庄事件";
  }
  if (d.hamletReturn?.phase === "complete") {
    if (requiresRuinsActAdvance(d)) return "首领已击败，等待推进战役等级";
    return d.darkest ? "回村完成，开始最后四天准备" : "回村完成，抽取村庄事件";
  }
  if (d.hamletReturn?.phase === "provisions") return "按需使用补给，再兑换剩余补给并完成回村";
  if (d.hamletReturn?.phase === "converting") return "回村结算 · 完成当前选择后继续兑换";
  if (d.phase === "exited") {
    return `已从 ${d.position} 离开地牢 · ${d.questSummary ? "收益已核对，开始回村结算" : "核对本次收益，回村后发放经验"}`;
  }
  if (d.phase === "ready" && d.mustLeaveRoomId === d.position) {
    return `已撤退到 ${d.position} · 房间未清理，必须离开`;
  }
  if (d.phase === "awaitingCurio") {
    const card = d.curio?.active;
    const owner = card?.heroId ? partyName(game, card.heroId) + "的" : "当前";
    return `结算${owner}奇物 · ${card?.roomId ? "队伍已在房间" : "队伍尚未移动"}`;
  }
  if (d.phase === "awaitingReplacement") {
    if (stagecoachRoster(game)?.remaining === 0) return "驿站已无替补 · 查看战败结算";
    return `英雄死亡：请完成驿站替补准备与入队，${d.pressureSource === "room" ? `队伍已在 ${d.position}` : "队伍尚未移动"}`;
  }
  if (d.phase === "blockedPressure") {
    return `压力已支付：意志卡数据待核实，${d.pressureSource === "room" ? `队伍已在 ${d.position}` : "队伍尚未移动"}`;
  }
  if (d.phase === "awaitingRoom") {
    if (missingObjectivePotion(d)) return `目标房 ${d.position} 缺少任务药水，可返回探索`;
    const here = `进入 ${d.position} · `;
    if (choice.startsWith("dungeon-room-curio-hero:")) return here + "选择调查奇物的英雄";
    if (choice.startsWith("dungeon-room-curio-draw:")) return here + "决定是否使用火把，再抽取奇物";
    if (currentRoom?.kind === "trap")
      return here + (choice ? "分配陷阱伤害" : "结算陷阱房") + "，保留代币";
    if (currentRoom?.kind === "dark") return here + "结算暗房，保留代币";
    if (currentRoom?.kind === "curio" && d.curioRoom?.roomId !== d.position)
      return here + curioGuardAction(d);
    if (currentRoom?.kind === "empty" && d.darkest) return here + "结算挖掘点";
    if (d.roomResolution?.kind === "objective" && d.roomResolution.roomId === d.position)
      return here + "结算任务目标";
    if (choice) return here + "完成当前房间选择";
    const active = d.roomCards?.active;
    if (!active) return here + "抽房间牌并匹配战斗板块";
    if (d.darkest?.ordinaryDeployment || d.monsterPool?.active)
      return here + "核对守卫部署与地形，进入房间战斗";
    if (!active.tileId || d.roomCards?.cards.find((c) => c.id === active.cardId)?.boss)
      return here + "查看房间牌与战斗准备";
    return here + (d.darkest ? "布置房间怪物" : "查看区域效果，抽取怪物并记录部署");
  }
  if (d.phase === "ready" && (d.exploration || (d.visited?.length ?? 0) > 1)) {
    return `已到达 ${d.position} · ${currentRoom?.cleared ? "已清理，选择下一步行动" : currentRoom?.kind === "trap" ? "陷阱已结算，保留代币" : currentRoom?.kind === "dark" ? "暗房已结算，保留代币" : currentRoom?.kind === "objective" ? "目标房未清理" : d.position === "S" ? "起点" : currentRoom?.kind === "empty" && d.darkest ? "挖掘点 · 核对补给与休息" : currentRoom?.kind ? "先完成当前地点的决定" : "灰点必须停留"}`;
  }
  if (d.exploration) {
    const route = `${d.exploration.from} → ${d.exploration.to}`;
    return d.exploration.rolls
      ? route + " · 结算探索骰，队伍尚未移动"
      : route + " · 每人 " + d.exploration.dicePerHero + " 骰，准备掷骰";
  }
  if (d.phase === "awaitingProvisions" || (d.startingProvisionChoices?.length ?? 0) > 0) {
    if (needsInitialThreat(d)) return "入口 · 抽取迫近威胁";
    return "入口 · 领取开局补给";
  }
  return "选择下一段探索";
}
