import {
  createBattleState,
  type BattleEntity,
  type EncounterState,
  type GameState,
} from "@ddbg/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  FormalBattleInitiative,
  initiativeOutlook,
} from "../../src/tabletop/sections/formal-battle-initiative";

const common = {
  areaId: "A",
  skillIds: [],
  wounds: 0,
  dodge: 0,
  guard: false,
  dead: false,
  bleed: [],
  blight: [],
};
const entities: BattleEntity[] = [
  { ...common, id: "first", side: "hero", hero: "CRUSADER", stance: "aggressive", stress: 0 },
  { ...common, id: "second", side: "hero", hero: "HELLION", stance: "defensive", stress: 0 },
  { ...common, id: "old", side: "monster", hero: null, stance: "aggressive", life: 8, dead: true },
  { ...common, id: "foe", side: "monster", hero: null, stance: "ranged", life: 8 },
];
const base = createBattleState(1, {
  light: 4,
  skills: [],
  entities,
  areas: [{ id: "A", adjacent: [], elevation: "normal", capacity: 4 }],
});
const name = (id: string) => (id === "foe" ? "Bone Arbalist" : id);
function preview(changes: Partial<EncounterState>, limit = true, units = entities) {
  const encounter: EncounterState = {
    round: 1,
    turn: { type: "awaitingInitiative" },
    deck: ["monster", "hero", "hero"],
    actedIds: [],
    ...changes,
  };
  const game: GameState = { ...base, battle: { ...base.battle!, entities: units, encounter } };
  const original = structuredClone(game);
  const outlook = initiativeOutlook(game, name, limit);
  const html = renderToStaticMarkup(
    <FormalBattleInitiative
      encounter={encounter}
      fourRoundLimit={limit}
      entityName={name}
      outlook={outlook}
      revealed={[]}
    />,
  );
  expect(game).toEqual(original);
  return html;
}

it("只显示双方的余牌和候选，打乱隐藏牌序不会改变输出，阵亡不重排怪物编号", () => {
  const before = preview({});
  expect(before).toEqual(preview({ deck: ["hero", "monster", "hero"] }));
  expect(before).toContain("英雄 2 · 怪物 1");
  expect(before).toContain("十字军");
  expect(before).toContain("2 · Bone Arbalist");
  const swapped = entities.map((e) =>
    e.side === "hero"
      ? { ...e, stance: e.id === "first" ? ("defensive" as const) : ("aggressive" as const) }
      : e,
  );
  expect(preview({}, true, swapped)).toContain("恶女");
});

it("行动中不把当前英雄再列为候选，无人可动和无牌分开提示", () => {
  const turn = { type: "hero", actorId: "first", actions: 2, usedSkillIds: [] } as const;
  expect(preview({ turn, deck: ["hero", "monster"] })).toContain('data-candidate-id="second"');
  const only = preview({ turn, deck: ["hero"], actedIds: ["second"] });
  expect(only).toContain("仅剩英雄牌");
  expect(only).toContain("无人可行动");
  expect(only).toContain("本轮已抽完");
  expect(only).not.toContain("data-candidate-id");
});

it("普通末轮提示撤退，首领行动未结算时不推测下一只怪物，空堆与终局不预告", () => {
  const last = { round: 4, turn: { type: "monster", actorId: "foe" } } as const;
  expect(preview(last)).toContain("最后一轮 · 未胜将撤退");
  const boss = preview(last, false);
  expect(boss).toContain("无上限");
  expect(boss).not.toContain("未胜将撤退");
  expect(boss).toContain("回合结算后确定");
  expect(preview({ deck: [] })).toContain("本轮先攻牌已抽完");
  const finished = preview({ round: 4, turn: { type: "finished", outcome: "victory" } });
  expect(finished).not.toContain("未胜将撤退");
  expect(finished).not.toContain("data-candidate-id");
});
