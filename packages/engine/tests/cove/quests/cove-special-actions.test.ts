import { describe, expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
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
  coveShipwreckIdolLimitMet,
  recordCoveShipwreckIdol,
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

function battleAreas(questId: string, cardId: string) {
  return applyCoveQuestBattleAreaMarkers(
    {
      contentPacks: ["core", "cove"],
      questDistribution: questDist(questId),
      rooms: [{ id: "R1", kind: "objective", revealed: true }],
      position: "R1",
    },
    ["A", "B", "C", "D", "K"].map((id) => ({
      id,
      elevation: "normal" as const,
      adjacent: [],
      capacity: 4,
    })),
    cardId,
  );
}

function battleState(
  questId: string,
  cardId: string,
  areaId: string,
  extra?: Partial<GameState["dungeon"]>,
): GameState {
  const areas = battleAreas(questId, cardId);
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
    areaId: "C",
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
      gold: 0,
      heroes: [{ id: "h0", stance: "aggressive", level: 3, dead: false, life: 20, wounds: 0 }],
      coveSampleWoundCount: 0,
      explorationSetup: { dungeonLevel: 3, light: 5, provisions: [] },
      ...(extra ?? {}),
    } as GameState["dungeon"],
  };
}

describe("Cove 行动结算包隔离", () => {
  it("未选 Cove 包时 read 动作为 null", () => {
    const state = battleState("quest:cove:p001", "room:cove:02", "A");
    state.dungeon!.contentPacks = ["core"];
    expect(readCoveSampleAction(state)).toBeNull();
  });

  it("红星只落在指定格（room 01 仅 B）", () => {
    const areas = battleAreas("quest:cove:p005", "room:cove:01");
    expect(areas.find((a) => a.id === "B")?.coveRedStar).toBe(true);
    expect(areas.find((a) => a.id === "A")?.coveRedStar).toBeUndefined();
  });

  it("p001 取样 2 行动并累计伤口至多 6", () => {
    const state = battleState("quest:cove:p001", "room:cove:02", "A");
    expect(readCoveSampleAction(state)?.disabledReason).toBeNull();
    const ok = gatherCoveWaterSample(state, "h0");
    expect(ok.state.dungeon!.coveSampleWoundCount).toBe(1);
    expect(ok.state.battle!.encounter!.turn.actions).toBe(1);
    const capped = battleState("quest:cove:p001", "room:cove:02", "A", { coveSampleWoundCount: 6 });
    expect(gatherCoveWaterSample(capped, "h0").events.some((e) => e.type === "commandRefused")).toBe(
      true,
    );
    expect(coveSampleXpFromWounds(4, 2)).toBe(2);
  });

  it("p005 净化不花行动、红星区外拒绝", () => {
    const wrong = battleState("quest:cove:p005", "room:cove:01", "A");
    expect(readCovePurifySignAction(wrong)?.disabledReason).toBeTruthy();
    const state = battleState("quest:cove:p005", "room:cove:01", "B");
    const actionsBefore = state.battle!.encounter!.turn.actions;
    const ok = purifyCoveEldritchSign(state, "h0");
    expect(ok.state.battle!.encounter!.turn.actions).toBe(actionsBefore);
    expect(ok.state.dungeon!.coveEldritchPurifiedCount).toBe(1);
    expect(purifyCoveEldritchSign(ok.state, "h0").events.some((e) => e.type === "commandRefused")).toBe(
      true,
    );
  });

  it("p014 Old Storage 可重复搜寻、idol 每沉船一枚", () => {
    const state = battleState("quest:cove:p014", "room:cove:07", "B");
    expect(readCoveShipwreckSearchAction(state)?.disabledReason).toBeNull();
    const first = coveShipwreckSearch(state, "h0");
    expect(first.events.some((e) => e.type === "commandRefused")).toBe(false);
    const second = coveShipwreckSearch(first.state, "h0");
    expect(second.events.some((e) => e.type === "commandRefused")).toBe(false);
    let d = state.dungeon!;
    expect(coveShipwreckIdolLimitMet(d, "R1")).toBe(false);
    d = recordCoveShipwreckIdol(d, "R1");
    expect(coveShipwreckIdolLimitMet(d, "R1")).toBe(true);
    expect(coveUnitXpFromCount(2, 1)).toBe(2);
  });

  it("p014 4–8 已有 idol 时走自选补给待选", () => {
    const state = battleState("quest:cove:p014", "room:cove:07", "D", {
      coveShipwreckIdolsByRoom: { R1: true },
      cursor: 42,
    });
    let result = state;
    for (let i = 0; i < 20; i++) {
      result = coveShipwreckSearch(result, "h0").state;
      if (result.dungeon!.pending?.id.startsWith("cove-shipwreck-provision:")) break;
    }
    expect(result.dungeon!.pending?.id.startsWith("cove-shipwreck-provision:")).toBe(true);
    const picked = applyCommand(result, {
      type: "resolveChoice",
      choiceId: result.dungeon!.pending!.id,
      optionId: "food",
    });
    expect(
      picked.state.dungeon!.explorationSetup!.provisions.some((p) => p.face === "food"),
    ).toBe(true);
  });

  it("p015 红星 A/B 净化", () => {
    const areas = battleAreas("quest:cove:p015", "room:cove:05");
    expect(areas.find((a) => a.id === "A")?.coveRedStar).toBe(true);
    expect(areas.find((a) => a.id === "B")?.coveRedStar).toBe(true);
    const state = battleState("quest:cove:p015", "room:cove:05", "B");
    const trinkets = {
      ...state.battle!.trinkets!,
      held: [{ cardId: "trinket:p027", heroId: "h0", face: "upright" as const, tainted: true as const }],
    };
    state.dungeon!.trinkets = trinkets;
    state.battle!.trinkets = trinkets;
    const ok = cleanseCoveTaintedTrinket(state, "h0");
    expect(ok.state.dungeon!.coveCleansedTrinketCount).toBe(1);
    expect(ok.state.dungeon!.coveCleansedTrinketRoomIds).toContain("R1");
    expect(readCoveCleanseTaintedTrinketAction(ok.state)).toBeNull();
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
          pending: { id: "cove-provision-flip:0", prompt: "", options: [] },
          explorationSetup: {
            dungeonLevel: 1,
            light: 5,
            provisions: [{ id: "dungeon-starting-provision:aggressive:0", face: "food" }],
          },
        } as GameState["dungeon"],
      },
      "cove-provision-flip:0",
      "flip:dungeon-starting-provision:aggressive:0",
    );
    expect(flip.state.dungeon!.explorationSetup!.provisions[0]!.face).toBe("potion");
  });
});