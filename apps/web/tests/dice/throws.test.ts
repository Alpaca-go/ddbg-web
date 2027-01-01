import { expect, it } from "vitest";
import type { GameEvent, GameState } from "@ddbg/engine";
import { throwsFor, faces } from "../../src/dice/throws";
const read = (events: unknown[]) =>
  throwsFor({ type: "drawInitiative" }, events as GameEvent[], {} as GameState);
it("多目标共用一次判定，固定选招、续接和未掷骰不播放", () => {
  const hit = {
    type: "heroSkillTargetsResolved",
    roll: 10,
    resolutions: [{ outcome: "hit" }, { outcome: "crit" }],
  };
  expect(
    read([
      { type: "monsterActionPrepared", selectionRoll: null },
      hit,
      { ...hit, phase: "afterOwn" },
      { ...hit, roll: null },
    ]),
  ).toEqual([{ kind: "number", title: "英雄判定", values: ["10"], result: "命中 · 暴击" }]);
});
it("选招、攻击和死门按事件顺序展示，进入死门本身不掷骰", () => {
  const health = (face: string | null) => ({
    type: "heroHealthResolved",
    resolution: { face, deathblow: face === "skull" },
  });
  expect(
    read([
      { type: "monsterActionPrepared", selectionRoll: 4 },
      { type: "monsterSkillResolved", roll: 6, resolution: { outcome: "hit" } },
      health(null),
      health("blank"),
      health("skull"),
    ]).map((x) => x.values),
  ).toEqual([["4"], ["6"], ["blank"], ["skull"]]);
  expect(faces.death.filter((f) => f === "skull")).toHaveLength(3);
});
it("开局补给保留重复与自选面，选择结果不算重掷", () => {
  expect(
    read(
      ["wild", "food", "food"]
        .map((face) => ({ type: "provisionRolled", face }))
        .concat([{ type: "provisionSelected", face: "tool" }]),
    )[0]?.values,
  ).toEqual(["wild", "food", "food"]);
});
