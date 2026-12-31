import { getBossScript, type BossScriptId, type GameEvent, type GameState } from "@ddbg/engine";
import { battleData } from "virtual:quest-battle-data";
import { battleResultLine } from "../battle/battle-result-line";
import { heroName, partyName } from "../shared/hero-name";
import { stanceLabelZh } from "../tabletop/tabletop-stance-label";
import { monsterCardName, resolveMonsterSkillName } from "../shared/resolve-monster-skill-display";
import {
  conditionCardNames,
  lookupDiseaseRule,
  lookupQuestRule,
  lookupQuirkRule,
  lookupResolveCardRule,
  lookupTrinketHalfRule,
} from "../shared/card-rule-catalog";
import { provisionEffectLabels, provisionLabels } from "../shared/provision-labels";
import { buildingLabels, explorationFaces, roomKindLabels } from "./labels";

const passiveTiming: Record<string, string> = {
  stress: "压力变化",
  damageTaken: "受到伤害",
  criticalDamage: "暴击伤害",
  moveAction: "移动",
  shuffled: "被迫位移",
  foodConsumed: "消耗食物",
  lightRaised: "光照上升",
  lightLowered: "光照下降",
  curioRolled: "掷出奇物",
  beforeCurio: "开启奇物前",
  rubbleResolved: "结算碎石",
  hungerResolved: "结算饥饿",
  rolledTen: "掷出 10",
  rolledOne: "掷出 1",
};

const roomEffects: Record<string, string> = {
  warrensToxicSewage: "有毒污水",
  warrensToxicSewageEndTurn: "有毒污水 · 回合结束",
  warrensBlightedWater: "腐蚀水域",
  warrensBlightedWaterEndTurn: "腐蚀水域 · 回合结束",
  warrensPutridSewerage: "腐臭污水",
};
const eventTerms: Record<string, string> = {
  ...buildingLabels,
  aggressive: stanceLabelZh("aggressive"),
  defensive: stanceLabelZh("defensive"),
  ranged: stanceLabelZh("ranged"),
  support: stanceLabelZh("support"),
  hamletGoldTheft: "Lust for Gold",
  hamletTrinketTheft: "Snatch!",
  lynchMob: "Lynch Mob",
  endHeroMoveTurn: "英雄移动后结束回合",
  shuffleIntoSpikes: "被迫移入尖刺区",
  "Stressful Darkness": explorationFaces.darkness,
  Hunger: explorationFaces.hunger,
  ...explorationFaces,
  Trap: explorationFaces.trap,
  Rubble: explorationFaces.rubble,
  Curio: explorationFaces.curio,

  Torch: provisionLabels.torch,
  Wild: "自选",
};
const termPattern = new RegExp("\\b(?:" + Object.keys(eventTerms).join("|") + ")\\b", "g");
const collected: Record<string, string> = {
  manAtArms: "Collected Man-at-Arms",
  highwayman: "Collected Highwayman",
  vestal: "Collected Vestal",
};

function dungeonReport(
  report: NonNullable<Extract<GameEvent, { type: "dungeonUpdated" }>["report"]>,
  name: (id: string) => string,
) {
  switch (report.kind) {
    case "discard":
      return report.source + " · 弃置 1 份" + provisionLabels[report.face];
    case "guard":
      return (
        report.room +
        " · " +
        (report.roll === null ? "无需掷骰" : "守卫骰 " + report.roll) +
        (report.guarded ? " · 遭遇守卫，须战斗胜利" : " · 没有守卫")
      );
    case "curioDraw":
      return (
        (report.actorId ? name(report.actorId) : "奇物房") +
        " · " +
        (report.protected ? "消耗 1 份火把防护" : "未使用火把") +
        " · 抽到 " +
        report.card
      );
    case "curioGold":
      return name(report.actorId) + " · 奇物奖励 · 金币 " + report.from + " → " + report.to;
    case "curioEnd":
      return [
        name(report.actorId),
        report.card,
        report.acquisition?.replace(/\b(?:hero|replacement)-\d+\b/g, name),
        report.prevented > 0 && "火把抵消 " + report.prevented + " 项负面效果",
        report.interrupted ? "英雄阵亡，取消剩余效果" : report.inRoom ? "房间已清理" : "奇物已结算",
      ]
        .filter(Boolean)
        .join(" · ");
    case "hazard":
      return (
        name(report.actorId) +
        " · 消耗 1 份" +
        provisionLabels[report.paid] +
        "抵消" +
        explorationFaces[report.face]
      );
    case "threat":
      return "迫近威胁 · " + report.name;
    case "bossRoom":
      return `${report.room} · ${report.boss} · 已选定专属房间，等待部署`;
    case "formDeployed": {
      const title = monsterCardName(report.cardId);
      return `最终战 · 形态 ${report.ordinal}/${report.total} · ${title === report.cardId ? "首领" : title} 已部署 · 怪物 ${report.monsterCount} 名`;
    }
    case "bossSkill":
      return (
        report.boss +
        " · " +
        report.skill +
        " → " +
        (report.targetId ? name(report.targetId) : "自身")
      );
    case "upgrade":
      return (
        `${buildingLabels[report.building]}升至 ${report.level === 2 ? "II" : "III"} 级 · 支付 ${report.cost} 金 · 余额 ${report.balance} 金` +
        (report.building === "stagecoach" ? " · 等待英雄代币 +1" : "")
      );
  }
}

/** 旧事件仍保留原文供详情和搜索，卡名取自已公开的目录。 */
function readableMessage(text: string) {
  const message = text.includes("Collect All")
    ? text.replace(/\b(?:manAtArms|highwayman|vestal)\b/g, (id) => collected[id]!)
    : text;
  return conditionCardNames(message)
    .replace(
      /\b(bleed|blight|buff|debuff|mark|stun|protection) (\d+)t\b/gi,
      (_, key: string, n: string) =>
        (
          ({
            bleed: "流血",
            blight: "腐蚀",
            buff: "增益",
            debuff: "减益",
            mark: "标记",
            stun: "眩晕",
            protection: "防护",
          }) as Record<string, string>
        )[key.toLowerCase()] +
        " " +
        n +
        " 回合",
    )
    .replace(/\bTool\b/g, "工具")
    .replace(
      /(De)?Buff (\d+)t/g,
      (_m, negative: string | undefined, n: string) => (negative ? "减益 " : "增益 ") + n + " 回合",
    )
    .replace(/(增益|减益|反击|腐蚀|流血|眩晕) *(\d+)t/g, "$1 $2 回合")
    .replace(/\bHL(\d+)/g, "$1 级")
    .replace("当前幕普通任务已完成", "本幕普通任务次数已用完")
    .replace("进入 Ranged", "进入远程位")
    .replace(
      /(增益 \d+ 回合)＋(反击 \d+ 回合)/g,
      "$1（暴击值 +1） · $2（受攻击伤害会反弹，等其回合开始移除后再出手）",
    )
    .replace(/（DL (\d+)）/g, "（地牢等级 $1）")
    .replace("Acc 8 − Dodge ", "精准 8 − 闪避 ")
    .replace("，Crit 2", "，暴击阈值 2")
    .replace(/\bTorch (?=[−+-]\d+（\d+）)/g, "光照 ")
    .replace(/\bBleed (\d+)·(\d+)t\b/g, "流血 $1 · $2 回合")
    .replace(/等待 (\w+) 房间效果/, (original, kind: keyof typeof roomKindLabels) =>
      roomKindLabels[kind] ? "等待结算" + roomKindLabels[kind] + "房间效果" : original,
    )
    .replace(/（slot (\d+)）/g, "（技能位 $1）")
    .replace(/ 进入 Ranged/g, " 进入远程位")
    .replace(
      /；等待显式 startBattle 洗先攻（combatReady: true(?:；([^）]+))?）。?/g,
      (_, note: string | undefined) => " · 开始战斗后洗先攻牌" + (note ? " · " + note : ""),
    )
    .replace(
      /；等待显式 startBattle 洗先攻。(?:完整 Boss 准入与 combatReady 停点保持。)?/g,
      " · 开始战斗后洗先攻牌",
    )
    .replace(/\bstartBattle\b/g, "开始战斗")
    .replace(/战役死亡名单：([^；]+)/, (_, title: string) => "战役阵亡英雄：" + heroName(title))
    .replace(/\bquest:(?:[a-z]+:)?p\d+\b/g, (id) => lookupQuestRule(id)?.name ?? "任务卡")
    .replace(/\btrinket:(?:[a-z]+:)?p\d+\s+/g, "")
    .replace(/\bmonster_(?:medium|large):(?:[a-z]+:)?p\d+(?::front|:back)?\b/g, (id) => {
      const label = monsterCardName(id);
      return label === id ? "怪物" : label;
    })
    .replace(
      /\bboss:[a-zA-Z0-9:-]+/g,
      (id) => getBossScript(id as BossScriptId)?.displayName ?? "首领",
    )
    .replace(termPattern, (word) => eventTerms[word]!)
    .replace(/Bleed \/ Blight/g, "流血与腐蚀")
    .replace(/免疫目标 Shuffle/g, "免疫被迫位移")
    .replace(/已记录心脏病；等待驿站替换接口.*/, "心脏病阵亡，等待驿站补员")
    .replace(/等待替换接口/g, "等待驿站补员");
}

function provisionOutcome(event: Extract<GameEvent, { type: "provisionConsumed" }>) {
  const item = "1 份" + provisionLabels[event.face];
  if (event.effect === "discard") return "弃置 " + item;
  const label =
    event.effect === "heal" ? "生命" : event.effect === "reduceStress" ? "压力" : "光照";
  const change = event.change;
  const outcome = change
    ? `${label} ${change.from} → ${change.to}`
    : provisionEffectLabels[event.effect];
  return "消耗 " + item + " · " + outcome;
}

function healthOutcome(event: Extract<GameEvent, { type: "heroHealthResolved" }>) {
  const { state, deathblow, enteredDeathDoor, leftDeathDoor, face } = event.resolution;
  return [
    event.origin?.source === "passiveStress"
      ? (event.origin.trigger === "critTaken"
          ? "承受暴击"
          : event.origin.trigger === "critNearby"
            ? "同区暴击"
            : "技能压力") + " · 被动追加伤口"
      : event.origin?.source === "attack"
        ? "攻击伤害"
        : event.origin?.source === "riposte"
          ? "反击"
          : undefined,
    event.effect.type === "heal" ? "治疗后" : "受伤后",
    event.effect.type === "wounds"
      ? "本次伤口 " + event.effect.amounts.reduce((a, n) => a + n, 0)
      : undefined,
    `生命 ${Math.max(0, state.life - state.wounds)}/${state.life}`,
    face && (face === "skull" ? "死门骰 · 骷髅" : "死门骰 · 空白"),
    deathblow
      ? "阵亡"
      : enteredDeathDoor
        ? "进入死门"
        : leftDeathDoor
          ? "离开死门"
          : face && "幸存",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function heroSkillTitle(id: string) {
  return battleData.skills.find((s) => s.id === id)?.name ?? "技能";
}

/** 用本次操作当时的参战者，避免读档或下一场同号棋子串名。 */
export function playerEvent(game: GameState, event: GameEvent) {
  const log = event.battleLog;
  const name = (id: string) => {
    if (event.heroNames?.[id]) return heroName(event.heroNames[id]);
    if (id === "party") return "全队";
    const unit = log?.units.find((u) => u.id === id);
    if (unit?.hero) return heroName(unit.hero);
    if (unit?.monsterCardId) {
      const label = monsterCardName(unit.monsterCardId);
      return (
        (unit.number ? unit.number + " · " : "") + (label === unit.monsterCardId ? "怪物" : label)
      );
    }
    return partyName(game, id);
  };
  if (event.type === "dungeonUpdated" && event.report) return dungeonReport(event.report, name);
  if (event.type === "provisionRolled") {
    const face = event.face === "wild" ? "自选" : provisionLabels[event.face];
    const rolled = readableMessage(event.message);
    return (
      name(event.actorId) +
      " · " +
      rolled +
      (rolled.includes(face) || (event.face === "tool" && rolled.includes("工具"))
        ? ""
        : " · " + face)
    );
  }
  if (event.type === "provisionSelected")
    return `${name(event.actorId)} · 自选补给 · ${provisionLabels[event.face]}`;
  if (event.type === "provisionConsumed")
    return name(event.entityId) + " · " + provisionOutcome(event);
  if (event.type === "lootResolved") {
    const reward = event.reward;
    const label =
      "face" in reward
        ? provisionLabels[reward.face]
        : "gold" in reward
          ? "金币 +" + reward.gold
          : "忽略 " + reward.ignoredProvisions + " 颗补给骰";
    return name(event.actorId) + " · 拾取战利品 · " + label + " · 消耗 1 行动";
  }
  if (event.type === "trinketUsed") {
    const card = lookupTrinketHalfRule(event.cardId, event.face);
    if (card)
      return (
        name(event.actorId) +
        " · 使用饰品 " +
        card.name +
        (event.face === "upright" ? "（正面）" : "（倒置）")
      );
  }
  if (event.type === "heartAttack") return name(event.entityId) + " · " + event.message;
  if (event.type === "heroHealthResolved")
    return name(event.entityId) + " · " + healthOutcome(event);
  if (event.type === "resolveTested") {
    const card = lookupResolveCardRule(event.cardId);
    const kind = card?.role === "virtue" ? "美德" : card?.role === "affliction" ? "苦难" : "意志卡";
    return `${name(event.entityId)} · 意志检定 d10 ${event.roll} · ${kind} ${card?.name ?? ""} · 压力归零`;
  }
  if (event.type === "resolveTriggered")
    return (
      name(event.entityId) + " · " + event.message + (event.triggered ? " · 已触发" : " · 未触发")
    );
  if (event.type === "diseaseAcquired") {
    const disease = lookupDiseaseRule(event.diseaseId)?.name;
    const quirk = event.quirkId && lookupQuirkRule(event.quirkId)?.name;
    return [
      name(event.entityId),
      quirk ? "新疾病替换旧病" : "感染疾病",
      disease,
      quirk && "追加负面怪癖 " + quirk,
      quirk &&
        game.dungeon?.heroes.some((h) => h.id === event.entityId && h.deathReason === "madness") &&
        "第四张负面怪癖，发疯阵亡",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (event.type === "passiveTriggered" && passiveTiming[event.trigger])
    return name(event.entityId) + " · " + passiveTiming[event.trigger] + " · 疾病或怪癖触发";
  if (event.type === "passiveTriggered" && roomEffects[event.trigger])
    return (
      name(event.entityId) +
      " · " +
      event.message
        .replace(event.trigger, roomEffects[event.trigger]!)
        .replace(/(\d+)t\b/g, "$1 回合")
    );
  if (event.type === "statusTurnStarted") {
    const wounds = event.woundAmounts.reduce((n, value) => n + value, 0);
    return [
      name(event.entityId),
      "回合开始 · 状态结算",
      wounds && "流血与腐蚀 · 伤口 +" + wounds,
      event.stunned && "眩晕",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (
    (event.type === "turnStarted" ||
      event.type === "turnEnded" ||
      event.type === "casualtyRemoved") &&
    event.actorId
  )
    return name(event.actorId) + " · " + event.message;
  if (log && "actorId" in event) {
    const skill = (id: string) => {
      const card = log.units[0]?.monsterCardId;
      if (card && "skillSlot" in event) return resolveMonsterSkillName(card, event.skillSlot);
      return heroSkillTitle(id);
    };
    if (event.type === "monsterActionPrepared")
      return name(event.actorId) + " · 选用 " + skill(event.skillId) + " → " + name(event.targetId);
    if (event.type === "monsterSelfSkillResolved")
      return name(event.actorId) + " · " + skill(event.skillId) + " · 对自身生效";
    if (event.type === "monsterSupportResolved")
      return (
        name(event.actorId) +
        " · " +
        skill("") +
        " → " +
        name(event.targetId) +
        (event.heal ? " · 治疗 " + event.heal : "") +
        (event.statuses.length ? " · 施加状态" : "")
      );
    const result = battleResultLine([event], name, skill);
    if (result) return result;
  }
  const text = log
    ? event.message.replace(/[\w.-]+(?::[\w.-]+)*/g, (id) =>
        log.units.some((u) => u.monsterCardId && u.id === id) ? name(id) : id,
      )
    : event.message;
  return readableMessage(text.replace(/\b(?:hero|replacement)-\d+\b/g, name));
}

export function explorationResult(
  game: GameState,
  events: readonly GameEvent[],
  log: readonly GameEvent[] = events,
) {
  const reports = events.flatMap((e) =>
    e.type === "dungeonUpdated" && e.report ? [e.report] : [],
  );
  const curio = reports.find((r) => r.kind === "curioEnd");
  if (reports.some((r) => r.kind === "discard")) {
    const tossed: string[] = [];
    for (const e of [...log].reverse()) {
      if (e.type !== "dungeonUpdated" || e.report?.kind !== "discard") break;
      tossed.unshift(provisionLabels[e.report.face]);
    }
    if (tossed.length > 1)
      return (
        "本次已弃 " +
        tossed.length +
        " 份 · " +
        tossed.join("、") +
        " · 库存 " +
        (game.dungeon?.explorationSetup?.provisions.length ?? 0) +
        "/16"
      );
  }
  // 合并同一次奇物的收益和防护。跨选择窗口的奖励保留在各自发生时的日志里。
  const lines = events.flatMap((event) => {
    if (event.type === "dungeonUpdated") {
      const r = event.report;
      if (!r && event.message.includes("胜利返回地图"))
        return [
          game.dungeon?.bossQuestVictory
            ? "战斗胜利 · 剩余补给 " +
              (game.dungeon.explorationSetup?.provisions.length ?? 0) +
              " 份，可核对返程收益"
            : "战斗胜利，返回地图",
        ];
      if (
        !r &&
        /宝藏奖励|Curio 抽到|Curio：(?:bleed|blight|获得补给|未获得新状态|buff|debuff|stun)/i.test(
          event.message,
        )
      )
        return [playerEvent(game, event)];
      if (!r && event.message.includes(" · 伤口 ") && event.message.includes(" → "))
        return [playerEvent(game, event)];
      if (!r && event.message.includes("Trap：d10=")) {
        const [actorId, detail] = event.message.split(" Trap：");
        const hero = game.dungeon?.heroes.find((h) => h.id === actorId);
        const outcome = detail?.split("；")[1]?.split("（DL")[0];
        if (!hero || !outcome) return [playerEvent(game, event)];
        const hp =
          hero.life !== undefined && hero.wounds !== undefined
            ? " · 生命 " + Math.max(0, hero.life - hero.wounds) + "/" + hero.life
            : "";
        return [partyName(game, hero.id) + " · 陷阱" + outcome + hp];
      }
      if (!r || !["curioGold", "curioEnd", "guard", "hazard", "discard"].includes(r.kind))
        return [];
      if (r.kind === "curioGold" && r.actorId === curio?.actorId) return [];
      if (r.kind === "curioEnd") {
        const gold = reports.flatMap((g) =>
          g.kind === "curioGold" && g.actorId === r.actorId ? [`金币 ${g.from} → ${g.to}`] : [],
        );
        if (gold.length)
          return [
            [
              partyName(game, r.actorId),
              r.card,
              r.acquisition?.replace(/\b(?:hero|replacement)-\d+\b/g, (id) => partyName(game, id)),
              r.prevented > 0 && `火把抵消 ${r.prevented} 项负面效果`,
              ...gold,
              r.interrupted ? "英雄阵亡，取消剩余效果" : r.inRoom && "房间已清理",
            ]
              .filter(Boolean)
              .join(" · "),
          ];
      }
    } else if (
      ![
        "heroHealthResolved",
        "heartAttack",
        "resolveTested",
        "provisionConsumed",
        "diseaseAcquired",
      ].includes(event.type)
    )
      return [];
    return [playerEvent(game, event)];
  });
  if (curio) {
    const offset = [...log]
      .reverse()
      .findIndex(
        (e) =>
          e.type === "dungeonUpdated" &&
          e.report?.kind === "curioDraw" &&
          e.report.card === curio.card,
      );
    const first = log[log.length - offset - 1];
    if (
      first?.type === "dungeonUpdated" &&
      first.report?.kind === "curioDraw" &&
      first.report.actorId === curio.actorId
    ) {
      const from = first.report.startingStress,
        to = game.dungeon?.heroes.find((h) => h.id === curio.actorId)?.stress;
      if (from !== undefined && to !== undefined && from !== to)
        lines.unshift("压力 " + from + " → " + to);
    }
    if (offset >= 0) {
      const chain = log.slice(log.length - offset);
      const ordered = chain
        .filter(
          (e) =>
            e.type === "diseaseAcquired" ||
            (e.type === "dungeonUpdated" &&
              (e.report?.kind === "curioGold" ||
                /Curio 抽到|Curio：(?:bleed|blight|获得补给|未获得新状态|buff|debuff|stun)/i.test(
                  e.message,
                ))),
        )
        .map((e) => playerEvent(game, e));
      lines.splice(
        lines[0]?.startsWith("压力 ") ? 1 : 0,
        0,
        ...ordered.filter((t) => !t.includes("金币") || !lines.some((s) => s.includes("金币"))),
      );
    }
  }
  return [...new Set(lines)].join(" ｜ ");
}
