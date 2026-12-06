import { expect, it } from "vitest";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import coveLarge from "../../../../data/normalized/extension/cove/monster_large.json";
import { coveCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import {
  normalizedMonsterMediumFileSchema,
  normalizedMonsterLargeFileSchema,
} from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import { coreQuestSources } from "../../helpers/core-quest";
import type { GameState } from "../../../src/shared/core/command";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import { rebuildLocationQuestDecks } from "../../../src/shared/quest/location-quest-sources";
import { prepareCoveForcedMonsterDeployment } from "../../../src/cove/quests/forced-monsters";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { roomDistributionSchema } from "../../../../data/src/shared/quests/dungeon-layout";
import type { SkillStance } from "../../../src/core/heroes/hero-skill";

const packs = ["core", "cove"] as const;
const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: normalizedMonsterLargeFileSchema.parse(coveLarge).cards,
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

const deployment: Record<SkillStance, string> = {
  aggressive: "0",
  defensive: "1",
  ranged: "2",
  support: "3",
};

function coveObjectiveFixture(questId: string): GameState {
  const decks = rebuildLocationQuestDecks(coveSources, "cove", 1, packs);
  const quest = basicQuests.find((q) => q.id === questId)!;
  return {
    seed: 9,
    notes: [],
    dungeon: {
      contentPacks: [...packs],
      questDistribution: roomDistributionSchema.parse(quest.distribution),
      position: "O1",
      cursor: 0,
      explorationSetup: { dungeonLevel: 1, light: 5, provisions: [] },
      phase: "awaitingRoom",
      rooms: [{ id: "O1", kind: "objective", revealed: true, cleared: false }],
      roomCards: {
        cards: [],
        deck: null,
        discard: [],
        active: {
          roomId: "O1",
          cardId: "room:cove:01",
          tileId: "room_tile:cove:01",
        },
      },
      monsterPool: structuredClone(decks.monsterPool),
    } as unknown as DungeonState,
  };
}

it("p009 仅 Cove 怪时从地点牌堆填满四格", () => {
  const deployed = prepareCoveForcedMonsterDeployment(
    coveObjectiveFixture("quest:cove:p009"),
    deployment,
  );
  expect(deployed?.events.some((e) => e.type === "commandRefused")).toBe(false);
  const active = deployed!.state.dungeon!.monsterPool!.active!;
  expect(active.monsters.every((m) => m.cardId.includes(":cove:"))).toBe(true);
  expect(active.monsters.reduce((n, m) => n + m.stanceSlots, 0)).toBe(4);
});

it("p003 先 Uca Major 再按容量补满", () => {
  const deployed = prepareCoveForcedMonsterDeployment(
    coveObjectiveFixture("quest:cove:p003"),
    deployment,
  );
  const active = deployed!.state.dungeon!.monsterPool!.active!;
  expect(active.monsters.some((m) => m.cardId === "monster_large:cove:p001")).toBe(true);
  expect(active.monsters.reduce((n, m) => n + m.stanceSlots, 0)).toBe(4);
  expect(active.monsters.length).toBeLessThan(4);
});

it("p013 含 Squiffy 且其余仅 Cove", () => {
  const deployed = prepareCoveForcedMonsterDeployment(
    coveObjectiveFixture("quest:cove:p013"),
    deployment,
  );
  const active = deployed!.state.dungeon!.monsterPool!.active!;
  expect(active.monsters.some((m) => m.cardId === "monster_medium:cove:p020")).toBe(true);
  expect(active.monsters.every((m) => m.cardId.includes(":cove:"))).toBe(true);
});
