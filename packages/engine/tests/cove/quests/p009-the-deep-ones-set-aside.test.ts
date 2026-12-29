import { describe, expect, it } from "vitest";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { COVE_APPROVED_ROOM_CARDS } from "../../../src/cove/rooms/room-catalog";
import {
  coveConsumeSetAsideAfterEncounter,
  readCoveSecuredRoomCardIds,
} from "../../../src/cove/quests/set-aside";
import { readSetAsideRoomCardIds } from "../../../src/shared/dungeon/dungeon-objective";
import { prepareObjectiveRoomBattle } from "../../../src/shared/dungeon/dungeon-battle-preparation";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import type { GameState } from "../../../src/shared/core/command";

const ASIDE = ["room:cove:02", "room:cove:05", "room:cove:06", "room:cove:08"] as const;

function dungeonBase(secured: readonly string[] = []): DungeonState {
  const quest = basicQuests.find((q) => q.id === "quest:cove:p009")!;
  return {
    contentPacks: ["core", "cove"],
    questDistribution: quest.distribution,
    position: "O1",
    cursor: 0,
    decision: 0,
    phase: "awaitingRoom",
    campaignLevel: 2,
    rooms: [{ id: "O1", kind: "objective", revealed: true, cleared: false }],
    roomCards: {
      cards: COVE_APPROVED_ROOM_CARDS,
      deck: ["room:cove:01", "room:cove:03", "room:cove:04", "room:cove:07", "room:cove:09"],
      discard: [],
      active: null,
    },
    coveSecuredRoomCardIds: [...secured],
    curio: { cards: [], deck: null, discard: [], active: null },
    trinkets: {
      cards: [],
      deck: null,
      discard: [],
      held: [],
      incoming: null,
      level: 1,
    },
    conditions: { quirks: [], diseases: [], quirkDiscard: [], diseaseDiscard: [] },
    monsterPool: {
      cards: [],
      remaining: null,
      discarded: [],
      active: null,
      location: "cove",
    },
    heroes: [],
    gold: 0,
  } as unknown as DungeonState;
}

describe("p009/p013 旁置消耗", () => {
  it("元数据：2/5/6/8 旁置且消耗语义，非 p001 遭遇后回池", () => {
    const p009 = basicQuests.find((q) => q.id === "quest:cove:p009")!;
    const p001 = basicQuests.find((q) => q.id === "quest:cove:p001")!;
    expect(readSetAsideRoomCardIds(dungeonBase())).toEqual([...ASIDE]);
    expect("coveConsumeSetAsideAfterObjective" in p009).toBe(true);
    expect("coveReturnSetAsideAfterObjective" in p001).toBe(true);
    expect("coveConsumeSetAsideAfterObjective" in p001).toBe(false);
  });

  it("清理后旁置牌记入 secured，不再进入候选", () => {
    const d = dungeonBase();
    const tracked = coveConsumeSetAsideAfterEncounter(d, "room:cove:02", "objective");
    expect(tracked?.coveSecuredRoomCardIds).toEqual(["room:cove:02"]);
    const d2 = { ...d, ...tracked! } as DungeonState;
    const pool = readCoveSecuredRoomCardIds(d2);
    expect(pool).toEqual(["room:cove:02"]);
    const prep = prepareObjectiveRoomBattle({
      seed: 1,
      dungeon: d2,
    } as GameState);
    expect(prep!.state.dungeon!.roomCards!.active?.cardId).not.toBe("room:cove:02");
  });

  it("第四轮撤退 / 逃跑也算用完，不依赖 victory", () => {
    const d = dungeonBase();
    const fled = coveConsumeSetAsideAfterEncounter(d, "room:cove:05", "objective");
    expect(fled?.coveSecuredRoomCardIds).toEqual(["room:cove:05"]);
    expect(coveConsumeSetAsideAfterEncounter(d, "room:cove:03", "objective")).toBeUndefined();
  });

  it("任务内消耗旁置不改变全量旁置列表，回村由 recoverHamletPools 一并放回", () => {
    const secured = dungeonBase(["room:cove:02", "room:cove:05", "room:cove:06"]);
    expect(readSetAsideRoomCardIds(secured)).toEqual([...ASIDE]);
    const candidates = ASIDE.filter((id) => !readCoveSecuredRoomCardIds(secured).includes(id));
    expect(candidates).toEqual(["room:cove:08"]);
  });
});
