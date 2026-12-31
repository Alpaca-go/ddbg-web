import { expect, it } from "vitest";
import { createBattleState, type BattleEntity } from "@ddbg/engine";
import { groupStatuses } from "../../src/shared/status-tray";
import { bossVitals } from "../../src/battle/battle-insight";
import { battleResultLine } from "../../src/battle/battle-result-line";
import { unitChanges } from "../../src/battle/unit-changes";
import { blockedTargetHint } from "../../src/battle/battle-intent";
import { battleStep } from "../../src/battle/battle-step";

it("回合开始前的免费补给提示排除任务药水和工具，普通药水仍可使用", () => {
  const battle = createBattleState(1, { light: 5, skills: [], areas: [], entities: [] }).battle!;
  const pending = {
    type: "turnStartProvision",
    actorId: "hero-0",
    choice: { id: "turn-start:1", prompt: "", options: [{ id: "continue", label: "继续" }] },
  } as const;
  const reserved = { id: "dungeon-quest-provision:0", face: "potion" } as const;
  const tool = { id: "tool", face: "tool" } as const;
  for (const provisions of [[reserved], [tool, reserved]]) {
    expect(battleStep({ ...battle, pending, provisions }).hint).toContain("没有可直接使用的补给");
    expect(
      battleStep({ ...battle, pending, provisions: [...provisions, { id: "p", face: "potion" }] })
        .hint,
    ).toContain("可先使用补给（不耗行动）");
  }
});

it("生命和压力取实际变化，状态只统计层数变动，不把时长递减当作解除", () => {
  const entity: BattleEntity = {
    id: "a",
    hero: null,
    side: "hero",
    areaId: "A",
    stance: "aggressive",
    skillIds: [],
    wounds: 1,
    life: 8,
    stress: 1,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    statusStacks: [
      { kind: "bleed", amount: 2, remaining: 2 },
      { kind: "buff", remaining: 1 },
    ],
  };
  const b = createBattleState(1, { light: 5, skills: [], areas: [], entities: [] }).battle!;
  const changes = unitChanges(
    { ...b, entities: [entity] },
    {
      ...b,
      entities: [
        {
          ...entity,
          wounds: 3,
          stress: 3,
          statusStacks: [
            { kind: "bleed", amount: 2, remaining: 1 },
            { kind: "stun", remaining: 1 },
          ],
        },
      ],
    },
  );
  expect(changes.individual.get("a")).toEqual({
    life: -2,
    stress: 2,
    shared: false,
    effects: [
      { kind: "buff", count: -1 },
      { kind: "stun", count: 1 },
    ],
  });
  expect(unitChanges(undefined, b).individual.size).toBe(0);
});

it("只在所有角色和空区都不可选时汇总前置限制", () => {
  const options = new Map([["x", { reason: "当前姿态没有点亮，不能使用这张技能" }]]);
  expect(blockedTargetHint(options, new Map())).toContain("换到");
  expect(blockedTargetHint(options, new Map([["B", { choose() {} }]]))).toBeUndefined();
  expect(
    blockedTargetHint(new Map([["x", { reason: "必须选中有 Guard 的敌人" }]]), new Map()),
  ).toContain("守护");
});

it("队伍栏归类但不合并面值不同的流血层", () => {
  const groups = groupStatuses([
    { kind: "bleed", amount: 1, remaining: 2 },
    { kind: "buff", remaining: 1 },
    { kind: "bleed", amount: 3, remaining: 1 },
  ]);
  expect(groups.map((g) => [g.kind, g.count])).toEqual([
    ["bleed", 2],
    ["buff", 1],
  ]);
  expect(groups[0]?.title).toContain("流血 1 · 2 回合");
  expect(groups[0]?.title).toContain("流血 3 · 1 回合");
});

it("血肉只显示一个共用生命池，普通增援不算首领", () => {
  const battle = createBattleState(0, { light: 5, skills: [], areas: [], entities: [] }).battle!;
  const entity: BattleEntity = {
    side: "monster",
    hero: null,
    skillIds: [],
    id: "foe",
    areaId: "A",
    dodge: 0,
    guard: false,
    dead: false,
    wounds: 0,
    bleed: [],
    blight: [],
    monsterCardId: "monster_medium:p063",
  };
  const parts = [23, 24, 25, 26].map((n) => ({
    ...entity,
    id: "part" + n,
    monsterCardId: "monster_medium:warrens:p0" + n,
    oneBodyPoolId: "shared",
  }));
  const bars = bossVitals({
    ...battle,
    entities: [entity, ...parts],
    oneBodyPools: { shared: { life: 120, wounds: 30 } },
  });
  expect(bars).toHaveLength(1);
  expect(bars[0]).toMatchObject({ text: "90/120", percent: 75 });
  const rooms = { ...battle, entities: parts };
  const changed = unitChanges(
    { ...rooms, oneBodyPools: { shared: { life: 120, wounds: 30 } } },
    { ...rooms, oneBodyPools: { shared: { life: 120, wounds: 32 } } },
  );
  expect(changed.individual.size).toBe(0);
  expect([...changed.pools.values()]).toEqual([{ life: -2, stress: 0, effects: [], shared: true }]);
});

it("空区结算来自已发生事件，不捏造骰点或伤害", () => {
  const text = battleResultLine(
    [
      {
        type: "heroSkillEmptyAreaResolved",
        actorId: "A",
        skillId: "S",
        areaId: "B",
        roll: null,
        message: "",
      },
    ],
    () => "十字军",
    () => "Zealous Accusation",
  );
  expect(text).toBe("十字军 · Zealous Accusation → B 空区 · 未判定命中");
  expect(battleResultLine([], String, String)).toBe("");
});
