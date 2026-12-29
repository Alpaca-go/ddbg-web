import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "./web-catalogs";
import {
  applyCommand,
  createCampaignQuest,
  createCompactQuestSave,
  loadQuestSave,
  type Command,
} from "@ddbg/engine";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";
import { FormalTabletopScoutingPanel } from "../../src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel";
import { CURRENT_WARRENS_LEVEL_ONE_QUESTS } from "../../../../packages/data/src/shared/quests/basic-quests";

// 浏览器实测的四包混合开局。地点实体和通用怪一起进场，不读取未揭示牌。
it("Stygian 种子 27 奇物守卫能在存取前后显示四张战斗面并进入战斗", () => {
  const party = [
    {
      heroStatId: "hero_stat:core:h02:p003:front",
      stance: "aggressive",
      skillIds: [
        "hero_skill:core:h02:p025",
        "hero_skill:core:h02:p031",
        "hero_skill:core:h02:p022",
      ],
    },
    {
      heroStatId: "hero_stat:warrens:h14:p028:front",
      stance: "defensive",
      skillIds: [
        "hero_skill:warrens:h14:p274",
        "hero_skill:warrens:h14:p277",
        "hero_skill:warrens:h14:p289",
      ],
    },
    {
      heroStatId: "hero_stat:core:h07:p013:front",
      stance: "ranged",
      skillIds: [
        "hero_skill:core:h07:p127",
        "hero_skill:core:h07:p130",
        "hero_skill:core:h07:p139",
      ],
    },
    {
      heroStatId: "hero_stat:core:h05:p009:front",
      stance: "support",
      skillIds: [
        "hero_skill:core:h05:p088",
        "hero_skill:core:h05:p094",
        "hero_skill:core:h05:p097",
      ],
    },
  ] as const;
  const packs = ["core", "weald", "warrens", "cove"] as const;
  const mode = "hamlet-quest-draw:split-weald-cove";
  let game = createCampaignQuest(
    27,
    "quest:weald:p002",
    "stygian",
    party,
    taskSources,
    packs,
    mode,
    "tasks-v1",
  );
  const commands: Command[] = [];
  function step(c: Command) {
    const cmd = campaignCommand(game, c);
    const out = applyCommand(game, cmd);
    expect(out.events.some((e) => e.type === "commandRefused")).toBe(false);
    game = out.state;
    commands.push(cmd);
  }
  const pick = (optionId: string) =>
    step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId });
  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    pounderDungeonThreats: true,
    pounderHamletThreats: true,
    pounderBossBattles: true,
    shriekerBossBattles: true,
    wealdHigherBosses: true,
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
  });
  step({ type: "rollDungeonProvisions" });
  pick("food");
  step({ type: "beginDungeonExploration" });
  pick("E");
  step({ type: "rollDungeonExploration" });
  for (const choice of [
    "hero-0:1",
    "light",
    "hero-0:2",
    "hero-1:1",
    "suffer",
    "hero-1:2",
    "use:dungeon-starting-provision:defensive:0",
    "hero-2:1",
    "hero-2:2",
    "use:dungeon-starting-provision:support:1",
    "hero-3:1",
    "suffer",
    "hero-3:2",
    "use:dungeon-starting-provision:defensive:1",
  ])
    pick(choice);
  step({ type: "resolveDungeonCurio" });
  step({ type: "resolveDungeonRoom" });
  step({ type: "prepareDungeonBattle" });
  step({ type: "prepareDungeonMonsters" });
  expect(commands).toHaveLength(24);
  const save = createCompactQuestSave(
    {
      seed: 27,
      questId: "quest:weald:p002",
      mode: "stygian",
      party: party.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
      contentPacks: [...packs],
      initialQuestDrawMode: mode,
      bossEdgeRooms: true,
      stygianRoomRules: "full",
      wealdHigherQuestOffers: "tasks-v1",
      warrensLevelOneQuests: CURRENT_WARRENS_LEVEL_ONE_QUESTS,
      warrensGameplayRules: true,
      warrensStygianRoomRules: "rooms-v2",
    },
    commands,
    game,
    taskSources,
  );
  const restored = loadQuestSave(save, taskSources);
  for (const at of [game, restored.game]) {
    const html = renderToStaticMarkup(
      <FormalTabletopScoutingPanel
        game={at}
        commands={commands}
        dispatch={() => {}}
        events={[]}
        pendingChoice={null}
      />,
    );
    for (const enemy of ["Fungal Artillery", "Fungal Scratcher", "Brigand Cutthroat", "Webber"])
      expect(html).toContain(enemy);
    expect(html).toContain("monster-card-face-monster_medium:weald:p012");
    expect(html).toContain("monster-card-face-monster_medium:weald:p009");
    expect(html).toContain("rooms_Stygian_FRONT.pdf_p007.png");
    expect(html).toContain("进入房间战斗");
  }
  game = restored.game;
  step({ type: "startDungeonBattle" });
  expect(game.battle!.entities.filter((e) => e.side === "monster")).toHaveLength(4);
});
