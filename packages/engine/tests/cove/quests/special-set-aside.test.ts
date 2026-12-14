import { describe, expect, it } from "vitest";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { COVE_UNCLEAN_BY_QUEST } from "../../../../data/src/cove/quests/runtime-quest-flags";
import { readSetAsideRoomCardIds } from "../../../src/shared/dungeon/dungeon-objective";
import { covePackSelected } from "../../../src/cove/mechanics";
import { coveConsumeSetAsideAfterEncounter } from "../../../src/cove/quests/set-aside";
import {
  coveShipwreckIdolLimitMet,
  coveShipwreckSearchingRollGrantsIdol,
  recordCoveShipwreckIdol,
} from "../../../src/cove/quests/p014-the-shipwrecks";
import {
  coveCurioNegativeEffectsOnly,
  shouldHoldCoveCurioResolution,
} from "../../../src/cove/quests/curio-quest";
import {
  coveObjectiveCoveMonstersOnly,
  coveForcedSpawnPlan,
} from "../../../src/cove/quests/forced-monsters";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";

function questField(id: string) {
  return basicQuests.find((q) => q.id === id)!;
}

function questDist(questId: string) {
  return { ...questField(questId).distribution };
}

describe("Cove SPECIAL 目录（包隔离）", () => {
  it("未选 Cove 包时 covePackSelected 为 false", () => {
    expect(covePackSelected(["core"])).toBe(false);
    expect(covePackSelected(["core", "weald"])).toBe(false);
    expect(covePackSelected(["core", "cove"])).toBe(true);
  });

  it("Unclean Waters 统一按表 A 语义 blight 驱动且各幕层数回合正确", () => {
    expect(COVE_UNCLEAN_BY_QUEST["quest:cove:p004"]).toEqual({
      effectKey: "blight",
      stacks: 2,
      turns: 3,
    });
    expect(COVE_UNCLEAN_BY_QUEST["quest:cove:p007"]).toEqual({
      effectKey: "blight",
      stacks: 3,
      turns: 3,
    });
    expect(COVE_UNCLEAN_BY_QUEST["quest:cove:p012"]).toEqual({
      effectKey: "blight",
      stacks: 3,
      turns: 4,
    });
  });

  it("p001 / p005 / p014 旁置与放回标记", () => {
    expect("setAsideRoomCardIds" in questField("quest:cove:p001")).toBe(true);
    expect("coveReturnSetAsideAfterObjective" in questField("quest:cove:p001")).toBe(true);
    expect("setAsideRoomCardIds" in questField("quest:cove:p005")).toBe(true);
    const p014 = questField("quest:cove:p014");
    expect("setAsideRoomCardId" in p014 && p014.setAsideRoomCardId).toBe("room:cove:07");
  });

  it("p010 / p011 仅负面奇物不打未知前缀", () => {
    const d = {
      contentPacks: ["core", "cove"],
      questDistribution: questDist("quest:cove:p010"),
    } as unknown as DungeonState;
    expect(coveCurioNegativeEffectsOnly(d)).toBe(true);
    expect(shouldHoldCoveCurioResolution(d, false)).toBe(true);
    expect(shouldHoldCoveCurioResolution(d, true)).toBe(false);
  });
});

describe("setAside 与 p014 idol", () => {
  const baseDungeon = {
    contentPacks: ["core", "cove"],
    questDistribution: questDist("quest:cove:p001"),
    roomCards: { cards: [], deck: null, discard: [], active: null },
    rooms: [{ id: "R1", kind: "objective" as const, cleared: false, revealed: true }],
    position: "R1",
  } as unknown as DungeonState;

  it("readSetAsideRoomCardIds 读出 p001 三张旁置", () => {
    const ids = readSetAsideRoomCardIds(baseDungeon);
    expect(ids).toEqual(["room:cove:02", "room:cove:05", "room:cove:08"]);
  });

  it("p009 遭遇结束消耗旁置；p001 不进已用列表", () => {
    const p009 = {
      ...baseDungeon,
      questDistribution: questDist("quest:cove:p009"),
      coveSecuredRoomCardIds: [],
    };
    expect(
      coveConsumeSetAsideAfterEncounter(p009, "room:cove:02", "objective")?.coveSecuredRoomCardIds,
    ).toEqual(["room:cove:02"]);
    expect(
      coveConsumeSetAsideAfterEncounter(
        { ...p009, coveSecuredRoomCardIds: ["room:cove:02"] },
        "room:cove:02",
        "objective",
      ),
    ).toBeUndefined();
    const p001 = { ...baseDungeon, questDistribution: questDist("quest:cove:p001") };
    expect(coveConsumeSetAsideAfterEncounter(p001, "room:cove:02", "objective")).toBeUndefined();
    const p005 = { ...baseDungeon, questDistribution: questDist("quest:cove:p005") };
    expect(coveConsumeSetAsideAfterEncounter(p005, "room:cove:01", "objective")).toBeUndefined();
    const p014 = { ...baseDungeon, questDistribution: questDist("quest:cove:p014") };
    expect(coveConsumeSetAsideAfterEncounter(p014, "room:cove:07", "objective")).toBeUndefined();
  });

  it("p014 每间目标房至多 1 idol", () => {
    const d = {
      ...baseDungeon,
      questDistribution: questDist("quest:cove:p014"),
    } as unknown as DungeonState;
    expect(coveShipwreckSearchingRollGrantsIdol(5, "R1", d)).toBe(true);
    const after = recordCoveShipwreckIdol(d, "R1");
    expect(coveShipwreckIdolLimitMet(after, "R1")).toBe(true);
    expect(coveShipwreckSearchingRollGrantsIdol(5, "R1", after)).toBe(false);
    expect(coveShipwreckSearchingRollGrantsIdol(5, "R2", after)).toBe(true);
  });
});

describe("only Cove 目标房抽怪与强制抽出", () => {
  it("p009 / p013 仅 Cove 标记", () => {
    const d = {
      contentPacks: ["core", "cove"],
      questDistribution: questDist("quest:cove:p009"),
      position: "R1",
      rooms: [{ id: "R1", kind: "objective" as const }],
    } as unknown as DungeonState;
    expect(coveObjectiveCoveMonstersOnly(d)).toBe(true);
    expect(coveForcedSpawnPlan(d)).toEqual([]);
    const d13 = { ...d, questDistribution: questDist("quest:cove:p013") };
    expect(coveForcedSpawnPlan(d13).map((c) => c.cardId)).toEqual(["monster_medium:cove:p020"]);
  });

  it("p003 先 Uca Major", () => {
    const d = {
      contentPacks: ["core", "cove"],
      questDistribution: questDist("quest:cove:p003"),
      position: "R1",
      rooms: [{ id: "R1", kind: "objective" as const }],
    } as unknown as DungeonState;
    expect(coveForcedSpawnPlan(d).map((c) => c.cardId)).toEqual(["monster_large:cove:p001"]);
  });
});
