import "../web-catalogs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { HamletEventSection } from "../../../src/dungeon-sandbox/hamlet/hamlet-event-section";
import { COLLECTOR_I_SCRIPT_ID, createCoreDungeonQuest } from "@ddbg/engine";
import { buildingClosures } from "../../../src/dungeon-sandbox/hamlet/building-closures";
import { actThreeCompleteFixture } from "../../../../../packages/engine/tests/helpers/act-three-complete";
import {
  coreParty,
  coreQuestSources,
} from "../../../../../packages/engine/tests/helpers/core-quest";
import { ruinsActReadyFixture } from "../../../../../packages/engine/tests/helpers/ruins-act";
import { useDungeonStore } from "../../../src/dungeon-sandbox/store";
import { dungeonFlowStep } from "../../../src/tabletop/phase/dungeon-flow-step";

// 村庄结果沿用正式战役的卡名目录。开局状态仍由下面的回村夹具提供。
vi.mock("../../../src/dungeon-sandbox/fixture-setup", () => ({
  setup: () => ({ game: { seed: 1, notes: [] } }),
}));

function markup(s = useDungeonStore.getState()) {
  return renderToStaticMarkup(
    <HamletEventSection
      game={s.game}
      dispatch={s.dispatch}
      commands={s.commands}
      events={s.events}
      formal
      pendingChoice={s.game.dungeon?.pending}
    />,
  );
}

it("看守人与村庄事件不改变首领威胁的封锁期限，重叠时保留全部来源", () => {
  const game = createCoreDungeonQuest(40, "quest:p001", "radiant", coreParty, coreQuestSources);
  const d = {
    ...game.dungeon!,
    phase: "inHamlet" as const,
    activeBossThreatScriptId: COLLECTOR_I_SCRIPT_ID,
    hamlet: {
      ...actThreeCompleteFixture().dungeon!.hamlet!,
      day: 2,
      remainingDays: 3,
      phase: "heroActions" as const,
      heroOrder: game.dungeon!.heroes.map((h) => h.id),
      caretaker: "sanitarium",
      blockedBuildings: ["sanitarium", "abbey", "nomadWagon"],
      weekBlockedBuildings: ["abbey"],
    },
  };
  const html = markup({
    ...useDungeonStore.getState(),
    game: { ...game, dungeon: d },
    commands: [],
    events: [],
  });
  expect(html).toContain(
    'data-building="nomadWagon" data-status="威胁封锁" title="威胁封锁 · Collector I"',
  );
  expect(html).toContain(
    'data-building="sanitarium" data-status="今日封锁" title="今日封锁 · 看守人"',
  );
  expect(html).toContain('data-building="abbey" data-status="本周封锁"');
  const overlap = {
    ...d,
    hamlet: { ...d.hamlet, caretaker: "nomadWagon", weekBlockedBuildings: ["nomadWagon"] },
  };
  expect(buildingClosures(overlap).get("nomadWagon")?.detail).toBe(
    "威胁封锁 · Collector I / 本周封锁 · 村庄事件 / 今日封锁 · 看守人",
  );
  expect(
    buildingClosures({ ...overlap, bossCombatThreatCeased: COLLECTOR_I_SCRIPT_ID }).get(
      "nomadWagon",
    )?.label,
  ).toBe("本周封锁");
});

it("III 幕后村庄准备完成：只提供最暗入口，点击后随机抽 1 张并完成最暗出征", () => {
  const previous = useDungeonStore.getState();
  try {
    useDungeonStore.setState({ game: actThreeCompleteFixture(), commands: [], events: [] });
    const before = markup();
    expect(before).toContain('data-testid="enter-darkest-dungeon"');
    expect(before).toContain("随机抽 1 张最暗任务");
    expect(before).not.toContain('data-testid="offer-next-quest"');
    expect(dungeonFlowStep(useDungeonStore.getState().game)).toContain("进入最暗地牢");

    useDungeonStore.getState().dispatch({ type: "enterDarkestDungeon" });
    const pending = useDungeonStore.getState().game.dungeon!.pending!;
    expect(pending.options).toHaveLength(1);
    expect(markup()).not.toContain('data-testid="offer-next-quest"');
    const questId = pending.options[0]!.id;
    expect(["quest:p016", "quest:p017", "quest:p018"]).toContain(questId);
    expect(pending.prompt).toContain("不是 2 选 1");
    expect(pending.prompt).toContain("取消最终战的");
    expect(useDungeonStore.getState().commands).toHaveLength(1);

    useDungeonStore.getState().dispatch({
      type: "resolveChoice",
      choiceId: pending.id,
      optionId: questId,
    });
    const d = useDungeonStore.getState().game.dungeon!;
    expect(d.phase).toBe("awaitingProvisions");
    expect(d.questDistribution!.questId).toBe(questId);
    expect(d.rooms).toHaveLength(16);
    expect(d.darkest?.monsterDeck).toHaveLength(26);
    expect(d.trinkets!.level).toBe(3);
    expect(useDungeonStore.getState().commands.map((c) => c.type)).toEqual([
      "enterDarkestDungeon",
      "resolveChoice",
    ]);
  } finally {
    useDungeonStore.setState(previous);
  }
});

it("II 级村庄准备完成仍走普通抽取入口，不显示最暗按钮", () => {
  const previous = useDungeonStore.getState();
  try {
    useDungeonStore.setState({
      game: ruinsActReadyFixture(2, "necromancer"),
      commands: [],
      events: [],
    });
    // 该夹具仍在回村完成后、未抽村庄事件；准备完成态由按钮分支判定。
    const game = useDungeonStore.getState().game;
    useDungeonStore.setState({
      game: {
        ...game,
        dungeon: {
          ...game.dungeon!,
          hamlet: {
            deck: ["hamlet_event:p001"],
            permanentlyRemoved: [],
            active: null,
            last: "hamlet_event:p001",
            phase: "preparationComplete",
            preparationDays: 4,
            remainingDays: 0,
            day: 1,
            noCaretaker: false,
            extraBlock: false,
            caretaker: null,
            blockedBuildings: [],
            heroOrder: [],
          },
        },
      },
    });
    const html = markup();
    expect(html).not.toContain('data-testid="enter-darkest-dungeon"');
    expect(html).toContain('data-testid="offer-next-quest"');
  } finally {
    useDungeonStore.setState(previous);
  }
});

it("村庄技能与跳过按钮区分全队结束当天和仅跳过当前英雄", () => {
  const previous = useDungeonStore.getState();
  try {
    useDungeonStore.setState({
      game: createCoreDungeonQuest(40, "quest:p001", "radiant", coreParty, coreQuestSources),
      commands: [],
      events: [],
    });
    const dispatch = useDungeonStore.getState().dispatch;
    dispatch({ type: "establishImminentThreat" });
    dispatch({ type: "rollDungeonProvisions" });
    while (useDungeonStore.getState().game.dungeon!.pending) {
      const p = useDungeonStore.getState().game.dungeon!.pending!;
      dispatch({ type: "resolveChoice", choiceId: p.id, optionId: p.options[0]!.id });
    }
    dispatch({ type: "leaveDungeon" });
    const leavePending = useDungeonStore.getState().game.dungeon!.pending!;
    dispatch({ type: "resolveChoice", choiceId: leavePending.id, optionId: "agree" });
    for (const type of [
      "summarizeDungeonQuest",
      "beginReturnToHamlet",
      "finishReturnToHamlet",
      "drawHamletEvent",
      "rollHamletCaretaker",
    ] as const) {
      dispatch({ type });
    }
    const html = markup();
    expect(html).toContain("Zealous Speech：全体压力 −5，结束当天");
    expect(html).toContain("跳过十字军今天的行动");
    expect(html).not.toContain("跳过修女今天的行动");
  } finally {
    useDungeonStore.setState(previous);
  }
});
