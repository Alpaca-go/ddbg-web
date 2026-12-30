import { expect, it } from "vitest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import {
  commandHistory,
  historicalQuestStart,
  recoveryStart,
  validateQuestHistory,
} from "../../../src/shared/quest/quest-save-history";
import { coreParty } from "../../helpers/core-quest";

const start: QuestStart = {
  seed: 1,
  questId: "quest:p001",
  mode: "standard",
  party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  contentPacks: ["core", "weald", "cove"],
};
const one = { legacyCommandCount: 1 };
const two = { legacyCommandCount: 2 };

it.each([
  ["legacyCardReviewCommandCount", "cardReview", 2],
  ["legacyWealdTargetCommandCount", "wealdTargets", 2],
  ["coreMonsterHeaderRules", "coreMonsterHeaders", two],
  ["collectorPlacementRules", "collectorPlacement", two],
  ["fanaticRules", "fanaticRules", two],
  ["shufflingHorrorRules", "shufflingHorror", two],
  ["darkestMidBossResolution", "darkestMidBossResolution", two],
  ["ancestorReplicationRules", "ancestorReplication", two],
] as const)("%s 只影响已记录的前两步，后一条新命令使用当前规则", (field, flag, value) => {
  const input = { ...start, [field]: value };
  const current = commandHistory(start, 0);
  validateQuestHistory(input, 2);
  expect(() => validateQuestHistory(input, 1)).toThrow(/范围/);
  expect(commandHistory(input, 1)).toEqual({ ...current, [flag]: true });
  expect(commandHistory(input, 2)).toEqual(current);
  const copy = recoveryStart(input, 1);
  expect(copy[field]).toEqual(typeof value === "number" ? 1 : one);
  expect(commandHistory(copy, 1)).toEqual(current);
  expect(input[field]).toEqual(value);
});

it("无版本标识的存档只对原日志使用旧行为，区分缺省标识、显式标识与旧海湾元数据", () => {
  const input = {
    ...start,
    collectorPlacementRules: "nearest-area" as const,
    fanaticRules: one,
    legacyCoveCurioCommandCount: 2,
  };
  const old = historicalQuestStart(input, 2);
  expect(old.collectorPlacementRules).toBe("nearest-area");
  expect(old.fanaticRules).toEqual(one);
  expect(old.deepHorrorsRules).toEqual(two);
  expect(commandHistory(old, 1)).toEqual({
    cardReview: false,
    wealdTargets: false,
    coreMonsterHeaders: true,
    collectorPlacement: false,
    fanaticRules: false,
    shufflingHorror: true,
    darkestMidBossResolution: true,
    ancestorReplication: true,
  });
  expect(commandHistory(old, 2)).toEqual(commandHistory(start, 0));
  expect(recoveryStart(old, 1).legacyCoveCurioCommandCount).toBe(2);
  expect(recoveryStart(old, 1).deepHorrorsRules).toEqual(one);
  expect(old.deepHorrorsRules).toEqual(two);
  expect(() => validateQuestHistory({ ...start, deepHorrorsRules: two }, 1)).toThrow(/范围/);
  expect(() =>
    validateQuestHistory({ ...start, contentPacks: ["core"], legacyWealdTargetCommandCount: 0 }, 2),
  ).toThrow(/Weald/);
  expect(
    historicalQuestStart({ ...start, contentPacks: ["core"] }, 0).deepHorrorsRules,
  ).toBeUndefined();
});
