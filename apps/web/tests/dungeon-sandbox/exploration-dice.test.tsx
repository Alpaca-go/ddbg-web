import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "./web-catalogs";
import { createCoreDungeonQuest, type GameState, type PendingChoice } from "@ddbg/engine";
import { coreParty } from "../../../../packages/engine/tests/helpers/core-quest";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import {
  ExplorationRolls,
  HazardChoice,
  hazardAction,
} from "../../src/dungeon-sandbox/expedition/exploration-dice";
import { dungeonChoiceActor } from "../../src/shared/dungeon-choice-actor";

const original = createCoreDungeonQuest(15, "quest:p001", "standard", coreParty, taskSources);
const d = original.dungeon!;
const actor = d.heroes[0]!.id;
const items = [
  { id: "supply-a", face: "food" as const },
  { id: "supply-b", face: "food" as const },
  { id: "tool", face: "tool" as const },
];
function state(
  face: "hunger" | "trap" | "curio" | "rubble" | "darkness" = "hunger",
  option = "suffer",
) {
  const selected = actor + ":1";
  const choice: PendingChoice = {
    id: "dungeon-hazard:9:" + selected,
    prompt: "",
    options: [
      ...(face === "hunger"
        ? items.slice(0, 2).map((p) => ({ id: "use:" + p.id, label: "食物" }))
        : []),
      { id: option, label: option },
    ],
  };
  const game: GameState = {
    ...original,
    dungeon: {
      ...d,
      phase: "awaitingHazards",
      pending: choice,
      heroes: d.heroes.map((h) => ({ ...h, level: 3 })),
      explorationSetup: { ...d.explorationSetup!, dungeonLevel: 2, light: 4, provisions: items },
      exploration: {
        from: "S",
        to: "G",
        dicePerHero: 2,
        rolls: d.heroes.flatMap((h, i) => [
          { id: h.id + ":1", heroId: h.id, face, resolved: false },
          { id: h.id + ":2", heroId: h.id, face: "blank", resolved: i === 1 },
        ]),
      },
    },
  };
  return { game, choice };
}
it("同类危险没有普通工具时标明缺少，不能显示可用", () => {
  const { game } = state("rubble");
  const dungeon = game.dungeon!;
  const empty = {
    ...game,
    dungeon: { ...dungeon, explorationSetup: { ...dungeon.explorationSetup!, provisions: [] } },
  };
  const html = renderToStaticMarkup(<ExplorationRolls game={empty} />);
  expect(html).toContain("缺少工具");
  expect(html).not.toContain("可用工具");
  expect(renderToStaticMarkup(<ExplorationRolls game={game} />)).toContain("可用工具");
});
it("八颗骰按英雄列出，只有当前英雄未处理的可选骰可以点击", () => {
  const { game } = state();
  const choice = {
    id: "dungeon-die:1",
    prompt: "",
    options: [1, 2].map((n) => ({ id: actor + ":" + n, label: n + "" })),
  };
  const html = renderToStaticMarkup(
    <ExplorationRolls game={game} selection={{ choice, choose: () => {} }} />,
  );
  expect(html.match(/<li /g)).toHaveLength(4);
  expect(html.match(/<button /g)).toHaveLength(2);
  expect(html).toContain("饥饿");
  expect(html).toContain("空白");
  expect(html).toContain("待处理 7/8");
  expect(html).toContain("已处理");
  expect(html).not.toContain("hunger（待结算）");
  expect(dungeonChoiceActor({ ...game.dungeon!, pending: choice })).toBe(actor);
});
it("抵消饥饿的同面食物合并，保留原顺序与实例，代价按英雄等级而非地牢等级显示", () => {
  const { game, choice } = state();
  const plan = hazardAction(game, choice)!;
  expect(dungeonChoiceActor(game.dungeon)).toBe(actor);
  expect(plan.uses.map((o) => o.id)).toEqual(["use:supply-a", "use:supply-b"]);
  const html = renderToStaticMarkup(
    <HazardChoice choice={choice} game={game} plan={plan} choose={() => {}} />,
  );
  expect(html.match(/<button /g)).toHaveLength(2);
  expect(html).toContain("余 1 份");
  expect(html).toContain("基础伤口 +6");
  expect(html).not.toContain("supply-a");
  expect(
    hazardAction(game, {
      ...choice,
      options: [...choice.options, { id: "use:tool", label: "工具" }],
    }),
  ).toBeUndefined();
});
it.each([
  ["trap", "attack", "基础伤害 4 · 暴击 8"],
  ["darkness", "light", "光照 4 → 3"],
  ["darkness", "suffer", "基础压力 +2"],
  ["rubble", "suffer", "基础伤口 +2 · 压力 +1"],
  ["curio", "draw", "不使用火把"],
] as const)("只读公开危险选项 %s / %s，不预测骰点或抽牌", (face, option, detail) => {
  const { game, choice } = state(face, option);
  const plan = hazardAction(game, choice)!;
  expect(plan.actions).toHaveLength(1);
  expect(plan.actions[0]?.detail).toBe(detail);
  expect(plan.uses).toEqual([]);
});
