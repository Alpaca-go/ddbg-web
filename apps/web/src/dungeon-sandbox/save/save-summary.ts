import { partyName, playerText } from "../../shared/hero-name";
import {
  stagecoachRoster,
  readFinalFormSequence,
  type GameState,
  type QuestStart,
} from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { campaignParty } from "../campaign-party";
import { adaptQuestMetaFromGame } from "../../tabletop/phase/adapt-quest-meta-from-game";

function nextDecision(game: GameState, brief = false) {
  const d = game.dungeon!,
    battle = game.battle,
    choice =
      d.deathTrinketChoice ??
      d.replacementPreparation?.choice ??
      battle?.pending?.choice ??
      d.pending;
  const pool = battle?.trinkets ?? d.trinkets;
  const incoming = pool?.cards.find((c) => c.id === pool.incoming?.cardId);
  const effects = d.heroes.flatMap((h) =>
    (
      battle?.entities.find((e) => e.id === h.id)?.statusStacks ??
      h.statusStacks ??
      h.combat?.statusStacks ??
      []
    )
      .filter((s) => s.kind === "bleed" || s.kind === "blight")
      .map(
        (s) =>
          partyName(game, h.id) +
          (s.kind === "bleed" ? "流血" : "腐蚀") +
          s.amount +
          "×" +
          s.remaining,
      ),
  );
  const pending = battle?.pending;
  const task = d.deathTrinketChoice
    ? "待分配 " + partyName(game, d.deathTrinketChoice.actorId!) + " 的遗物"
    : d.replacementPreparation
      ? "准备替补 · " + d.replacementPreparation.choice.prompt
      : d.finalFormSequence?.status === "awaitingDeployment"
        ? "待部署下一形态"
        : choice?.id.startsWith("hamlet-next-quest:")
          ? "待选下一任务"
          : incoming
            ? (choice?.id.startsWith("hamlet-nomad:") ? "已付款 · " : "") +
              "待分配 " +
              incoming.name
            : pending?.type === "heroAttackTrinkets"
              ? "骰面 " + pending.roll + " · 待选攻击饰品"
              : game.trinketChoice
                ? "待选饰品"
                : choice && playerText(game, choice.prompt);
  if (brief) {
    if (task) return task.length <= 72 ? task : phaseLabel(game);
    if (!battle && !d.bossQuestVictory && d.bossExpeditionRegion && d.phase !== "inHamlet")
      return (
        ({ weald: "荒野", cove: "海湾", warrens: "兽窟" } as const)[d.bossExpeditionRegion] +
        "首领 · " +
        (d.roomCards?.active ? "待部署" : d.phase === "awaitingRoom" ? "待处理房间" : "探索中")
      );
    return effects[0] ?? "";
  }
  const gear = pool?.held.map(
    (t) =>
      partyName(game, t.heroId) +
      " · " +
      (pool.cards.find((c) => c.id === t.cardId)?.name ?? "饰品") +
      (t.face === "inverted" ? "（倒置）" : ""),
  );
  return [
    task,
    ...effects,
    gear?.length ? "已装备 " + gear.join("、") : d.phase === "inHamlet" ? "全队未装备饰品" : "",
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 156);
}
function phaseLabel(game: GameState) {
  const d = game.dungeon!;
  if (d.campaignVictory) return "战役胜利";
  if (d.campaignFailure) return "战役失败";
  if (
    d.phase === "awaitingReplacement" &&
    !d.replacementPreparation &&
    stagecoachRoster(game)?.remaining === 0
  )
    return "待确认战败";
  if (d.deathTrinketChoice) return "阵亡 · 遗物待分配";
  if (d.replacementPreparation) return "驿站补员";
  if (d.finalFormSequence?.status === "awaitingDeployment")
    return "最终战暂停 · 已过 " + d.finalFormSequence.completedForms.length + " 个形态";
  if (game.battle) {
    const turn = game.battle.encounter?.turn;
    const current =
      turn?.type === "hero"
        ? partyName(game, turn.actorId)
        : turn?.type === "monster"
          ? "怪物行动"
          : turn?.type === "finished"
            ? "战斗结束"
            : turn
              ? "待抽先攻"
              : "准备开战";
    const risk = campaignParty(game)
      .filter((h) => !h.dead && h.life !== undefined && h.wounds >= h.life)
      .map((h) => partyName(game, h.id) + "死门");
    return [
      d.finalFormSequence ? "最终战" : "战斗",
      game.battle.encounter && "第 " + game.battle.encounter.round + " 轮",
      current,
      ...risk,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (d.finalFormSequence) return "最终战";
  if (d.phase === "inHamlet") return d.hamlet?.day ? "村庄第 " + d.hamlet.day + " 天" : "村庄";
  if (d.phase === "exited" || d.hamletReturn) return "任务结算";
  if (d.phase === "awaitingProvisions") return "出征准备";
  return "地牢探索";
}

export function slotInfo(
  game: GameState,
  start: QuestStart,
  step: number,
  milestone?: string,
  seats?: readonly string[],
) {
  const d = game.dungeon!;
  const meta = adaptQuestMetaFromGame(game);
  const packs = d.contentPacks;
  const party = campaignParty(game);
  if (seats) party.sort((a, b) => seats.indexOf(a.id) - seats.indexOf(b.id));
  const sequence = d.finalFormSequence && readFinalFormSequence(game);
  const next = sequence?.current;
  const name =
    next &&
    (
      {
        ancestor1: "先祖第一形态",
        ancestor2: "先祖第二形态",
        gestatingHeart: "孕育之心",
        heartOfDarkness: "黑暗之心",
      } as const
    )[next.id];
  const phase =
    sequence && next && !d.campaignVictory && !d.campaignFailure
      ? sequence.progress.status === "awaitingDeployment"
        ? (sequence.progress.completedForms.length
            ? "第 " + sequence.progress.completedForms.length + " 战结束 · "
            : "") +
          "待部署" +
          name
        : "第 " +
          (sequence.progress.completedForms.length + 1) +
          " 战 · " +
          name +
          " · " +
          (milestone ?? phaseLabel(game))
      : d.phase === "awaitingReplacement"
        ? phaseLabel(game)
        : (milestone ?? phaseLabel(game));
  return {
    title: new Date().toLocaleString("zh-CN") + " · 种子 " + start.seed + " · " + step + " 步",
    summary: {
      mode: { radiant: "Radiant", standard: "Standard", stygian: "Stygian" }[d.mode],
      packs: packs
        ? roster.contentPacks
            .filter((p) => packs.includes(p.id))
            .map((p) => p.name)
            .join(" + ")
        : "旧版目录",
      quest: meta?.questLabel ?? d.questSummary?.name ?? "任务",
      act: d.darkest || d.finalFormSequence ? "最暗地牢" : "第 " + (d.campaignLevel ?? 1) + " 幕",
      phase,
      gold: game.battle?.loot?.gold ?? d.gold,
      context: nextDecision(game),
      task: nextDecision(game, true),
      party,
    },
  };
}

export type SlotSummary = Omit<ReturnType<typeof slotInfo>["summary"], "context" | "task"> & {
  context?: string;
  task?: string;
};
