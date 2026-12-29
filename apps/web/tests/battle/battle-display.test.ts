import { expect, it } from "vitest";
import { createBattleState, type BattleEntity } from "@ddbg/engine";
import { groupStatuses } from "../../src/shared/status-tray";
import { bossVitals } from "../../src/battle/battle-insight";
import { battleResultLine } from "../../src/battle/battle-result-line";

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
