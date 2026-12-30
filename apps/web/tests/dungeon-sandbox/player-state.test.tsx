import { expect, it } from "vitest";
import "./web-catalogs";
import { renderToStaticMarkup } from "react-dom/server";
import { createDungeonSandbox, PROVISION_EFFECTS } from "@ddbg/engine";
import { questMapP001 } from "../../../../packages/data/tests/helpers/quest-map-p001";
import { questDistributionById } from "../../../../packages/data/src/shared/quests/basic-quests";
import {
  questProvisionItems,
  questStartingPotionItems,
} from "../../../../packages/engine/src/shared/quest/quest-provisions";
import { ScoutingProvisionFieldset } from "../../src/dungeon-sandbox/expedition/scouting-shared-blocks";
import { TabletopPartyColumn } from "../../src/tabletop/sections/tabletop-party-column";
import { createTabletopInitialState } from "../../src/tabletop/tabletop-initial-state";
import { atDeathsDoor } from "../../src/tabletop/tabletop-detail-status";

it("剩余生命为零的存活英雄显示死门，阵亡、空席、未公开生命和已治疗的英雄不显示", () => {
  const initial = createTabletopInitialState().heroes[0]!;
  const hero = { ...initial, wounds: initial.life };
  const row = renderToStaticMarkup(
    <TabletopPartyColumn
      phase="battle"
      phaseCaption="战斗"
      heroes={[hero]}
      activeHeroId={hero.id}
      compact
      onSelectHero={() => {}}
    />,
  );
  expect(row).toContain("死门");
  expect(row).toContain("生命 0/" + hero.life);
  expect(row.match(/tt-stress__seg--filled/g)).toHaveLength(hero.stress);
  expect(row.match(/class="tt-stress__seg/g)).toHaveLength(10);
  for (const patch of [
    { dead: true },
    { isEmpty: true },
    { lifeKnown: false },
    { wounds: initial.life - 1 },
  ])
    expect(atDeathsDoor({ ...hero, ...patch })).toBe(false);
});

it("探索补给单独标明净化喷泉的任务药水，普通药水仍可按原效果使用", () => {
  const { dungeon: d } = createDungeonSandbox(
    1,
    questMapP001,
    questDistributionById("quest:p010"),
    "standard",
    "S",
    (["aggressive", "defensive", "ranged", "support"] as const).map((stance, i) => ({
      id: "hero-" + i,
      stance,
      stress: 0,
    })),
    [],
    { dungeonLevel: 2, light: 5, provisions: [] },
  );
  const supplies = [...questProvisionItems(d!), ...questStartingPotionItems(1)];
  const markup = renderToStaticMarkup(
    <ScoutingProvisionFieldset
      d={{
        ...d!,
        phase: "ready",
        explorationSetup: { ...d!.explorationSetup!, provisions: supplies },
      }}
      provisionTarget="hero-0"
      setProvisionTarget={() => {}}
      dispatch={() => {}}
    />,
  );
  expect(markup).toContain("净化喷泉 · 任务药水 × 3");
  expect(markup.match(/<button/g)).toHaveLength(PROVISION_EFFECTS.potion.length);
});
