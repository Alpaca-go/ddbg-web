import { CampaignResult } from "../../src/dungeon-sandbox/quest-return/campaign-result";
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
import { DiscardSupplies } from "../../src/dungeon-sandbox/expedition/opening-provisions";
import { provisionGroups } from "../../src/shared/provision-groups";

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
  const ordinary = Array.from({ length: 14 }, (_, i) => ({
    id: "free-" + i,
    face: i % 2 ? ("torch" as const) : ("potion" as const),
  }));
  const inventory = [...questProvisionItems(d!), ...ordinary];
  const groups = provisionGroups(inventory);
  expect(groups.reserved).toBe(3);
  expect(groups.groups.find((g) => g.face === "potion")!.items).toEqual(
    ordinary.filter((p) => p.face === "potion"),
  );
  const overflow = renderToStaticMarkup(
    <DiscardSupplies
      choice={{
        id: "inventory-overflow:1",
        prompt: "丢弃 1 颗",
        options: ordinary.map((p, i) => ({ id: p.id, label: "丢弃 " + i })),
      }}
      items={inventory}
      choose={() => {}}
    />,
  );
  expect(overflow).toContain("任务药水 × 3 · 不能丢弃");
  expect(overflow.match(/<button/g)).toHaveLength(2);
  expect(overflow).not.toContain("<select");
  expect(overflow).toContain("−1 · 剩 6");
  expect(overflow).toContain("药水 × 7");
});

it.each([true, false])("终局区分存活、死门、阵亡与未知生命，胜利 %s", (victory) => {
  const base = createDungeonSandbox(
    1,
    questMapP001,
    questDistributionById("quest:p001"),
    "standard",
    "S",
  );
  const game = {
    ...base,
    dungeon: {
      ...base.dungeon!,
      heroes: [
        { id: "hero-0", life: 12, wounds: 2, stress: 4 },
        { id: "hero-1", life: 14, wounds: 14, stress: 0 },
        { id: "hero-2", life: 12, wounds: 12, stress: 5, dead: true },
        { id: "hero-3", stress: 0 },
      ],
    },
  };
  const html = renderToStaticMarkup(<CampaignResult game={game} victory={victory} reason="" />);
  expect(html).toContain("生命 10/12");
  expect(html).toContain("生命 0/14");
  expect(html.match(/死门/g)).toHaveLength(1);
  expect(html.match(/阵亡/g)).toHaveLength(1);
  expect(html).not.toContain("生命 0/12");
  expect(html).not.toContain("undefined");
});
