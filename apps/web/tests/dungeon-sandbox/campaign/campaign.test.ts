import "../web-catalogs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  battleProvisionEffects,
  computeRuleStateDigest,
  createCompactQuestSave,
  prepareCompactQuestSave,
  canLeaveDungeon,
  applyCommand,
  createQuestSave,
  nextBossExpeditionRegion,
  stagecoachWaitingTokens,
  type GameEvent,
  type QuestStart,
} from "@ddbg/engine";
import { taskSources } from "../../../src/dungeon-sandbox/task-sources";
import { campaignAction } from "../../../src/dungeon-sandbox/campaign-action";
import { playerEvent } from "../../../src/dungeon-sandbox/player-event";
import { FormalDungeonExplorationView } from "../../../src/dungeon-sandbox/formal/formal-dungeon-exploration-view";
import { pressureRisk } from "../../../src/dungeon-sandbox/expedition/exploration-overview";
import { endingHighlight } from "../../../src/dungeon-sandbox/quest-return/ending-highlight";
import { replayQuest } from "../../../src/dungeon-sandbox/save/quest-replay";
import { coreMissions } from "./core";
import { mixedMissions } from "./mixed";
import { playMissions, pending, type Progress } from "./player";
import { core, mixed, openCampaign } from "./starts";

function storage(start: QuestStart) {
  return (player: Progress, version: 1 | 2 = 2): Progress => {
    const { commands, game } = player;
    const save =
      version === 1
        ? createQuestSave(start, commands, game, taskSources)
        : createCompactQuestSave(start, commands, game, taskSources);
    const reply = replayQuest({ kind: "load", json: JSON.stringify(save) });
    if (reply.kind !== "load") throw new Error("缺少读档结果");
    const { loaded } = reply;
    expect(save.version).toBe(version);
    expect(loaded.commands).toEqual(commands);
    expect(loaded.journal).toEqual(player.journal);
    expect(loaded.revealedInitiative).toEqual(player.revealedInitiative);
    expect(loaded.eventLog).toEqual(player.eventLog);
    expect(computeRuleStateDigest(loaded.game)).toBe(computeRuleStateDigest(game));
    return loaded;
  };
}

// 在发放奖励的步骤检查每幕任务，不依赖页面中额外的统计状态。
function campaign(
  start: QuestStart,
  missions: Parameters<typeof playMissions>[1],
  quick: boolean,
  observe: (p: Progress) => Progress,
) {
  const acts: number[] = [];
  let bossWins = 0;
  let awarded = false;
  let previous: Progress = openCampaign(start);
  let routes = 0,
    exits = 0;
  const returns = new Set<string>();
  const final = playMissions(previous, missions, quick, (p) => {
    const d = p.game.dungeon!;
    const command = p.commands.at(-1)!;
    if (
      !quick &&
      command.type === "resolveChoice" &&
      command.choiceId.startsWith("dungeon-route:") &&
      d.phase === "awaitingHazards" &&
      !pending(p.game) &&
      d.exploration &&
      !d.exploration.rolls
    ) {
      routes++;
      if (checkRoute(p)) exits++;
    }
    if (!quick && command.type === "summarizeDungeonQuest") {
      const combined = campaignAction(previous, command, false, "returnIfReady");
      const stopped = pending(p.game) || d.heroes.some((h) => h.resolveCardId || h.dead);
      const manual = stopped ? p : campaignAction(p, { type: "beginReturnToHamlet" }, false);
      expect(combined.commands).toHaveLength(previous.commands.length + (stopped ? 1 : 2));
      expect(combined.commands).toEqual(manual.commands);
      expect(combined.eventLog).toEqual(manual.eventLog);
      expect(computeRuleStateDigest(combined.game)).toEqual(computeRuleStateDigest(manual.game));
      returns.add(stopped ? "等待选择" : "续接回村");
    }
    const paid = d.questSummary?.awarded === true;
    if (paid && !awarded) {
      const record = p.journal.quests.at(-1)!;
      expect(record.cleared).toBe(d.rooms.filter((room) => room.cleared).length);
      expect(record.xp).toBe(d.questSummary!.xpPerHero);
      acts.push(d.darkest ? 4 : (d.campaignLevel ?? 1));
      if (d.bossQuestVictory) bossWins++;
    }
    awarded = paid;
    previous = observe(p);
    return previous;
  });
  if (!quick) {
    expect([routes, exits]).toEqual(start === core ? [31, 12] : [25, 8]);
    if (start === core) expect(returns).toEqual(new Set(["等待选择", "续接回村"]));
  }
  expect(acts).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
  expect(bossWins).toBe(4);
  return final;
}

function victory({ game, commands }: Progress, count: number) {
  expect(commands).toHaveLength(count);
  expect(game.dungeon?.campaignVictory).toBe(true);
  expect(game.dungeon?.campaignFailure).toBeUndefined();
  expect(game.dungeon?.finalFormSequence?.completedForms).toEqual([
    "ancestor2",
    "gestatingHeart",
    "heartOfDarkness",
  ]);
  expect(game.battle?.encounter?.turn).toMatchObject({ type: "finished", outcome: "victory" });
  expect(commands.filter((c) => c.type === "joinPreparedReplacements")).toHaveLength(2);
}

it("核心盒从首趟任务跨三幕，读回 v1 后可通关，耗尽替补的分支保留失败终局", () => {
  const restore = storage(core);
  let fork: Progress | undefined;
  const tavern: string[] = [];
  const won = campaign(core, coreMissions, false, (p) => {
    if (p.commands.length === 1031 || p.commands.length === 1032) {
      const lines = p.eventLog.map((e) => playerEvent(p.game, e));
      tavern.push(lines.find((s) => s.includes("酒馆 I：压力 −6")) ?? "");
    }
    if (p.commands.length !== 1280) return p;
    expect(stagecoachWaitingTokens(p.game.dungeon!)).toBe(0);
    expect(p.game.dungeon?.position).toBe("D");
    fork = restore(p, 1);
    return fork;
  });
  victory(restore(won), 2468);
  expect(won.journal.losses?.map((l) => l.where)).toContainEqual(
    expect.stringContaining("C → A 途中"),
  );
  expect(won.journal.losses?.at(-1)?.cause).toContain("死门骰骷髅");
  expect(won.journal.quests[2]?.bossName).toContain("Collector");
  const death = won.eventLog.findIndex(
    (e) => e.type === "heroHealthResolved" && e.resolution.deathblow,
  );
  const dice = won.eventLog.slice(death - 2, death + 1).map((e) => playerEvent(won.game, e));
  expect(dice[0]).toContain("攻击伤害");
  expect(dice[1]).toContain("技能压力");
  expect(dice[2]).toContain("承受暴击");
  expect(endingHighlight(won.game, won.eventLog)?.text).toContain("落空");
  expect(tavern).toEqual([
    "恶女 · 酒馆 I：压力 −6 · 实付 3 金",
    "恶女 · 酒馆 I：压力 −6 · 实付 3 金",
  ]);
  if (!fork) throw new Error("没有抵达两次替补后的岔路");
  // 经已走过的走廊在 D 与起点间往返，每段按规则支付压力，直至需要第三次替补。
  let lost = fork;
  for (let n = 0; n < 14; n++) {
    lost = campaignAction(lost, { type: "beginDungeonBacktrack" }, false);
    const choice = pending(lost.game)!;
    expect(choice.id).toMatch(/^dungeon-backtrack:/);
    if (n === 3 || n === 13) {
      const d = lost.game.dungeon!;
      const risk = pressureRisk(
        d,
        d.heroes.find((h) => h.id === "hero-2")!,
        1,
      );
      expect(risk.stress).toBe(10);
      expect(risk.label).toContain(n === 3 ? "意志检定" : "心脏病");
    }
    const to = n % 2 ? "D" : "S";
    expect(choice.options.some((o) => o.id === to)).toBe(true);
    lost = campaignAction(
      lost,
      { type: "resolveChoice", choiceId: choice.id, optionId: to },
      false,
    );
  }
  expect(lost.game.dungeon?.phase).toBe("awaitingReplacement");
  expect(lost.game.dungeon?.replacementResume).toBe("backtracking");
  expect(lost.game.dungeon?.heroes.some((hero) => hero.dead)).toBe(true);
  expect(lost.game.dungeon?.campaignFailure).toBeUndefined();
  lost = campaignAction(lost, { type: "prepareReplacementHero" }, false);
  expect(lost.commands).toHaveLength(1309);
  const read = restore(lost);
  expect(read.game.dungeon?.campaignFailure).toBe("noWaitingHeroes");
  expect(read.journal.losses?.at(-1)?.cause).toContain("心脏病");
  expect(endingHighlight(read.game, read.eventLog)?.text).toContain("强盗压力达到 10，心脏病阵亡");
  expect(won.game.dungeon?.campaignVictory).toBe(true);
}, 120_000);

it("四包 Stygian 同步核对手动与快速日志，形态交接和确认前读回，胜利终局可复核", () => {
  const restore = storage(mixed);
  const manual = campaign(mixed, mixedMissions, false, (p) => p);
  const checkpoints: number[] = [];
  const bossRegions: string[] = [];
  let confirmation: { step: number; region: string } | undefined;
  let actions = 0;
  let dangerStops = 0;
  const quick = campaign(mixed, mixedMissions, true, (p) => {
    actions++;
    const b = p.game.battle;
    if (
      b?.pending?.type === "turnStartProvision" &&
      !b.provisions?.some((item) => battleProvisionEffects(item).length)
    ) {
      const actorId = b.pending.actorId;
      const hero = b.entities.find((e) => e.id === actorId && e.side === "hero")!;
      const wounds =
        hero.statusStacks
          ?.filter((s) => s.kind === "bleed" || s.kind === "blight")
          .reduce((sum, s) => sum + (s.amount ?? 0), 0) ?? 0;
      expect(wounds).toBeGreaterThan(0);
      expect(hero.wounds + wounds).toBeGreaterThanOrEqual(hero.life!);
      dangerStops++;
    }
    const dungeon = p.game.dungeon!;
    if (confirmation) {
      expect(p.commands.length).toBe(confirmation.step + 1);
      expect(dungeon.bossExpeditionRegion).toBe(confirmation.region);
      expect(dungeon.monsterPool?.location).toBe(confirmation.region);
      confirmation = undefined;
    }
    if (
      dungeon.pending?.id.startsWith("hamlet-next-quest:") &&
      dungeon.nextQuestOffers?.[0] === "quest:p019"
    ) {
      const region = nextBossExpeditionRegion(dungeon, "quest:p019")!;
      bossRegions.push(region);
      confirmation = { step: p.commands.length, region };
    }
    const form = p.game.dungeon?.finalFormSequence;
    const turn = p.game.battle?.encounter?.turn;
    if (
      (form?.status === "awaitingDeployment" &&
        form.completedForms.length > 0 &&
        p.commands.at(-1)?.type === "finishDungeonBattle") ||
      (form?.status === "fighting" &&
        form.completedForms.length === 2 &&
        turn?.type === "finished" &&
        turn.outcome === "victory")
    ) {
      expect(p.game.dungeon?.campaignVictory).toBeFalsy();
      checkpoints.push(p.commands.length);
      return restore(p);
    }
    return p;
  });
  expect(checkpoints).toEqual([2867, 2933, 3062]);
  expect(bossRegions).toEqual(["weald", "cove", "cove"]);
  expect(quick.journal.quests.slice(0, 2)).toMatchObject([
    { name: "Circle of Witches", cleared: 1, xp: 0 },
    { name: "Deep Horrors", cleared: 2, xp: 1 },
  ]);
  // 只允许额外停在即将进入死门或已有死门的持续伤害前。
  expect(dangerStops).toBe(19);
  expect(actions - dangerStops).toBe(2554);
  expect(quick.commands).toEqual(manual.commands);
  expect(quick.journal).toEqual(manual.journal);
  expect(computeRuleStateDigest(quick.game)).toBe(computeRuleStateDigest(manual.game));
  const end = restore(quick);
  victory(end, 3063);
  expect(end.journal.losses).toMatchObject([
    { name: "PLAGUE DOCTOR", step: 1974, successor: "CRUSADER" },
    { name: "HELLION", step: 2512, successor: "HIGHWAYMAN" },
  ]);
  expect(end.journal.finals?.map((f) => f.round)).toEqual([7, 3, 6]);
  expect(end.journal.quests.some((q) => q.balance?.exchange === 7)).toBe(true);
  expect(end.journal.quests.at(-1)?.step).toBeLessThan(2683);
  expect(endingHighlight(end.game, end.eventLog)).toEqual({
    label: "致胜一击",
    text: "麻风剑客用 Chop 造成 18 点伤害，击败 Heart of Darkness。",
  });
  expect(endingHighlight(end.game, [])).toBeUndefined();
  // 另一条历史路线由回合开始的持续伤口结束，上一名英雄的技能不能获得击杀归属。
  const death = [...end.eventLog].reverse().find((e) => e.type === "casualtyRemoved");
  const target = death?.battleLog?.units[0];
  if (!death || !target) throw new Error("缺少末形态离场记录");
  const dot: GameEvent[] = [
    { type: "turnStarted", actorId: target.id, round: 6, message: "开始回合" },
    {
      type: "statusTurnStarted",
      entityId: target.id,
      woundAmounts: [4],
      stunned: false,
      message: "状态结算",
      battleLog: { round: 6, units: [{ ...target, from: 3, to: 0 }] },
    },
    death,
  ];
  expect(endingHighlight(end.game, [...end.eventLog, ...dot])).toEqual({
    label: "致胜结算",
    text: "Heart of Darkness 在回合开始时因状态效果受到 4 点伤口，生命 3 → 0。",
  });
  expect(endingHighlight(end.game, dot.slice(0, -1))).toBeUndefined();
  const history = replayQuest({
    kind: "history",
    input: prepareCompactQuestSave(mixed, quick.commands, quick.game),
  });
  if (history.kind !== "history") throw new Error("无法读取战役历史");
  expect(history.history.slice(-200).map((e) => e.event)).toEqual(end.eventLog);
  expect(history.history.at(-1)?.step).toBe(3063);
  const first = history.history[0]!;
  expect(first.step).toBe(1);
  expect(playerEvent(end.game, first.event)).toMatch(/迫近威胁.*Brigand Pounder/);
}, 120_000);

// 对每个已定路线、尚未掷骰的真实场景核对正式界面。仅在副本中试发撤离并取消。
function checkRoute({ game, events, commands }: Progress) {
  const canLeave = canLeaveDungeon(game);
  const html = renderToStaticMarkup(
    createElement(FormalDungeonExplorationView, {
      game,
      events,
      commands,
      formal: true,
      dispatch: () => {},
      reset: () => {},
      pendingChoice: pending(game),
    }),
  );
  expect(html).toContain("掷探索骰并开始结算");
  expect(html).toContain(
    `<title>已选目的地 ${game.dungeon!.exploration!.to} · 队伍尚未抵达</title>`,
  );
  expect(/<button[^>]*>离开地牢<\/button>/.test(html)).toBe(canLeave);
  if (!canLeave) return false;
  const leaving = applyCommand(game, { type: "leaveDungeon" });
  const cancel = applyCommand(leaving.state, {
    type: "resolveChoice",
    choiceId: leaving.pendingChoice!.id,
    optionId: "decline",
  });
  expect(cancel.state.dungeon?.exploration).toEqual(game.dungeon?.exploration);
  expect(cancel.state.dungeon?.cursor).toBe(game.dungeon?.cursor);
  return true;
}
