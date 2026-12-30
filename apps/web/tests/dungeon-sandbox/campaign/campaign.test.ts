import "../web-catalogs";
import { expect, it } from "vitest";
import {
  computeRuleStateDigest,
  createCampaignQuest,
  createCompactQuestSave,
  createQuestSave,
  drawInitialQuestOffers,
  stagecoachWaitingTokens,
  type QuestStart,
} from "@ddbg/engine";
import { taskSources } from "../../../src/dungeon-sandbox/task-sources";
import { campaignAction } from "../../../src/dungeon-sandbox/campaign-action";
import { replayQuest } from "../../../src/dungeon-sandbox/save/quest-replay";
import { coreMissions } from "./core";
import { mixedMissions } from "./mixed";
import { playMissions, pending, type Progress } from "./player";

const hellion = {
  heroStatId: "hero_stat:core:h02:p003:front",
  stance: "aggressive" as const,
  skillIds: ["hero_skill:core:h02:p025", "hero_skill:core:h02:p031", "hero_skill:core:h02:p022"],
};
const vestal = {
  heroStatId: "hero_stat:core:h05:p009:front",
  stance: "support" as const,
  skillIds: ["hero_skill:core:h05:p088", "hero_skill:core:h05:p094", "hero_skill:core:h05:p097"],
};
const core: QuestStart = {
  seed: 15,
  mode: "radiant",
  contentPacks: ["core"],
  initialQuestDrawMode: "hamlet-quest-draw:ruins-two",
  questId: "quest:p001",
  bossEdgeRooms: true,
  party: [
    hellion,
    {
      heroStatId: "hero_stat:core:h01:p001:front",
      stance: "defensive",
      skillIds: [
        "hero_skill:core:h01:p001",
        "hero_skill:core:h01:p004",
        "hero_skill:core:h01:p016",
      ],
    },
    {
      heroStatId: "hero_stat:core:h04:p007:front",
      stance: "ranged",
      skillIds: [
        "hero_skill:core:h04:p064",
        "hero_skill:core:h04:p067",
        "hero_skill:core:h04:p073",
      ],
    },
    vestal,
  ],
};
const mixed: QuestStart = {
  seed: 27,
  mode: "stygian",
  contentPacks: ["core", "weald", "warrens", "cove"],
  initialQuestDrawMode: "hamlet-quest-draw:split-weald-cove",
  questId: "quest:weald:p002",
  bossEdgeRooms: true,
  wealdHigherQuestOffers: "tasks-v1",
  party: [
    hellion,
    {
      heroStatId: "hero_stat:warrens:h14:p028:front",
      stance: "defensive",
      skillIds: [
        "hero_skill:warrens:h14:p274",
        "hero_skill:warrens:h14:p277",
        "hero_skill:warrens:h14:p289",
      ],
    },
    {
      heroStatId: "hero_stat:core:h07:p013:front",
      stance: "ranged",
      skillIds: [
        "hero_skill:core:h07:p127",
        "hero_skill:core:h07:p130",
        "hero_skill:core:h07:p139",
      ],
    },
    vestal,
  ],
};

function open(s: QuestStart) {
  expect(drawInitialQuestOffers(s.seed, s.contentPacks!, s.initialQuestDrawMode!).offers).toContain(
    s.questId,
  );
  const game = createCampaignQuest(
    s.seed,
    s.questId,
    s.mode,
    s.party,
    taskSources,
    s.contentPacks,
    s.initialQuestDrawMode,
    s.wealdHigherQuestOffers,
  );
  const save = createCompactQuestSave(s, [], game, taskSources);
  const reply = replayQuest({ kind: "load", json: JSON.stringify(save) });
  if (reply.kind !== "load") throw new Error("开局存档无法读取");
  return reply.loaded;
}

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
  const final = playMissions(open(start), missions, quick, (p) => {
    const d = p.game.dungeon!;
    const paid = d.questSummary?.awarded === true;
    if (paid && !awarded) {
      acts.push(d.darkest ? 4 : (d.campaignLevel ?? 1));
      if (d.bossQuestVictory) bossWins++;
    }
    awarded = paid;
    return observe(p);
  });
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
  const won = campaign(core, coreMissions, false, (p) => {
    if (p.commands.length !== 1280) return p;
    expect(stagecoachWaitingTokens(p.game.dungeon!)).toBe(0);
    expect(p.game.dungeon?.position).toBe("D");
    fork = restore(p, 1);
    return fork;
  });
  victory(restore(won), 2468);
  if (!fork) throw new Error("没有抵达两次替补后的岔路");
  // 经已走过的走廊在 D 与起点间往返，每段按规则支付压力，直至需要第三次替补。
  let lost = fork;
  for (let n = 0; n < 14; n++) {
    lost = campaignAction(lost, { type: "beginDungeonBacktrack" }, false);
    const choice = pending(lost.game)!;
    expect(choice.id).toMatch(/^dungeon-backtrack:/);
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
  expect(restore(lost).game.dungeon?.campaignFailure).toBe("noWaitingHeroes");
  expect(won.game.dungeon?.campaignVictory).toBe(true);
}, 120_000);

it("四包 Stygian 同步核对手动与快速日志，形态交接和确认前读回，胜利终局可复核", () => {
  const restore = storage(mixed);
  const manual = campaign(mixed, mixedMissions, false, (p) => p);
  const checkpoints: number[] = [];
  let actions = 0;
  const quick = campaign(mixed, mixedMissions, true, (p) => {
    actions++;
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
  expect(actions).toBe(2554);
  expect(quick.commands).toEqual(manual.commands);
  expect(quick.journal).toEqual(manual.journal);
  expect(computeRuleStateDigest(quick.game)).toBe(computeRuleStateDigest(manual.game));
  victory(restore(quick), 3063);
}, 120_000);
