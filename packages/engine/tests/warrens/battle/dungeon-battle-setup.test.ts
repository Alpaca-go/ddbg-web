import { describe, expect, it } from "vitest";
import {
  applyWarrensBattleSetup,
  warrensBattleCreationEnabled,
} from "../../../src/warrens/battle/dungeon-battle-setup";
import { WARRENS_APPROVED_ROOM_TILES } from "../../../src/warrens/tiles/room-tile-catalog";
import type { BattleSetup } from "../../../src/shared/battle/battle";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";

const tileOne = WARRENS_APPROVED_ROOM_TILES.find((t) => t.number === 1)!;
const warrensQuestDist = basicQuests.find((q) => q.id === "quest:warrens:p001")!.distribution;

const minimalSetup = (): BattleSetup => ({
  light: 5,
  skills: [],
  entities: [],
  monsters: [],
  areas: [],
});

describe("Warrens 战斗初始化接线", () => {
  it("仅在 Warrens 内容包与 Warrens 任务出征下启用 Warrens 战斗机制", () => {
    expect(
      warrensBattleCreationEnabled(
        {
          contentPacks: ["core", "warrens"],
          questDistribution: warrensQuestDist,
        },
        tileOne,
      ),
    ).toBe(true);
    expect(
      warrensBattleCreationEnabled(
        {
          contentPacks: ["core"],
          questDistribution: warrensQuestDist,
        },
        tileOne,
      ),
    ).toBe(false);
  });

  it("applyWarrensBattleSetup 在启用时设置 warrensMechanics=true 并写入区域", () => {
    const enabled = applyWarrensBattleSetup(minimalSetup(), tileOne, true);
    expect(enabled.warrensMechanics).toBe(true);
    expect(enabled.areas?.length).toBe(tileOne.areas.length);

    const disabled = applyWarrensBattleSetup(minimalSetup(), tileOne, false);
    expect(disabled.warrensMechanics).toBeUndefined();
    expect(disabled.areas?.length).toBe(tileOne.areas.length);
  });
});
