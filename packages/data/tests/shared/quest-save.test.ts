import { expect, it } from "vitest";
import { savedCommandSchema } from "../../src/shared/quest-save";

it("命令按类型和村庄技能选取严格分支，不能交叉填写目标、模式或额外参数", () => {
  const actorId = "hero";
  const skill = { type: "useHamletSkill", actorId };
  const targeted = { ...skill, skill: "darkRitual", targetId: "ally" };
  const self = { ...skill, skill: "cleanGuns" };
  const choice = { ...skill, skill: "woundCare", woundCareMode: "quirk", quirkId: "quirk:p001" };
  const noPayload = { type: "drawInitiative" };
  const turn = { type: "autoMonsterTurn", actorId, chainCrowding: true };
  for (const accepted of [targeted, self, choice, noPayload, turn]) {
    expect(savedCommandSchema.parse(accepted)).toEqual(accepted);
    expect(savedCommandSchema.safeParse({ ...accepted, state: {} }).success).toBe(false);
  }
  for (const invalid of [
    { ...targeted, targetId: undefined },
    { ...targeted, woundCareMode: "heal" },
    { ...self, targetId: "ally" },
    { ...self, skill: "woundCare" },
    { ...choice, skill: "darkRitual" },
    { ...choice, targetId: "ally" },
    { ...noPayload, actorId },
    { ...turn, chainCrowding: false },
    { ...skill, skill: "unknown" },
    { type: "unknown" },
  ])
    expect(savedCommandSchema.safeParse(invalid).success).toBe(false);
});
