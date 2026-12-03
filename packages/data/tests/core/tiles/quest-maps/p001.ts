import layouts from "../../../../normalized/corebox/dungeon_layouts.json";
import { dungeonLayoutSchema } from "../../../../src/shared/quests/dungeon-layout";

export const questMapP001 = dungeonLayoutSchema.parse(
  layouts.layouts.find((layout) => layout.id === "quest_map:p001"),
);
