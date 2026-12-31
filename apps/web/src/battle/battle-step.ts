import { isInvokingMonster, battleProvisionEffects } from "@ddbg/engine";
import type { BattleState } from "@ddbg/engine";

// 只呈现引擎的当前阶段，不推断合法目标、规则数值或额外行动。
const pendingSteps: Record<
  NonNullable<BattleState["pending"]>["type"],
  { readonly label: string; readonly hint: string }
> = {
  shriekerTheft: { label: "等待弃置补给", hint: "选择弃一枚公共补给，再继续原流程。" },
  hagRelease: {
    label: "等待英雄出锅",
    hint: "选择邻接合法区域；英雄回到进攻姿态，其余英雄向后顺位。",
  },
  foulArsenalQuirk: { label: "等待怪癖替换", hint: "选择要替换的正面怪癖。" },
  warrensRoom: { label: "等待房间效果选择", hint: "按当前提示完成选择。" },
  evilEyeQuirk: { label: "等待怪癖替换", hint: "选择已有正面怪癖；获得新正面时也可弃掉新卡。" },
  hallAscension: {
    label: "等待升华升级选择",
    hint: "选择升级英雄或一项技能；确认后支付行动、压力及对应XP/金币。",
  },
  coveHideoutProvision: {
    label: "Hideout 自选补给",
    hint: "选择一枚补给牌加入冒险补给池。",
  },
  coveOldStorageProvision: {
    label: "Old Storage 自选补给",
    hint: "搜索掷骰 4–8：选择一枚补给牌。",
  },
  damageStone: {
    label: "等待受伤饰品选择",
    hint: "骰面已确定；选择是否使用Damage Stone反面，再结算伤害。",
  },
  allTrinkets: { label: "等待饰品选择", hint: "当前效果尚未结算；选择使用饰品或继续。" },
  heroAttackTrinkets: {
    label: "等待饰品使用选择",
    hint: "骰面已确定；可依次选择适用饰品，再结算技能。",
  },
  heroTrinket: {
    label: "等待饰品使用选择",
    hint: "骰面已确定；选择使用饰品或直接结算技能。",
  },
  collectorSummon: {
    label: "等待收藏家召唤挤占选择",
    hint: "选择角色与最近可用区域，完成 Collect All 召唤。",
  },
  necromancerSummon: {
    label: "等待召唤挤占选择",
    hint: "选择下方角色与最近可用区域，完成 Bone Rabble 召唤。",
  },
  inventoryOverflow: {
    label: "等待丢弃超额补给",
    hint: "本次奖励已全部领取，选择要丢弃的补给，保留至多16颗。",
  },
  wealdOakRefill: { label: "等待烧树补怪挤占", hint: "选择角色与最近可用区域，完成点火轮末补怪。" },
  wealdSummon: {
    label: "等待 Weald 召唤挤占选择",
    hint: "选择角色与最近可用区域，完成召唤部署。",
  },
  rulebook31Summon: {
    label: "等待召唤挤占选择",
    hint: "选择角色与最近可用区域，完成规则书 p.31 召唤部署。",
  },
  pounderReinforcements: {
    label: "等待 Pounder 增援挤占选择",
    hint: "选择角色与最近可用区域，继续部署剩余增援。",
  },
  trinketReward: {
    label: "等待饰品获得选择",
    hint: "选择接收者、转交或弃牌，继续原入牌；不会重抽或重复扣行动。",
  },
  invokerMove: {
    label: "等待召唤室移动选择",
    hint: "选择最接近红星的合法落点，替代整个怪物第2步。",
  },
  invokerDisplace: {
    label: "等待召唤室挤出选择",
    hint: "选择一名角色及其相邻去处，完成向红星移动。",
  },
  conditionReplace: {
    label: "等待怪癖替换选择",
    hint: "选择一张已有正面怪癖，换上新抽到的负面怪癖。",
  },
  smallDisplace: {
    label: "等待 Small 挤占选择",
    hint: "选择一只 Small 及其有空间的相邻区域，完成当前英雄回合。",
  },
  startingProvision: {
    label: "等待开局补给选择",
    hint: "为 Wild 补给选择一面；全部选择完成后开始战斗。",
  },
  turnStartProvision: {
    label: "回合开始前补给窗口",
    hint: "可先使用补给（不耗行动），再点「结算回合开始效果」继续。",
  },
  lootReward: {
    label: "等待宝箱奖励选择",
    hint: "完成下方宝箱奖励选择，领取本次奖励。",
  },
  resolveProvision: {
    label: "等待意志卡补给选择",
    hint: "自私触发 · 必须弃置一颗公共补给，物品效果不会生效。点选即弃置。",
  },
  shuffleDirection: {
    label: "等待推拉方向选择",
    hint: "选择推或拉，再继续位移结算。",
  },
  shufflePushDistance: {
    label: "等待 Push 距离选择",
    hint: "选择 Push 1 或 Push 2，再继续技能结算。",
  },
  shuffleReduction: {
    label: "等待 Balanced 位移选择",
    hint: "由持有 Balanced 的英雄选择保持距离或少移 1，再继续本次位移。",
  },
  shuffleArea: {
    label: "等待位移区域选择",
    hint: "选择下方可用区域，继续本次位移；不重新掷骰。",
  },
  monsterMove: {
    label: "等待怪物移动区域选择",
    hint: "选择怪物要前往的区域，再继续当前怪物回合。",
  },
  monsterDisplace: {
    label: "等待怪物挤占选择",
    hint: "先选被挤出的角色，再选相邻区域。不能被攻击的区域棋子也可能被挤出。",
  },
  monsterRetarget: {
    label: "等待重选怪物攻击目标",
    hint: "原攻击目标已死亡，选择新的合法英雄目标以继续本次攻击。",
  },
};

export function battleStep(battle: BattleState): { readonly label: string; readonly hint: string } {
  const supplies = battle.provisions?.some((p) => battleProvisionEffects(p).length > 0);
  if (battle.pending?.type === "turnStartProvision" && !supplies)
    return {
      label: "回合开始",
      hint:
        (!battle.provisions?.length
          ? "补给已用完。"
          : battle.provisions.every((p) => p.face === "tool")
            ? "仅剩工具，当前不能直接使用。"
            : "当前没有可直接使用的补给。") + "点击「结算回合开始效果」继续。",
    };
  if (battle.pending) return pendingSteps[battle.pending.type];
  if (battle.shuffleIntents.length)
    return { label: "等待位移结算", hint: "点击「结算位移」，完成本次技能后继续回合。" };
  const turn = battle.encounter?.turn;
  if (!turn) return { label: "准备战斗", hint: "核对站位后，点击「开始战斗」。" };
  if (turn.type === "awaitingInitiative")
    return { label: "等待先攻", hint: "点击「抽取先攻」，确定下一位行动角色。" };
  if (turn.type === "hero")
    return turn.mustMove
      ? { label: "必须移动离开", hint: "当前区域没有足够空间；下一行动必须移动离开。" }
      : { label: "英雄行动", hint: "在行动面板选择移动、交互、换姿态或使用技能。" };
  if (turn.type === "monster") {
    const cardId = battle.entities.find((e) => e.id === turn.actorId)?.monsterCardId;
    if (
      [
        "monster_medium:weald:p020",
        "monster_medium:weald:p021",
        "monster_medium:weald:p022",
      ].includes(cardId ?? "") &&
      !battle.monsterAction
    )
      return {
        label: "Pounder 行动",
        hint: "点击「怪物选招与选目标」：缺少 Matchman 时增援，否则结束行动；炮击由 Matchman 触发。",
      };
    if (
      [
        "monster_medium:weald:p023",
        "monster_medium:weald:p024",
        "monster_medium:weald:p025",
      ].includes(cardId ?? "")
    )
      return !battle.monsterAction
        ? { label: "Matchman 选择目标", hint: "点击「怪物选招与选目标」，锁定 Pounder。" }
        : battle.monsterAction.positioned
          ? { label: "Matchman 触发炮击", hint: "点击「结算怪物技能」，由同区 Pounder 发动炮击。" }
          : {
              label: "Matchman 移动",
              hint: "点击「怪物移动到射程」，向 Pounder 靠近；同区才能触发炮击。",
            };
    if (isInvokingMonster(battle, turn.actorId))
      return {
        label: "The Invokers移动",
        hint: "点击「按 The Invokers 移动」，替代选招、目标与攻击。",
      };
    if (!battle.monsterAction)
      return { label: "怪物选招", hint: "点击「怪物选招与选目标」，确定本回合的技能和目标。" };
    return battle.monsterAction.positioned
      ? {
          label: "怪物攻击",
          hint: supplies
            ? "可先使用补给（不耗行动），再点「结算怪物技能」。"
            : "点击「结算怪物技能」。",
        }
      : { label: "怪物移动", hint: "点击「怪物移动到射程」，完成本回合的定位。" };
  }
  return { label: "单场结束", hint: "本场已停止；选择测试布置后点击「重新布置」开始新的一场。" };
}
