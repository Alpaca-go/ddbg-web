import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "./web-catalogs";
import { applyCommand, createCoreDungeonQuest, type PendingChoice } from "@ddbg/engine";
import { coreParty } from "../../../../packages/engine/tests/helpers/core-quest";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import {
  lostShipment,
  supplyExchange,
} from "../../src/dungeon-sandbox/expedition/special-provisions";

it.each(["standard", "radiant"] as const)(
  "丢失货物按当前姿态显示可取消骰，保留首选且不提前掷骰 · %s",
  (mode) => {
    const base = createCoreDungeonQuest(7, "quest:p001", mode, coreParty, taskSources);
    const game = applyCommand(
      { ...base, dungeon: { ...base.dungeon!, nextQuestLostShipment: true } },
      { type: "rollDungeonProvisions" },
    ).state;
    const first = game.dungeon!.pending!;
    expect(first.id).toMatch(/^dungeon-lost-shipment:/);
    const ui = renderToStaticMarkup(lostShipment(game, first, () => {}));
    expect(ui.match(/role="group"/g)).toHaveLength(4);
    expect(ui.match(/<button /g)).toHaveLength(8);
    expect(ui).toContain("十字军");
    expect(ui.includes("自选骰")).toBe(mode === "radiant");
    expect(ui).not.toContain("dungeon-starting-provision");
    const next = applyCommand(game, {
      type: "resolveChoice",
      choiceId: first.id,
      optionId: first.options[1]!.id,
    }).state;
    const rendered = renderToStaticMarkup(lostShipment(next, next.dungeon!.pending!, () => {}));
    expect(rendered.match(/<button /g)).toHaveLength(7);
    expect(rendered).toContain((mode === "radiant" ? "自选骰" : "随机骰") + "已取消");
    expect(next.dungeon!.cursor).toBe(base.dungeon!.cursor);
    expect(next.dungeon!.explorationSetup!.provisions).toEqual([]);
    expect(
      lostShipment(
        game,
        { ...first, options: [...first.options, { id: "other", label: "未知" }] },
        () => {},
      ),
    ).toBeNull();
  },
);

const stock = [
  { id: "first:0", face: "food" },
  { id: "second:1", face: "food" },
  { id: "third:2", face: "potion" },
] as const;
const choice = (id: string, options: string[]): PendingChoice => ({
  id,
  prompt: "",
  options: options.map((id) => ({ id, label: id })),
});
it("海湾改面按种类归组，保留每颗实例和保持原面的选择", () => {
  const c = choice("cove-provision-flip:1", [...stock.map((d) => "flip:" + d.id), "done"]);
  const html = renderToStaticMarkup(supplyExchange(c, stock, () => {}));
  expect(html.match(/<option /g)).toHaveLength(2);
  expect(html.match(/<button /g)).toHaveLength(3);
  expect(html).toContain("食物改为药水");
  expect(html).toContain("药水保持原面");
  expect(html).toContain('value="second:1"');
});
it("只有可改到的骰面完全相同时才合并。无法识别的选项交回通用呈现", () => {
  const merchant = (ids: string[]) =>
    supplyExchange(choice("dungeon-traveling-merchants:2", [...ids, "skip"]), stock, () => {});
  const html = renderToStaticMarkup(merchant(["set:first:0:tool", "set:second:1:torch"]));
  expect(html).not.toContain("<select");
  expect(html).toContain("食物改为工具");
  expect(html).toContain("食物改为火把");
  expect(html).not.toContain("药水");
  expect(merchant(["set:missing:1:food"])).toBeNull();
  expect(merchant(["set:first:0:banana"])).toBeNull();
  expect(merchant(["flip:first:0"])).toBeNull();
});
