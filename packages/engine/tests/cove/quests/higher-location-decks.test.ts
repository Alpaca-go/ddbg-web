import { describe, expect, it } from "vitest";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import { rebuildLocationQuestDecks } from "../../../src/shared/quest/location-quest-sources";
import type { MonsterPoolDeckState } from "../../../src/shared/core/monster-pool-runtime";
import {
  combatCardIdForPoolInstance,
  dungeonMonsterPoolThrough,
} from "../../../src/shared/core/monster-pool-runtime";
import { monsterPoolCatalogValidForLocation } from "../../../src/shared/core/monster-pool-validation";
import { coreQuestSources } from "../../helpers/core-quest";

const packs = ["core", "cove"] as const;

const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

describe("Cove II／III 地点牌堆（rebuildLocationQuestDecks）", () => {
  it.each([2, 3] as const)("%i 级需 core+cove；未选包被拒", (level) => {
    expect(() => rebuildLocationQuestDecks(coveSources, "cove", level, ["core"])).toThrow(/Cove/);
    const decks = rebuildLocationQuestDecks(coveSources, "cove", level, packs);
    const pool = decks.monsterPool as MonsterPoolDeckState;
    expect(pool.location).toBe("cove");
    expect(pool.coveMonsterLevel).toBe(level);
    expect(pool.coveSourceVersion).toBe("higher-v1");
    expect(pool.coveInstances).toHaveLength(level === 2 ? 2 : 3);
    expect(monsterPoolCatalogValidForLocation(pool, "cove", level)).toBe(true);
    const instances = dungeonMonsterPoolThrough(pool, level);
    const local = instances.filter((entry) => entry.instanceId.includes(":cove:"));
    expect(local).toHaveLength(level === 2 ? 19 : 22);
    for (const instance of local) {
      expect(combatCardIdForPoolInstance(pool, instance.instanceId)).toBe(instance.cardId);
      expect(decks.catalog.monsters.some((card) => card.id === instance.cardId)).toBe(true);
    }
    expect(decks.curios).toHaveLength(24);
  });

  it("I 级输出不携带高等级版本字段", () => {
    const decks = rebuildLocationQuestDecks(coveSources, "cove", 1, packs);
    expect(decks.monsterPool).not.toHaveProperty("coveSourceVersion");
    expect(decks.monsterPool).not.toHaveProperty("coveMonsterLevel");
  });
});
