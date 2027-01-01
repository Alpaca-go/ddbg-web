import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { applyCommand, createDungeonSandbox, explorationCost } from "@ddbg/engine";
import { questMapP001 } from "../../../../packages/data/tests/helpers/quest-map-p001";
import { questDistributionById } from "../../../../packages/data/src/shared/quests/basic-quests";
import {
  publicSite,
  RouteOptions,
  RouteSummary,
} from "../../src/dungeon-sandbox/expedition/exploration-overview";
import { DungeonQuestMapFrame } from "../../src/dungeon-sandbox/dungeon-map/dungeon-quest-map-frame";

function scenario(seed: number) {
  const start = createDungeonSandbox(
    seed,
    questMapP001,
    questDistributionById("quest:p001"),
    "standard",
    "S",
  );
  return applyCommand(start, { type: "beginDungeonExploration" }).state;
}

it("不同正式房间分布的未揭示地图、路线、标签与图源相同，显示代码不读取隐藏类型", () => {
  const first = scenario(7),
    second = scenario(121);
  expect(first.dungeon!.rooms.map((r) => r.kind)).not.toEqual(
    second.dungeon!.rooms.map((r) => r.kind),
  );
  const render = (game: ReturnType<typeof scenario>) => {
    const d = game.dungeon!;
    expect(d.pending?.id).toMatch(/^dungeon-route:/);
    for (const room of d.rooms) {
      expect(room.revealed).toBe(false);
      Object.defineProperty(room, "kind", {
        get() {
          throw new Error("读取未公开房间");
        },
      });
      expect(publicSite(d, room.id).state).toBe("unknown");
      expect(explorationCost(d, room.id)).toEqual({ dicePerHero: 2, immediate: false });
    }
    return renderToStaticMarkup(
      <>
        <DungeonQuestMapFrame
          game={game}
          map={d.layout}
          preview={false}
          destinations={d.pending!.options.map((o) => o.id)}
        />
        <RouteSummary d={d} />
        <RouteOptions d={d} choice={d.pending!} choose={() => {}} />
      </>,
    );
  };
  const html = render(first);
  expect(html).toContain("未揭示");
  expect(html).toContain('aria-label="下一段探索"');
  expect(html).toContain("探索骰每人 2 颗");
  expect(html).not.toContain('data-site="lair"');
  expect(html).toEqual(render(second));
});
