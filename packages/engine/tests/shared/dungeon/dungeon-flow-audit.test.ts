import { describe, expect, it } from "vitest";
import layouts from "../../../../data/normalized/corebox/dungeon_layouts.json";
import stats from "../../../../data/normalized/corebox/hero_stat.json";
import catalog from "../../../../data/normalized/corebox/virtue_affliction.json";
import { questDistributionById } from "../../../../data/src/shared/quests/basic-quests";
import { scoutRestSchema } from "../../../../data/src/shared/quests/scout-rest";
import { questMapP001 } from "../../../../data/tests/helpers/quest-map-p001";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import type { ResolveCard } from "../../../src/shared/core/pressure";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import { dungeonProvisionWindow } from "../../../src/shared/dungeon/dungeon-provision-window";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

const stances = ["aggressive", "defensive", "ranged", "support"] as const;
const heroes = ["CRUSADER", "HELLION", "HIGHWAYMAN", "VESTAL"].map((name, i) => {
  const stat = stats.cards.find((c) => c.level === 1 && c.name === name)!;
  return {
    id: `hero-${i}`,
    stance: stances[i]!,
    level: stat.level,
    life: stat.life,
    attributesVerified: stat.attributesVerified,
    wounds: 6,
    stress: 2,
  };
});

function ok(state: GameState, command: Command) {
  const res = applyCommand(state, command);
  expect(
    res.events.some((e) => e.type === "commandRefused"),
    JSON.stringify(res.events),
  ).toBe(false);
  return res;
}

describe("核心盒地牢探索、补给窗口、扎营与第四幕回村流程", () => {
  it("环路地图未走过的走廊边按探索判定并掷探索骰，不误判为折返", () => {
    const cycleLayout = layouts.layouts.find((c) => c.id === "quest_map:p004")!;
    const distribution = questDistributionById("quest:p004");
    const base = createDungeonSandbox(
      17,
      cycleLayout,
      distribution,
      "standard",
      "S",
      heroes,
      catalog.cards as ResolveCard[],
      {
        dungeonLevel: 1,
        light: 5,
        provisions: [
          { id: "t1", face: "tool" },
          { id: "t2", face: "tool" },
          { id: "t3", face: "tool" },
          { id: "t4", face: "tool" },
          { id: "f1", face: "food" },
          { id: "f2", face: "food" },
        ],
      },
    );
    const d = base.dungeon!;
    // 动态找图中任意一条环边 (u, v)：令所有节点均在 visited 中，但仅省略 (u, v) 不入 traversedCorridors
    const lastEdge = cycleLayout.edges[cycleLayout.edges.length - 1]!;
    const u = lastEdge[0]!;
    const v = lastEdge[1]!;
    const otherEdges = cycleLayout.edges
      .slice(0, -1)
      .map(([a, b]) => [a, b] as readonly [string, string]);
    const atU: GameState = {
      ...base,
      dungeon: {
        ...d,
        position: u,
        visited: cycleLayout.nodes.map((n) => n.id),
        traversedCorridors: otherEdges,
        rooms: d.rooms.map((r) => ({ ...r, revealed: true, cleared: true })),
      },
    };
    // 经未走过的走廊边 u -> v 行进须出现在探索目标而非折返目标，且触发探索掷骰而非折返直达
    const begun = ok(atU, { type: "beginDungeonExploration" });
    expect(begun.pendingChoice?.options.some((o) => o.id === v)).toBe(true);
    const backtrackAttempt = applyCommand(atU, { type: "beginDungeonBacktrack" });
    expect(backtrackAttempt.pendingChoice?.options.some((o) => o.id === v) ?? false).toBe(false);
    const selected = ok(begun.state, {
      type: "resolveChoice",
      choiceId: begun.pendingChoice!.id,
      optionId: v,
    });
    expect(selected.state.dungeon!.phase).toBe("awaitingHazards");
    const rolled = ok(selected.state, { type: "rollDungeonExploration" });
    expect(rolled.state.dungeon!.exploration?.rolls?.length).toBeGreaterThan(0);
  });

  it("选定探索路线掷骰前以及两颗探索骰结算间隙均开放使用补给，单个骰子待决期间仍锁定", () => {
    const base = createDungeonSandbox(
      31,
      questMapP001,
      questDistributionById("quest:p001"),
      "standard",
      "G",
      heroes,
      catalog.cards as ResolveCard[],
      {
        dungeonLevel: 1,
        light: 3,
        provisions: [
          { id: "food-0", face: "food" },
          { id: "torch-0", face: "torch" },
          { id: "tool-0", face: "tool" },
          { id: "tool-1", face: "tool" },
          { id: "tool-2", face: "tool" },
          { id: "tool-3", face: "tool" },
        ],
      },
    );
    const begun = ok(base, { type: "beginDungeonExploration" });
    const routed = ok(begun.state, {
      type: "resolveChoice",
      choiceId: begun.pendingChoice!.id,
      optionId: "D",
    });
    expect(routed.state.dungeon!.phase).toBe("awaitingHazards");
    expect(dungeonProvisionWindow(routed.state.dungeon!)).toBe(true);

    // 掷探索骰前允许吃食物回血（Food 治疗 1 点伤口：6 -> 5）
    const fedBeforeRoll = ok(routed.state, {
      type: "useProvision",
      provisionId: "food-0",
      targetId: "hero-0",
      effect: "heal",
    });
    expect(fedBeforeRoll.state.dungeon!.heroes[0]!.wounds).toBe(5);

    // 掷出探索骰后，处于挑下一颗骰子的间隙（dungeon-die:*）也允许点亮火把
    const rolled = ok(fedBeforeRoll.state, { type: "rollDungeonExploration" });
    expect(rolled.pendingChoice?.id.startsWith("dungeon-die:")).toBe(true);
    expect(dungeonProvisionWindow(rolled.state.dungeon!)).toBe(true);

    const litBetweenDice = ok(rolled.state, {
      type: "useProvision",
      provisionId: "torch-0",
      targetId: "hero-0",
      effect: "raiseLight",
    });
    expect(litBetweenDice.state.dungeon!.explorationSetup!.light).toBe(4);
    expect(litBetweenDice.pendingChoice?.id.startsWith("dungeon-die:")).toBe(true);

    // 选中单颗危险骰进入具体结算（如 Darkness 待选）时，补给窗口关闭
    const pickedDie = ok(litBetweenDice.state, {
      type: "resolveChoice",
      choiceId: litBetweenDice.pendingChoice!.id,
      optionId: "hero-0:1",
    });
    expect(pickedDie.pendingChoice?.id.startsWith("dungeon-hazard:")).toBe(true);
    expect(dungeonProvisionWindow(pickedDie.state.dungeon!)).toBe(false);
  });

  it("最暗地牢 20 点扎营集中分配给单名英雄超过 12 点治疗时正常通过 Schema 校验", () => {
    const s = createCoreDungeonQuest(11, "quest:p016", "standard", coreParty, coreQuestSources);
    const campRoom = s.dungeon!.rooms.find((r) => r.kind === "lair")!;
    const ready: GameState = {
      ...s,
      dungeon: {
        ...s.dungeon!,
        phase: "ready",
        position: campRoom.id,
        heroes: s.dungeon!.heroes.map((h, i) => ({
          ...h,
          life: 24,
          wounds: i === 0 ? 18 : 0,
          stress: i === 0 ? 6 : 0,
        })),
        rooms: s.dungeon!.rooms.map((r) =>
          r.id === campRoom.id ? { ...r, revealed: true, cleared: true } : r,
        ),
      },
    };
    const restStarted = ok(ready, { type: "restDungeon" });
    let state = ok(restStarted.state, {
      type: "resolveChoice",
      choiceId: restStarted.pendingChoice!.id,
      optionId: "collective",
    }).state;
    // 给同一名英雄分配 16 点治疗 + 4 点减压 = 20 点（单人治疗 > 12）
    for (let i = 0; i < 16; i++) {
      state = ok(state, {
        type: "resolveChoice",
        choiceId: state.dungeon!.pending!.id,
        optionId: "heal:0",
      }).state;
    }
    for (let i = 0; i < 4; i++) {
      state = ok(state, {
        type: "resolveChoice",
        choiceId: state.dungeon!.pending!.id,
        optionId: "stress:0",
      }).state;
    }
    expect(state.dungeon!.rest!.used).toBe(true);
    expect(state.dungeon!.heroes[0]!.wounds).toBe(2);
    expect(state.dungeon!.heroes[0]!.stress).toBe(2);
    expect(scoutRestSchema.safeParse(state.dungeon!.rest).success).toBe(true);
  });

  it("第四幕最暗地牢击败中途首领后回村不因 8 张最暗普通房卡池误拒，并可衔接终局四天准备", () => {
    const game = createCoreDungeonQuest(19, "quest:p016", "standard", coreParty, coreQuestSources);
    const exited: GameState = {
      ...game,
      dungeon: {
        ...game.dungeon!,
        phase: "exited",
        bossQuestVictory: true,
        explorationSetup: {
          ...game.dungeon!.explorationSetup!,
          provisions: [],
        },
      },
    };
    const summarized = ok(exited, { type: "summarizeDungeonQuest" }).state;
    const begunReturn = ok(summarized, { type: "beginReturnToHamlet" }).state;
    const returned = ok(begunReturn, { type: "finishReturnToHamlet" }).state;
    expect(returned.dungeon!.phase).toBe("inHamlet");
    const finalPrep = ok(returned, { type: "beginFinalPreparation" }).state;
    expect(finalPrep.dungeon!.hamlet?.finalPreparation).toBe(true);
    expect(finalPrep.dungeon!.hamlet?.preparationDays).toBe(4);
  });
});
