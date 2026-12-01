import { describe, expect, it } from "vitest";
import { type GameState } from "../../../src/shared/core/command";
import { createBattleState, type BattleEntity } from "../../../src/shared/battle/battle";
import { applyCoveQuestBattleAreaMarkers } from "../../../src/cove/quests/cove-quest-area-markers";
import {
  gatherCoveWaterSample,
  readCoveSampleAction,
} from "../../../src/cove/quests/cove-sample";
import {
  purifyCoveEldritchSign,
  readCovePurifySignAction,
} from "../../../src/cove/quests/cove-purify-sign";
import {
  coveShipwreckSearch,
  readCoveShipwreckSearchAction,
} from "../../../src/cove/quests/shipwrecks";
import {
  cleanseCoveTaintedTrinket,
  readCoveCleanseTaintedTrinketAction,
} from "../../../src/cove/quests/cove-tainted-trinkets";
import { chooseCovePurifyProvisionFlip } from "../../../src/cove/quests/cove-provision-flip";
import { coveSampleXpFromWounds, coveUnitXpFromCount } from "../../../src/cove/quests/cove-quest-xp";
import { basicQuests } from "../../../../data/src/core/quests/basic-quests";
import { roomDistributionSchema } from "../../../../data/src/core/tiles/dungeon-layout";
import { coreQuestSources } from "../../helpers/core-quest";

function questDist(id: string) {
  const q = basicQuests.find((x) => x.id === id)!;
  return roomDistributionSchema.parse(q.distribution);
}

const crusaderStat = coreQuestSources.catalog.heroStats.find(
  (c) => c.name === "CRUSADER" && c.level === 1,
)!;

function battleState(questId: string, cardId: string, areaId: string): GameState {
  const areas = applyCoveQuestBattleAreaMarkers(
    {
      contentPacks: ["core", "cove"],
      questDistribution: questDist(questId),
      rooms: [{ id: "R1", kind: "objective", revealed: true }],
      position: "R1",
    },
    [
      { id: areaId, elevation: "normal", adjacent: [], capacity: 4 },
      { id: "Z", elevation: "normal", adjacent: [], capacity: 4 },
    ],
    cardId,
  );
  const hero: BattleEntity = {
    id: "h0",
    side: "hero",
    hero: "CRUSADER",
    heroStatId: crusaderStat.id,
    heroLevel: 1,
    life: crusaderStat.life,
    wounds: 0,
    stress: 0,
    areaId,
    stance: "aggressive",
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    dodge: crusaderStat.dodge,
  };
  const monster: BattleEntity = {
    id: "m0",
    side: "monster",
    hero: null,
    areaId: "Z",
    stance: "aggressive",
    stanceSlots: 1,
    monsterCardId: "monster_medium:weald:p001",
    life: 4,
    wounds: 0,
    dodge: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const base = createBattleState(99, {
    heroStats: [crusaderStat],
    skills: [],
    entities: [hero, monster],
    areas,
    light: 5,
    provisions: [{ id: "p0", face: "potion" }],
    provisionWindows: true,
    monsters: [
      {
        id: "monster_medium:weald:p001",
        life: 4,
        dodge: 0,
        name: "m",
        verification: { unverified: false },
      },
    ],
    encounter: {
      round: 1,
      actedIds: [],
      turn: { type: "hero", actorId: "h0", actions: 3, mustMove: false },
    },
  });
  return {
    ...base,
    dungeon: {
      contentPacks: ["core", "cove"],
      questDistribution: questDist(questId),
      position: "R1",
      rooms: [{ id: "R1", kind: "objective", revealed: true }],
      roomCards: {
        cards: [],
        deck: null,
        active: { roomId: "R1", cardId, blockedReason: "" },
      },
      cursor: 0,
      heroes: [{ id: "h0", stance: "aggressive", level: 3, dead: false, life: 20, wounds: 0 }],
      coveSampleWoundCount: 0,
      trinkets: base.battle!.trinkets,
    } as GameState["dungeon"],
  };
}

describe("Cove 行动结算包隔离", () => {
  it("未选 Cove 包时 read 动作为 null", () => {
    const state = battleState("quest:cove:p001", "room:cove:02", "A");
    state.dungeon!.contentPacks = ["core"];
    expect(readCoveSampleAction(state)).toBeNull();
  });

  it("p001 取样 2 行动并累计伤口至多 6", () => {
    const state = battleState("quest:cove:p001", "room:cove:02", "A");
    expect(areasMarked(state.battle!.areas, "coveSampleAreaA", "A")).toBe(true);
    expect(readCoveSampleAction(state)?.disabledReason).toBeNull();
    const ok = gatherCoveWaterSample(state, "h0");
    expect(ok.state.dungeon!.coveSampleWoundCount).toBe(1);
    const capped = { ...state, dungeon: { ...state.dungeon!, coveSampleWoundCount: 6 } };
    expect(gatherCoveWaterSample(capped, "h0").events.some((e) => e.type === "commandRefused")).toBe(
      true,
    );
    expect(coveSampleXpFromWounds(4, 2)).toBe(2);
  });

  it("p005 红星净化每场一次弃 Potion", () => {
    const state = battleState("quest:cove:p005", "room:cove:01", "B");
    expect(readCovePurifySignAction(state)?.disabledReason).toBeNull();
    const ok = purifyCoveEldritchSign(state, "h0");
    expect(ok.state.dungeon!.coveEldritchPurifiedCount).toBe(1);
    expect(ok.state.battle!.coveEldritchPurifiedThisBattle).toBe(true);
    expect(purifyCoveEldritchSign(ok.state, "h0").events.some((e) => e.type === "commandRefused")).toBe(
      true,
    );
  });

  it("p014 绿星搜寻掷骰与 idol 上限", () => {
    const state = battleState("quest:cove:p014", "room:cove:07", "G");
    expect(readCoveShipwreckSearchAction(state)?.disabledReason).toBeNull();
    const ok = coveShipwreckSearch(state, "h0");
    expect(ok.state.dungeon!.coveShipwreckSearchedRoomIds).toContain("R1");
    expect(coveUnitXpFromCount(2, 1)).toBe(2);
  });

  it("p015 红星净化污染饰品每间一次", () => {
    const state = battleState("quest:cove:p015", "room:cove:05", "A");
    const trinkets = {
      ...state.dungeon!.trinkets!,
      held: [{ cardId: "trinket:p027", heroId: "h0", face: "upright" as const, tainted: true as const }],
    };
    state.dungeon!.trinkets = trinkets;
    state.battle!.trinkets = trinkets;
    expect(readCoveCleanseTaintedTrinketAction(state)?.disabledReason).toBeNull();
    const ok = cleanseCoveTaintedTrinket(state, "h0");
    expect(ok.state.dungeon!.coveCleansedTrinketCount).toBe(1);
    expect(ok.state.dungeon!.trinkets!.held[0]!.tainted).toBeUndefined();
  });

  it("p005 开局补给翻 Potion", () => {
    const flip = chooseCovePurifyProvisionFlip(
      {
        seed: 1,
        notes: [],
        dungeon: {
          phase: "awaitingProvisions",
          contentPacks: ["core", "cove"],
          questDistribution: questDist("quest:cove:p005"),
          covePurifyProvisionFlip: true,
          decision: 0,
          heroes: [{ id: "h0", stance: "aggressive", level: 1, dead: false, life: 20, wounds: 0 }],
          pending: {
            id: "cove-provision-flip:0",
            prompt: "",
            options: [],
          },
          explorationSetup: {
            dungeonLevel: 1,
            light: 5,
            provisions: [
              { id: "dungeon-starting-provision:aggressive:0", face: "food" },
            ],
          },
        } as GameState["dungeon"],
      },
      "cove-provision-flip:0",
      "flip:dungeon-starting-provision:aggressive:0",
    );
    expect(
      flip.state.dungeon!.explorationSetup!.provisions[0]!.face,
    ).toBe("potion");
  });
});

function areasMarked(
  areas: readonly { id: string; coveSampleAreaA?: true; coveRedStar?: true; coveSearchArea?: true }[],
  key: "coveSampleAreaA" | "coveRedStar" | "coveSearchArea",
  id: string,
) {
  return areas.find((a) => a.id === id)?.[key] === true;
}