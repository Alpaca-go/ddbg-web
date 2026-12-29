import { createBattleState, type BattleEntity } from "@ddbg/engine";
import { expect, it } from "vitest";
import { areaTerrain, routeWarnings } from "./terrain";
import { monsterNumbers, vitality } from "./battle-insight";
const game = createBattleState(42, {
  light: 5,
  skills: [],
  entities: [],
  areas: [
    { id: "I1", adjacent: ["I3"], elevation: "normal", capacity: 2, warrensInfectiousMucus: true },
    {
      id: "I3",
      adjacent: ["I1", "I2"],
      elevation: "normal",
      capacity: 2,
      teleporter: true,
      teleporterStress: 2,
    },
    { id: "I2", adjacent: ["I3"], elevation: "normal", capacity: 2, templarsSpikes: true },
  ],
});
it("经过传送区逐次提示，尖刺只检查移动落点，原地结束不计进入", () => {
  expect(routeWarnings(game, ["I3", "I2", "I3", "I1"], "I1")).toEqual([
    "I3 进入 · 传送区 · 压力 +2",
    "I3 进入 · 传送区 · 压力 +2",
    "I1 若在此结束回合 · 感染黏液 · 有补给时弃 1 份",
  ]);
  expect(routeWarnings(game, ["I3", "I2"], "I1")[1]).toContain("尖刺");
  expect(routeWarnings(game, [], "I2")).toEqual([]);
  expect(areaTerrain(game, { ...game.battle!.areas[0]!, endTurnStress: 1 }).end).toBe(
    "压力 +1 · 感染黏液 · 有补给时弃 1 份",
  );
  expect(areaTerrain(game, { ...game.battle!.areas[2]!, evilGaze: true }).end).toContain(
    "负面怪癖",
  );
});
it("阵亡与换位不重排敌人编号，生命读共享池", () => {
  const m: BattleEntity = {
    id: "a",
    side: "monster",
    areaId: "I1",
    hero: null,
    skillIds: [],
    wounds: 1,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    stance: "aggressive",
    life: 3,
  };
  const other = { ...m, id: "b", oneBodyPoolId: "pool" };
  expect(monsterNumbers([{ ...m, dead: true, stance: "support" }, other]).get("b")).toBe(2);
  expect(
    vitality(other, { ...game.battle!, oneBodyPools: { pool: { life: 20, wounds: 5 } } }),
  ).toEqual({ text: "15/20", percent: 75 });
});
