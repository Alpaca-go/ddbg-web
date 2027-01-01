import "../dungeon-sandbox/web-catalogs";
import { expect, it } from "vitest";
import {
  campaignEvents,
  createCoreDungeonQuest,
  resolveHeroHealth,
  type GameEvent,
  type GameState,
} from "@ddbg/engine";
import { trinketBattle } from "../../../../packages/engine/tests/helpers/trinket-battle";
import { coreParty } from "../../../../packages/engine/tests/helpers/core-quest";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { motionPath, moveFrames } from "../../src/battle/piece-motion";
import { tacticalMap } from "../../src/battle/tactical-map";
import { tableMoment, virtueResults } from "../../src/tabletop/sections/table-moment";
import { cueForAction } from "../../src/tabletop/sections/table-sound";
import { journeyResults, rollReceipt } from "../../src/dungeon-sandbox/expedition/journey-results";
import { throwsFor } from "../../src/dice/throws";

const {
  state: { battle },
} = trinketBattle([]);
const quest = createCoreDungeonQuest(15, "quest:p001", "standard", coreParty, taskSources);
const game: GameState = { ...quest, battle };
const action = (events: readonly GameEvent[]) =>
  ({ kind: "live", before: game, events, command: { type: "drawInitiative" } }) as const;

it("普通移动保留中间格，击退用强制位移，传送在两端淡出再现", () => {
  const move = (event: GameEvent) =>
    action(
      campaignEvents(game, {
        state: {
          ...game,
          battle: {
            ...battle,
            entities: battle.entities.map((e) => (e.id === "h0" ? { ...e, areaId: "b" } : e)),
          },
        },
        events: [event],
      }),
    );
  const normal = move({
    type: "heroMoved",
    actorId: "h0",
    from: "a",
    to: "b",
    path: ["c", "b"],
    mustMove: false,
    message: "",
  });
  expect(motionPath(normal, "h0")).toEqual({ route: ["a", "c", "b"], forced: false });
  const push = move({
    type: "shuffleResolved",
    entityId: "h0",
    path: ["b"],
    stanceSteps: 0,
    message: "",
  });
  expect(motionPath(push, "h0")).toEqual({ route: ["a", "b"], forced: true });
  expect(cueForAction(push, [])).toBe("step");
  const map = tacticalMap(
    battle.areas.map((a) => ({ ...a, teleporter: true as const })),
    undefined,
    [],
  );
  const frames = moveFrames(map, ["a", "b"], { x: 2, y: 8 }, { x: 8, y: 8 }, 10, 10, true);
  expect(frames.map((f) => f.opacity)).toEqual([1, 0, 0, 1]);
  expect(frames.at(-1)?.transform).toContain("translate(0px,0px)");
});

it("第 4 轮提醒，胜利仅在正式提交时出现，撤销和普通提交都不重放", () => {
  const last = { ...game, battle: { ...battle, encounter: { ...battle.encounter, round: 4 } } };
  expect(tableMoment(last, action([{ type: "roundStarted", message: "", round: 4 }]))?.title).toBe(
    "最后一轮",
  );
  const end = {
    ...game,
    battle: {
      ...battle,
      encounter: { ...battle.encounter, turn: { type: "finished", outcome: "victory" } as const },
    },
  };
  expect(tableMoment(end, { ...action([]), kind: "preview" })).toBeUndefined();
  const commit = { kind: "commit", actor: "h0" } as const;
  expect(tableMoment(end, commit)?.title).toBe("战斗胜利");
  expect(tableMoment(game, commit)).toBeUndefined();
  expect(cueForAction(commit, [])).toBeUndefined();
  const undo = { kind: "undo", command: { type: "drawInitiative" } } as const;
  expect(tableMoment(end, undo)).toBeUndefined();
  expect(cueForAction(undo, [], "hit")).toBeUndefined();
  expect(cueForAction(undefined, [], "hit")).toBeUndefined();
});

it("首领开战、新形态与后续行动区分显示", () => {
  const cardId = "monster_medium:p089";
  const boss = {
    ...game,
    battle: {
      ...battle,
      entities: battle.entities.map((e) => (e.id === "m" ? { ...e, monsterCardId: cardId } : e)),
    },
  };
  const start = { ...action([]), before: quest };
  expect(tableMoment(boss, start)?.boss).toBe("m");
  expect(tableMoment(boss, { ...start, before: boss })).toBeUndefined();
  const event: GameEvent = {
    type: "dungeonUpdated",
    message: "",
    report: { kind: "formDeployed", ordinal: 2, total: 4, cardId, monsterCount: 3 },
  };
  expect(tableMoment(boss, { ...start, events: [event] })?.title).toBe("新形态 · 2 / 4");
});

it("按真实死门判定区分进入、幸存、阵亡与治疗", () => {
  const hit = { type: "wounds", amounts: [1] } as const;
  const heal = { type: "heal", amount: 2 } as const;
  for (const [wounds, effect, face, title] of [
    [3, hit, undefined, "进入死亡之门"],
    [4, hit, "blank", "死门幸存"],
    [4, hit, "skull", "阵亡"],
    [4, heal, undefined, "脱离死门"],
  ] as const) {
    const resolution = resolveHeroHealth({ life: 4, wounds, dead: false }, effect, face);
    if (resolution.status !== "resolved") throw Error("死门结算失败");
    expect(
      tableMoment(
        game,
        action([{ type: "heroHealthResolved", message: "", entityId: "h0", effect, resolution }]),
      )?.title,
    ).toContain(title);
  }
});

it("村庄事件只投引擎返回的点数，平手时列出所有获益者", () => {
  const cards = quest.dungeon!.resolveCards.filter((c) => c.role === "virtue");
  const rolls = quest.dungeon!.heroes.map((h, i) => ({
    heroId: h.id,
    roll: i < 2 ? 8 : 3,
    ...(i < 2 && { cardId: cards[i]!.id }),
  }));
  const result: GameEvent = { type: "dungeonUpdated", message: "", hamletRolls: rolls };
  expect(throwsFor({ type: "drawHamletEvent" }, [result], quest)[0]?.values).toEqual([
    "8",
    "8",
    "3",
    "3",
  ]);
  expect(virtueResults(quest, [result])?.split("、")).toHaveLength(2);
  for (const role of ["virtue", "affliction"] as const) {
    const cardId = quest.dungeon!.resolveCards.find((c) => c.role === role)!.id;
    expect(
      tableMoment(
        game,
        action([{ type: "resolveTested", message: "", entityId: "h0", roll: 4, cardId }]),
      )?.title,
    ).toContain(role === "virtue" ? "美德" : "苦难");
  }
});

it("探索只记录本段已经结清的骰子，重走同一段也清空旧判定", () => {
  const d = quest.dungeon!;
  const route = { from: "S", to: "F", dicePerHero: 1 };
  const heroId = d.heroes[0]!.id;
  const die = { id: heroId + ":1", heroId, face: "trap", resolved: false } as const;
  const rolling = { ...quest, dungeon: { ...d, exploration: { ...route, rolls: [die] } } };
  const event = { type: "dungeonUpdated", message: "" } as const;
  const start = campaignEvents(
    { ...quest, dungeon: { ...d, exploration: route } },
    { state: rolling, events: [event] },
  );
  const done = campaignEvents(rolling, {
    state: { ...quest, dungeon: { ...d, position: "F", exploration: null } },
    events: [{ ...event, trapCheck: { roll: 10, outcome: "miss" } }],
  });
  expect(journeyResults(start).results.size).toBe(0);
  const r = journeyResults([...start, ...done]).results.get(die.id)!;
  expect(rollReceipt(quest, r).text).toBe("d10 10 · 闪避");
  expect(journeyResults([...start, ...done, ...start]).results.size).toBe(0);
  expect(rollReceipt(quest, { ...r, face: "blank", trap: undefined }).short).toBe("平安");
});
