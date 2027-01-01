import "../dungeon-sandbox/web-catalogs";
import { expect, it } from "vitest";
import {
  campaignEvents,
  createCoreDungeonQuest,
  resolveHeroSkill,
  type GameEvent,
  type GameState,
  type BattleEntity,
} from "@ddbg/engine";
import { trinketBattle } from "../../../../packages/engine/tests/helpers/trinket-battle";
import { coreParty } from "../../../../packages/engine/tests/helpers/core-quest";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { battleLines } from "../../src/battle/battle-feedback";
import { labelPosition } from "../../src/battle/battle-impacts";
import { battleData } from "virtual:quest-battle-data";

const { state } = trinketBattle([]);
const game: GameState = {
  ...createCoreDungeonQuest(15, "quest:p001", "standard", coreParty, taskSources),
  battle: state.battle,
};
const skill = battleData.skills.find((s) => s.name === "Zealous Accusation" && s.level === 1)!;
const base = resolveHeroSkill(
  skill,
  { target: { id: "m", side: "monster", wounds: 0, dodge: 0 } },
  5,
);
if (base.status !== "resolved") throw Error(base.reason ?? "未获得技能结算");
function step(events: GameEvent[], patch: Record<string, Partial<BattleEntity>> = {}) {
  const next = {
    ...game,
    battle: {
      ...state.battle,
      entities: state.battle.entities.map((e) => ({ ...e, ...patch[e.id] })),
    },
  };
  return campaignEvents(game, { state: next, events });
}
const attack = {
  type: "heroSkillResolved",
  actorId: "h0",
  message: "出手",
  roll: 5,
  resolution: base,
} as const;
it("等待自身位移时不提前报伤害，接续后攻击、压力与反击同组，骰点可查", () => {
  const pending = step([{ ...attack, phase: "ownPending" }]);
  const settled = step(
    [{ ...attack, phase: "afterOwn", resolution: { ...base, riposteDamage: 2 } }],
    { h0: { wounds: 2, stress: 4 }, m: { wounds: base.damageDealt! } },
  );
  const lines = battleLines(game, [...pending, ...settled], true);
  expect(lines).toHaveLength(2);
  expect(lines[0]?.impacts).toEqual([]);
  expect(lines[1]?.preview).toBe(true);
  expect(lines[1]?.detail).toContain("d10 5");
  expect(lines[1]?.impacts).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: "h0", tone: "stress", text: "压力 +1" }),
      expect.objectContaining({ id: "h0", tone: "riposte", text: "反击 −2" }),
      expect.objectContaining({ id: "m", tone: "hit" }),
    ]),
  );
});
it("区分落空、防护、暴击与阵亡，阵亡时仍保留原格", () => {
  const rows = step(
    [
      {
        ...attack,
        type: "heroSkillTargetsResolved",
        resolutions: [
          { ...base, outcome: "miss", damageDealt: null },
          { ...base, targetId: "m2", outcome: "crit", damageDealt: 4, targetDead: true },
        ],
        protectionSaved: [{ id: "m2", amount: 3 }],
      },
    ],
    { m2: { dead: true, wounds: 8 } },
  );
  const [line] = battleLines(game, rows);
  expect(line?.impacts.map((p) => p.tone)).toEqual(["miss", "crit", "block", "death"]);
  expect(line?.impacts.at(-1)).toMatchObject({ id: "m2", area: "a" });
  expect(line?.trace).toEqual({ actor: "h0", theme: "attack", targets: ["m", "m2"] });
  expect(line?.positions.get("m2")).toBe("a");
  expect(line?.detail).toContain("防护抵消 3");
});
it("满血治疗量按实际生命变化展示，战斗开始后不混入旧房间记录", () => {
  const start = step([{ type: "roundStarted", message: "开始", round: 1 }]);
  const heal = step([
    {
      ...attack,
      resolution: {
        ...base,
        targetId: "h0",
        effect: "heal",
        damageDealt: null,
        printedAmount: 5,
        outcome: "crit",
      },
    },
  ]);
  const lines = battleLines(game, [...step([attack]), ...start, ...heal]);
  expect(lines).toHaveLength(2);
  expect(lines[1]?.impacts).toEqual([
    expect.objectContaining({ id: "h0", tone: "heal", text: "暴击治疗 +0" }),
  ]);
  expect(lines[1]?.trace).toEqual({ actor: "h0", theme: "support", targets: ["h0"] });
});
it("状态新增和解除独立于生命，回合数递减不报解除", () => {
  const before = {
    ...game,
    battle: {
      ...state.battle,
      entities: state.battle.entities.map((e) =>
        e.id !== "h0"
          ? e
          : {
              ...e,
              statusStacks: [
                { kind: "bleed" as const, remaining: 2, amount: 2 },
                { kind: "stun" as const, remaining: 1 },
              ],
            },
      ),
    },
  };
  const next = {
    ...game,
    battle: {
      ...state.battle,
      entities: state.battle.entities.map((e) =>
        e.id !== "h0"
          ? e
          : {
              ...e,
              wounds: 2,
              statusStacks: [
                { kind: "bleed" as const, remaining: 1, amount: 2 },
                { kind: "guard" as const, remaining: 2 },
              ],
            },
      ),
    },
  };
  const [row] = battleLines(
    game,
    campaignEvents(before, {
      state: next,
      events: [
        {
          type: "statusTurnStarted",
          entityId: "h0",
          stunned: true,
          woundAmounts: [2],
          message: "回合开始",
        },
      ],
    }),
  );
  expect(row?.impacts.map((p) => p.text)).toEqual([
    "眩晕触发",
    "流血 -2",
    "解除眩晕",
    "守护 2回合",
  ]);
});
it("同一次出手分开显示免疫和抗性，抵抗后保留实际时长", () => {
  const before = {
    ...game,
    battle: {
      ...state.battle,
      monsters: state.battle.monsters!.map((m) => ({
        ...m,
        rules: { ...m.rules, resistances: ["bleed"], immunities: ["stun"] },
      })),
    },
  };
  const next = {
    ...before,
    battle: {
      ...before.battle,
      entities: before.battle.entities.map((e) =>
        e.id === "m"
          ? { ...e, statusStacks: [{ kind: "bleed" as const, amount: 1, remaining: 2 }] }
          : e,
      ),
    },
  };
  const [line] = battleLines(
    game,
    campaignEvents(before, {
      state: next,
      events: [
        {
          ...attack,
          resolution: {
            ...base,
            targetStatusEffects: [
              { kind: "bleed", amount: 1, duration: 3 },
              { kind: "stun", duration: 1 },
            ],
          },
        },
      ],
    }),
  );
  expect(line?.impacts.map((p) => p.text)).toEqual(
    expect.arrayContaining(["抵抗流血", "免疫眩晕", "流血 1×2回合"]),
  );
});
it("棋盘边界和同区两名目标的文字避让", () => {
  const a = labelPosition({ x: 10, y: 12 }, 98, 46, 310, 310, []);
  const b = labelPosition({ x: 17, y: 9 }, 98, 46, 310, 310, [a]);
  for (const p of [a, b]) {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x + p.w).toBeLessThanOrEqual(310);
  }
  expect(b.x >= a.x + a.w || b.y >= a.y + a.h).toBe(true);
});
