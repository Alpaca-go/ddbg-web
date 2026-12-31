import {
  readActiveBossThreatScript,
  readDungeonBossThreatScript,
  runBossHook,
  type DungeonState,
} from "@ddbg/engine";
import { isSupplyFace } from "../../shared/provision-groups";
import { provisionLabels } from "../../shared/provision-labels";

/** 仅提示当前地点已经公开且生效的威胁。没有对应规则时只展示原有名称。 */
export function dungeonThreatHint(d: DungeonState) {
  const active = readActiveBossThreatScript(d);
  if (!active) return;
  const script = readDungeonBossThreatScript(d);
  if (!script) return "本次地牢不在该首领的地点，地牢效果不生效。";
  const rule = runBossHook(script, "threatPassiveDungeon", {
    scriptId: script.id,
    side: "dungeon",
  });
  if (rule.status !== "ok") return;
  switch (rule.effect) {
    case "skipCurioDrawInCurioRooms":
      return "奇物房仍判守卫，只跳过奇物抽卡。探索骰的奇物照常处理。";
    case "stressOnDungeonEntryPerHero":
      return "进入地牢时，每名英雄基础压力 +" + rule.stressDelta + "。";
    case "markOnBattleStartLowestD10":
      return "战斗开始时，d10 最低的英雄被标记 " + rule.markTurns + " 回合，含并列。";
    case "afterBattleRemoveNonUnholyMonstersPermanently":
      return "战后从牌池永久移除参战的非邪秽（Unholy）怪物。";
    case "firstBattleBoneCaptain":
      return "首场战斗会额外部署 Bone Captain。";
    case "beastMonsterDamageBonus":
      return "野兽（Beast）攻击英雄时伤害 +" + rule.damageDelta + "。";
    case "eldritchMonsterDamageBonus":
      return "异魔（Eldritch）攻击英雄时伤害 +" + rule.damageDelta + "。";
    case "stressOnHeroProvisionUse": {
      const labels = rule.provisions?.map((face) =>
        isSupplyFace(face) ? provisionLabels[face] : face,
      );
      return (
        "使用" + (labels?.join("、") ?? "补给") + "时，英雄基础压力 +" + rule.stressDelta + "。"
      );
    }
    case "buffOnLargeMonsterSpawn":
      return "大型怪物登场时获得 " + rule.buffTurns + " 回合增益。";
    case "dungeonTorchDropOnDungeonEntry":
      return "进入地牢时光照 −" + rule.lightDrop + "。";
    case "scoutTorchDropOnScout":
      return "侦察时额外降低 " + rule.torchDrop + " 点光照。";
    case "explorationBlankFaceRerollOnce":
      return "每颗空白探索骰可重掷一次。";
    case "buffRiposteOnMonsterRangedEntry":
      return d.pounderDungeonThreats
        ? "怪物移入远程位时获得增益 " +
            rule.buffTurns +
            " 回合和反击 " +
            rule.riposteTurns +
            " 回合。增益每堆暴击值 +1。反击会反弹攻击伤害，可等其回合开始移除后再出手。"
        : undefined;
    case "shriekerProvisionTheft":
      return d.shriekerBossBattles ? "尖啸魔会干扰补给获取，留意实际入池数量。" : undefined;
    default:
      return;
  }
}
