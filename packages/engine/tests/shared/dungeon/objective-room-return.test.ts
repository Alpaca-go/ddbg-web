import { expect, it } from "vitest";
import {
  basicQuests,
  asQuestMapPairingQuest,
} from "../../../../data/src/shared/quests/basic-quests";
import { pickEmbarkQuestMapLayout } from "../../../../data/src/shared/quests/quest-map-pairing";
import { standardBasicQuestSummarySchema } from "../../../../data/src/shared/quest-summary";
import { loadCoveQuestSources } from "../../../src/cove/quests/quest-sources";
import { applyCommand, type GameState, type Command } from "../../../src/shared/core/command";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

const sources = { ...coreQuestSources, cove: loadCoveQuestSources() };
const ids = ["quest:p004", "quest:p010", "quest:cove:p003", "quest:cove:p008"] as const;
it.each(ids)("%s 的目标房数量与摘要上限一致，清理 0 至 3 间均能回村且只发一次经验", (id) => {
  const q = basicQuests.find((q) => q.id === id)!;
  const layout = pickEmbarkQuestMapLayout(asQuestMapPairingQuest(q), 7);
  const rooms = createDungeonSandbox(7, layout, q.distribution).dungeon!.rooms;
  const targets = rooms.filter((r) => r.kind === "objective");
  expect(targets).toHaveLength(3);
  const base = createCampaignQuest(
    7,
    id === "quest:p010" ? "quest:p004" : id,
    "standard",
    coreParty,
    sources,
    id.startsWith("quest:cove:") ? ["core", "cove"] : ["core"],
  );
  for (const count of [0, 1, 2, 3]) {
    const cleared = targets.slice(0, count).map((r) => r.id);
    let game: GameState = {
      ...base,
      dungeon: {
        ...base.dungeon!,
        layout,
        questDistribution: q.distribution,
        phase: "ready",
        ...(id.startsWith("quest:cove:") ? { coveUcaMajorKills: [2, 4, 0, 1][count]! } : {}),
        explorationSetup: { dungeonLevel: q.level, light: 5, provisions: [] },
        rooms: rooms.map((r) => ({ ...r, revealed: true, cleared: cleared.includes(r.id) })),
      },
    };
    const xp = Math.min(3, game.dungeon!.coveUcaMajorKills ?? count);
    const step = (cmd: Command) => {
      const result = applyCommand(game, cmd);
      expect(result.events.find((e) => e.type === "commandRefused")).toBeUndefined();
      game = result.state;
    };
    step({ type: "leaveDungeon" });
    step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
    step({ type: "summarizeDungeonQuest" });
    expect(game.dungeon!.questSummary).toMatchObject({
      clearedRoomIds: cleared.sort(),
      xpPerHero: xp,
      stagecoachXp: xp,
      awarded: false,
    });
    if (id.startsWith("quest:cove:")) {
      expect(game.dungeon!.questSummary).toMatchObject({
        ucaMajorKills: game.dungeon!.coveUcaMajorKills,
      });
      expect(
        applyCommand(
          { ...game, dungeon: { ...game.dungeon!, coveUcaMajorKills: 7 } },
          { type: "beginReturnToHamlet" },
        ).events[0]?.type,
      ).toBe("commandRefused");
    }
    step({ type: "beginReturnToHamlet" });
    step({ type: "finishReturnToHamlet" });
    expect(game.dungeon!.phase).toBe("inHamlet");
    expect(game.dungeon!.heroes.map((h) => h.xp)).toEqual(Array(4).fill(xp));
    expect(game.dungeon!.stagecoachXp).toBe(xp);
    expect(applyCommand(game, { type: "finishReturnToHamlet" }).state).toEqual(game);
    expect(
      standardBasicQuestSummarySchema.safeParse({
        ...game.dungeon!.questSummary,
        clearedRoomIds: ["A", "B", "C", "D"],
        xpPerHero: 3,
        stagecoachXp: 3,
      }).success,
    ).toBe(false);
  }
});
