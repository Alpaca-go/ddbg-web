import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { createCoreDungeonQuest, type GameState } from "@ddbg/engine";
import { basicQuests } from "../../../../packages/data/src/shared/quests/basic-quests";
import { recoveryServices } from "../../../../packages/engine/src/shared/hamlet/hamlet-buildings";
import { coreParty, coreQuestSources } from "../../../../packages/engine/tests/helpers/core-quest";
import { ServiceAction } from "../../src/dungeon-sandbox/hamlet/building-services";
import { ScoutingPendingChoice } from "../../src/dungeon-sandbox/expedition/scouting-shared-blocks";

const game = createCoreDungeonQuest(15, "quest:p001", "radiant", coreParty, coreQuestSources);
const dungeon = game.dungeon!;
const neverSend = () => {
  throw new Error("预览不得提交命令");
};

it.each([
  ["boss:ruins:necromancer:1", 1, "遗迹"],
  ["boss:weald:brigandPounder:1", 1, "荒野"],
  ["boss:cove:siren:2", 2, "海湾"],
  ["boss:cove:drowned-crew:3", 3, "海湾"],
  ["boss:warrens:swine_prince:2", 2, "兽窟"],
] as const)("单张首领任务按 %s 预览地点，保留查看原卡和确认出征", (script, level, region) => {
  const quest = basicQuests.find((q) => q.id === "quest:p019")!;
  const choice = {
    id: "hamlet-next-quest:1",
    actorId: "party",
    prompt: "确认出征",
    options: [{ id: quest.id, label: quest.name }],
  };
  const state: GameState = {
    ...game,
    dungeon: {
      ...dungeon,
      activeBossThreatScriptId: script,
      campaignLevel: level,
      contentPacks: ["core", "weald", "cove", "warrens"],
      bossLocationSources: true,
      locationBossThreats: true,
      pounderDungeonThreats: true,
      pounderHamletThreats: true,
      ...(script === "boss:warrens:swine_prince:2" && {
        imminentThreatDescriptionCardId: "boss_ability:warrens:p008",
        warrensSwinePrinceII: true,
      }),
    },
  };
  const html = renderToStaticMarkup(
    <ScoutingPendingChoice
      game={state}
      pendingChoice={choice}
      gold={dungeon.gold}
      dispatch={neverSend}
    />,
  );
  expect(html).toContain(region);
  expect(state.dungeon!.cursor).toBe(dungeon.cursor);
  expect(quest.expeditionRegion).toBe("ruins");
  expect(html).toContain("放大查看任务卡 " + quest.name);
  expect(html).toContain("保留 " + quest.name);
  expect(html).toContain(">确认出征</button>");
  expect(html).not.toContain("永久弃置");
});

it.each(["heal", "stress"] as const)(
  "服务 %s 只在主要效果为零时提示，能恢复时显示实际变化",
  (effect) => {
    const hero = dungeon.heroes[0]!;
    const service = recoveryServices(dungeon).find((s) => s.effect === effect && s.cost === 1)!;
    const option = {
      label: service.label,
      command: {
        type: "visitHamletBuilding",
        actorId: hero.id,
        serviceId: service.id,
        quirkIds: [],
      },
    } as const;
    const preview = (amount: number) => {
      const state: GameState = {
        ...game,
        dungeon: {
          ...dungeon,
          heroes: dungeon.heroes.map((h) =>
            h.id === hero.id ? { ...h, stress: amount, wounds: amount } : h,
          ),
        },
      };
      return renderToStaticMarkup(
        <ServiceAction game={state} option={option} send={neverSend} icon={false} />,
      );
    };
    expect(preview(0)).toContain(effect === "heal" ? "生命已满" : "压力已为零");
    const useful = preview(2);
    expect(useful).not.toContain("service-caution");
    expect(useful).toContain(
      effect === "heal" ? `生命 ${hero.life! - 2} → ${hero.life}` : "压力 2 → 0",
    );
    expect(useful).toContain("余额 19 金");
  },
);
