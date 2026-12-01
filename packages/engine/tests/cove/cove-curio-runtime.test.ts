import { describe, expect, it } from "vitest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coreCurioRaw from "../../../data/normalized/corebox/curio.json";
import {
  curioFileSchema,
  coveCurioFileSchema,
  buildCurioResolutionSteps,
  planCurioEffects,
} from "../../../data/src/core/curios/curio";
import { locationCurioPool } from "../../../data/src/core/curios/curio-pool";
import { applyCommand } from "../../src/shared/core/command";
import type { GameState } from "../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { dungeonCurioCatalogValid } from "../../src/shared/dungeon/dungeon-curio-catalog";
import { drawDungeonCurio, resolveDungeonCurio } from "../../src/shared/dungeon/dungeon-curio";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";

const packs = ["core", "cove"] as const;
const coreCurios = curioFileSchema.parse(coreCurioRaw).cards;
const coveCards = coveCurioFileSchema.parse(coveCurio).cards;
const covePool = locationCurioPool(coreCurios, { location: "cove", cards: coveCards });

const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

function coveDungeonCurio(seed: number, cardId: string): GameState {
  const game = createCoreDungeonQuest(
    seed,
    "quest:cove:p003",
    "radiant",
    coreParty,
    coveSources,
    true,
    "full",
    packs,
  );
  const d = game.dungeon!;
  return {
    ...game,
    dungeon: {
      ...d,
      phase: "awaitingCurio",
      questDistribution: { ...d.questDistribution!, questId: "quest:cove:p003" },
      contentPacks: [...packs],
      curio: {
        cards: covePool,
        deck: covePool.map((c) => c.id).filter((id) => id !== cardId),
        discard: [],
        active: {
          cardId,
          heroId: "hero-0",
          rollId: "curio-roll",
          protected: false,
          effectIndex: 0,
        },
      },
      exploration: {
        from: "S",
        to: "D",
        dicePerHero: 2,
        rolls: [{ id: "curio-roll", heroId: "hero-0", face: "curio", resolved: false }],
      },
      explorationSetup: {
        dungeonLevel: 1,
        light: 5,
        provisions: ["food", "torch"].map((face, i) => ({
          id: `prov-${i}`,
          face: face as "food" | "torch",
        })),
      },
    },
  };
}

describe("Cove 奇物运行时（Q-60 整卡停点）", () => {
  it("有 effect: null 的 16 张均 pending，与 planCurioEffects 一致", () => {
    for (const card of coveCards) {
      expect(buildCurioResolutionSteps(card, false)).toEqual(planCurioEffects(card, false));
      expect(buildCurioResolutionSteps(card, false).status).toBe("pending");
    }
  });

  it("未选 Cove 包时目录无效，拒抽/拒结算", () => {
    const state = coveDungeonCurio(17, "curio:cove:p001");
    const withoutPack = {
      ...state,
      dungeon: { ...state.dungeon!, contentPacks: ["core"] as const },
    };
    expect(dungeonCurioCatalogValid(withoutPack.dungeon!)).toBe(false);
    const draw = drawDungeonCurio(
      {
        ...withoutPack,
        dungeon: {
          ...withoutPack.dungeon!,
          phase: "awaitingHazards",
          curio: { ...withoutPack.dungeon!.curio!, active: null },
        },
      },
      "curio-roll",
      "draw",
    );
    expect(draw.events[0]?.type).toBe("commandRefused");
  });

  it("p001：首行虽为 stress，整卡 Q-60 停点，压力与弃牌不变", () => {
    const initial = coveDungeonCurio(123, "curio:cove:p001");
    expect(dungeonCurioCatalogValid(initial.dungeon!)).toBe(true);
    const result = applyCommand(initial, { type: "resolveDungeonCurio" });
    expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(0);
    const active = result.state.dungeon!.curio!.active!;
    expect(active.blockedReason).toContain("Q-60");
    expect(active.effectIndex ?? 0).toBe(0);
    expect(active.protected).toBe(false);
    expect(result.state.dungeon!.curio!.discard).toEqual([]);
  });

  it("p006：全行未核准，不结算任何效果", () => {
    const initial = coveDungeonCurio(99, "curio:cove:p006");
    const result = applyCommand(initial, { type: "resolveDungeonCurio" });
    expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(0);
    expect(result.state.dungeon!.curio!.active!.blockedReason).toContain("Q-60");
    expect(result.state.dungeon!.curio!.active!.effectIndex ?? 0).toBe(0);
  });

  it("p002：不跳到行末 rollProvision，整卡停点", () => {
    const initial = coveDungeonCurio(55, "curio:cove:p002");
    const result = resolveDungeonCurio(initial);
    expect(result.state.dungeon!.curio!.active!.blockedReason).toContain("Q-60");
    expect(result.state.dungeon!.explorationSetup!.provisions).toHaveLength(2);
    expect(result.state.dungeon!.heroes.find((h) => h.id === "hero-0")!.stress).toBe(0);
  });
});