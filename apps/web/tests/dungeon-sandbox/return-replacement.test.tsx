import "./web-catalogs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ghoulCampaign } from "../../../../packages/engine/tests/helpers/ghoul-campaign";
import { withReplayCardValidation } from "../../../../packages/engine/src/shared/core/card-validation";
import { ScoutingPanel } from "../../src/dungeon-sandbox/expedition/scouting-panel";

// 通过正式回村命令抵达补人阶段，无需加载独立选关目录。
vi.mock("../../src/dungeon-sandbox/fixture-setup", () => ({
  setup: () => ({ game: { seed: 1, notes: [] } }),
}));

it("回村转换时失去英雄，正式与调试视图只提供一组替补操作", () => {
  const { state: game, commands, events } = withReplayCardValidation(ghoulCampaign);
  const d = game.dungeon!;
  expect(d.hamletReturn?.phase).toBe("awaitingReplacement");
  for (const formal of [true, false]) {
    const html = renderToStaticMarkup(
      <ScoutingPanel
        game={game}
        commands={commands}
        events={events}
        formal={formal}
        reset={() => {}}
        dispatch={() => {}}
        layout={formal ? "tabletop" : "panel"}
        pendingChoice={d.deathTrinketChoice ?? d.pending}
      />,
    );
    expect(html.match(/data-testid="replacement-hero-actions"/g)).toHaveLength(1);
    expect(html.match(/准备驿站替补/g)).toHaveLength(1);
  }
}, 60000);
