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

it("地形触发保留已经离场的怪物名，隐藏内部触发标识", () => {
  const row = playerEvent(game, {
    type: "passiveTriggered",
    entityId: "enemy",
    trigger: "warrensBlightedWaterEndTurn",
    message: "warrensBlightedWaterEndTurn：4×腐蚀 2t",
    battleLog: event().battleLog!,
  });
  expect(row).toBe("1 · Bone Rabble · 腐蚀水域 · 回合结束：4×腐蚀 2 回合");
});

it("部署记录的技术信息只供展开查看", () => {
  const text = playerEvent(game, {
    type: "dungeonUpdated",
    message: "部署 4 名守卫",
    detail: "牌堆校验",
  });
  expect(text).toBe("部署 4 名守卫");
});

it("阵容变化后仍可用中文楼名和已丢弃的骰面查找记录", () => {
  const blocked = playerEvent(game, {
    type: "dungeonUpdated",
    message: "第1天：d10 6→9，封锁graveyard、nomadWagon；等待hero-0的村庄行动",
    heroNames: { "hero-0": "CRUSADER" },
  });
  expect(blocked).toContain("封锁墓地、游商马车");
  expect(blocked).toContain("十字军");
  expect(
    playerEvent(game, {
      type: "dungeonUpdated",
      message: "Perfect Replication：Torch -1（4）；召唤 Perfect Reflection → ranged",
    }),
  ).toBe("Perfect Replication：光照 -1（4）；召唤 Perfect Reflection → 远程");
  expect(
    playerEvent(game, {
      type: "dungeonUpdated",
      message: "旧事件",
      detail: "dice-2",
      report: { kind: "discard", source: "Deep in the Warrens", face: "torch" },
    }),
  ).toBe("Deep in the Warrens · 弃置 1 份火把");
});

it("补给按实际变化报告，满生命不虚报治疗，弃置不等于消耗", () => {
  const item = {
    type: "provisionConsumed",
    entityId: "hero-0",
    heroNames: { "hero-0": "CRUSADER" },
    face: "food",
    provisionId: "food-1",
    message: "补给已处理",
  } as const;
  expect(playerEvent(game, { ...item, effect: "heal", change: { from: 17, to: 17 } })).toBe(
    "十字军 · 消耗 1 份食物 · 生命 17 → 17",
  );
  expect(playerEvent(game, { ...item, effect: "discard" })).toBe("十字军 · 弃置 1 份食物");
});

it("死门初入与后续死亡分别显示，未掷骰时不虚构骰面", () => {
  const wound = {
    type: "heroHealthResolved",
    entityId: "hero-0",
    heroNames: { "hero-0": "CRUSADER" },
    effect: { type: "wounds", amounts: [4] },
    message: "已结算",
  } as const;
  const resolution = {
    status: "resolved",
    state: { life: 17, wounds: 17, dead: false },
    enteredDeathDoor: true,
    leftDeathDoor: false,
    deathblow: false,
    face: null,
  } as const;
  const first = playerEvent(game, { ...wound, resolution });
  expect(first).toContain("生命 0/17 · 进入死门");
  expect(first).not.toContain("死门骰");
  const fallen = playerEvent(game, {
    ...wound,
    resolution: {
      ...resolution,
      state: { ...resolution.state, dead: true },
      enteredDeathDoor: false,
      deathblow: true,
      face: "skull",
    },
  });
  expect(fallen).toContain("死门骰 · 骷髅 · 阵亡");
});
