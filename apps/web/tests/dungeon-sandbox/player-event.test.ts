import "./web-catalogs";
import { expect, it } from "vitest";
import { createBattleState, resolveHeroSkill, type GameEvent } from "@ddbg/engine";
import { battleData } from "virtual:quest-battle-data";
import { playerEvent } from "../../src/dungeon-sandbox/player-event";

const game = createBattleState(1, { light: 5, skills: [], areas: [], entities: [] });
const skill = battleData.skills.find((s) => s.name === "Zealous Accusation" && s.level === 1)!;
const rabble = battleData.monsters.find((m) => m.name === "Bone Rabble")!;

function event(shared = false): GameEvent {
  const resolution = resolveHeroSkill(
    skill,
    { target: { id: "enemy", side: "monster", wounds: 0, dodge: 0 } },
    8,
  );
  return {
    type: "heroSkillTargetsResolved",
    actorId: "hero-0",
    roll: 8,
    resolutions: [resolution],
    message: "原始结算",
    battleLog: {
      round: 1,
      units: [
        {
          id: "hero-0",
          hero: "CRUSADER",
          number: undefined,
          monsterCardId: undefined,
          from: 17,
          to: 17,
          shared: false,
        },
        { id: "enemy", hero: null, monsterCardId: rabble.id, number: 1, from: 6, to: 1, shared },
      ],
    },
  };
}

it("当前战场已经没有目标时，日志仍能检索原英雄、技能、骰点、目标和生命变化", () => {
  const line = playerEvent(game, event());
  expect(line).toMatch(
    /十字军.*Zealous Accusation.*d10 8.*1 · Bone Rabble.*命中.*伤害 5.*生命 6 → 1/,
  );
  expect(line).not.toMatch(/enemy|hero-0|原始结算|NaN|undefined/);
});

it("共享生命不按单一受击部位重复扣减，额外结算阶段不重复显示骰点", () => {
  const hit = event(true);
  if (hit.type !== "heroSkillTargetsResolved") throw new Error("目标结算缺失");
  const text = playerEvent(game, { ...hit, phase: "afterOwn" });
  expect(text).toContain("Bone Rabble");
  expect(text).not.toMatch(/生命|d10/);
});

it("部署记录的技术信息只供展开查看", () => {
  const text = playerEvent(game, {
    type: "dungeonUpdated",
    message: "部署 4 名守卫",
    detail: "牌堆校验",
  });
  expect(text).toBe("部署 4 名守卫");
});
