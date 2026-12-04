import curios from "../../../../data/normalized/extension/cove/curio.json";
import rooms from "../../../../data/normalized/extension/cove/room.json";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../../data/src/core/curios/curio";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import type { CoveQuestSources } from "../../shared/dungeon/dungeon-quest-entry";

export function loadCoveQuestSources(): CoveQuestSources {
  const roomCards = coveRoomFileSchema.parse(rooms).cards;
  return {
    curios: coveCurioFileSchema.parse(curios).cards,
    rooms: roomCards.filter((card) => !card.boss),
    bossRoomSources: roomCards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(medium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  };
}
