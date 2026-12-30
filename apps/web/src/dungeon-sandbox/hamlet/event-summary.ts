import type { currentHamletEvent } from "@ddbg/engine";
import {
  SUPPLY_RUN,
  LOST_SHIPMENT,
  UNSETTLING_DARKNESS,
  TOWN_FAIR,
  GYPSY_TRAIL,
  MILITIA_TRAINING,
} from "../../../../../packages/data/src/core/hamlet/hamlet-event-rules";

export const eventSummary: Record<
  NonNullable<ReturnType<typeof currentHamletEvent>>["runtime"],
  string
> = {
  supplyRun: "下次出征，队伍增加 " + SUPPLY_RUN.bonusDice + " 颗补给骰。",
  noCaretaker: "本周不放置看守人。",
  lostShipment: "下次出征，队伍少掷 " + LOST_SHIPMENT.cancelledDice + " 颗补给骰。",
  unsettlingDarkness: "下次出征初始光照为 " + UNSETTLING_DARKNESS.startingLight + "。",
  unimplemented: "此事件的效果尚未接通。",
  none: "本周没有额外事件效果。",
  laborForce: "可免费升级一栋建筑。本周不能访问该建筑。此事件永久移出。",
  townFair:
    "每名英雄：压力 −" +
    Math.abs(TOWN_FAIR.stressDelta) +
    "，治疗 " +
    TOWN_FAIR.healingPerLevel +
    " × 自身英雄等级。相关怪癖修正照常生效。",
  travelingMerchants: "下次出征掷补给骰后，每名英雄可将自己的一颗补给骰调整为任意面。",
  gypsyTrail: "本周出售饰品额外获得 " + GYPSY_TRAIL.saleBonus + " 金。",
  feast: "每名英雄可选择完全恢复生命或清空压力。",
  removeDisease: "为一名英雄移除疾病。",
  removeQuirks: "每名英雄可免费移除一项怪癖。",
  extraBlock: "每天除看守人外，再掷骰决定另一栋封锁建筑。",
  inGoodSpirits: "每人掷一枚 d10。点数最高的所有英雄获得美德，压力标记翻至红面。",
  guildTraining: "每名英雄可立即免费升级一项技能。此事件永久移出。",
  militiaTraining:
    "若全队各升级一项 I 级技能，准备 " +
    MILITIA_TRAINING.trainedDays +
    " 天。放弃训练则保留本次准备天数。",
};
