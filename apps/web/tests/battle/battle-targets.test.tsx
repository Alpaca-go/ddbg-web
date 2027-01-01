import "../dungeon-sandbox/web-catalogs";
import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createBattleState, type BattleEntity, type GameState } from "@ddbg/engine";
import { battleData } from "virtual:quest-battle-data";
import { battleIntent, currentSkillTargets, type Aim } from "../../src/battle/battle-intent";
import { SkillAim } from "../../src/battle/skill-aim";
import { BattleSkillButton } from "../../src/battle/battle-skill-button";
import { skillStats } from "../../src/battle/skill-stats";
import { playerText } from "../../src/shared/hero-name";
import { conditionCardNames } from "../../src/shared/card-rule-catalog";

const skill = battleData.skills.find((s) => s.name === "Zealous Accusation" && s.level === 1)!;

it("右栏只呈现真实卡面属性，区分精准、暴击效果、治疗与控制", () => {
  const first = (name: string) => battleData.skills.find((s) => s.name === name && s.level === 1)!;
  expect(Object.fromEntries(skillStats(skill))).toEqual({
    消耗: 1,
    距离: 1,
    精准: 9,
    伤害: 5,
    暴击伤害: 9,
  });
  expect(Object.fromEntries(skillStats(first("Divine Grace")))).toEqual({
    消耗: 1,
    距离: "0–1",
    精准: 12,
    治疗: 3,
    暴击治疗: 5,
  });
  expect(Object.fromEntries(skillStats(first("Barbaric YAWP!")))).toEqual({
    消耗: 1,
    距离: 0,
    精准: 10,
    眩晕: "1 回合",
  });
  expect(skillStats(first("Solemnity"))).toContainEqual(["目标", "自身"]);
});

it("技能按钮直接显示英文卡名和罗马数字等级", () => {
  const html = renderToStaticMarkup(
    <BattleSkillButton
      skill={skill}
      stance="aggressive"
      back={false}
      selected
      used={false}
      opportunity="角色"
      index={1}
      pick={vi.fn()}
    />,
  );
  expect(html).toContain('class="ability-title">Zealous Accusation I</span>');
});

// 十字军在 A，B 是唯一射程 1 的区域。C 永远超出射程。
function aimAt(occupied: number, aim: Aim = { ids: [] }, blocked = false) {
  const actor: BattleEntity = {
    id: "crusader",
    side: "hero",
    hero: "CRUSADER",
    stance: blocked ? "support" : "aggressive",
    areaId: "A",
    skillIds: [skill.id],
    wounds: 0,
    stress: 0,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const foes = Array.from({ length: 3 }, (_, i): BattleEntity => ({
    wounds: 0,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    id: "foe" + i,
    side: "monster",
    hero: null,
    life: 8,
    stance: (["aggressive", "defensive", "ranged"] as const)[i]!,
    stanceSlots: 1,
    skillIds: [],
    areaId: i < occupied ? "B" : "C",
  }));
  const base = createBattleState(1, {
    light: 4,
    skills: [skill],
    entities: [actor, ...foes],
    areas: [["B"], ["A", "C"], ["B"]].map((adjacent, i) => ({
      id: ["A", "B", "C"][i]!,
      adjacent,
      elevation: "normal",
      capacity: 4,
    })),
  });
  const game: GameState = {
    ...base,
    battle: {
      ...base.battle!,
      encounter: {
        round: 1,
        deck: ["monster"],
        actedIds: [],
        turn: { type: "hero", actorId: actor.id, actions: 2, usedSkillIds: [] },
      },
    },
  };
  const select = vi.fn(),
    send = vi.fn();
  const { board, skill: targeting } = battleIntent(
    game,
    "skills",
    skill,
    aim,
    select,
    [],
    vi.fn(),
    null,
    send,
  );
  const html = renderToStaticMarkup(
    <SkillAim
      battle={game.battle!}
      aim={aim}
      setAim={select}
      targeting={targeting!}
      forecast={board.forecast}
      name={(id) => id}
      caption="试算"
      skill={skill}
      back={false}
      send={send}
      cancel={vi.fn()}
      alternative={null}
    />,
  );
  expect(send).not.toHaveBeenCalled();
  return {
    game,
    select,
    send,
    board,
    html,
    target: targeting!,
    available: currentSkillTargets(game)?.get(skill.id),
  };
}

it("空区、仅一个角色和姿态不符分别呈现真实的可选项", () => {
  const empty = aimAt(0);
  expect(empty.available).toBe("空区");
  expect(empty.target.emptyAreaIds).toEqual(["B"]);
  expect(empty.html).not.toContain('aria-label="目标"');
  expect(empty.html).toContain("仍消耗行动和技能");
  const emptyCast = aimAt(0, { ids: [], empty: "B" });
  expect(emptyCast.target.chosen?.reason).toBeFalsy();
  expect(emptyCast.html).toContain("向 B 空放 · 消耗 1 行动");
  expect(emptyCast.html).toContain("risk-alert");
  const single = aimAt(1, { ids: ["foe0"] });
  expect(single.target.emptyAreaIds).toEqual([]);
  expect(single.html).not.toContain("空区");
  expect(single.html).toContain("本区无其他可选目标，可施放");
  const blocked = aimAt(0, { ids: [] }, true);
  expect(blocked.available).toBe("未找到");
  expect(blocked.html).not.toContain("<select");
  expect(blocked.html).toContain("当前姿态不可用");
});

it("召唤和挤占选项与棋盘使用相同的怪物名称，不会截取同名前缀", () => {
  const { game } = aimAt(2);
  const name = (id: string) => (id === "foe0" ? "1 · Bone Rabble" : "2 · Bone Soldier");
  expect(playerText(game, "挤出 foe0 → 区域 C", name)).toBe("挤出 1 · Bone Rabble → 区域 C");
  expect(playerText(game, "追加状态到 foe1", name)).toBe("追加状态到 2 · Bone Soldier");
  expect(playerText(game, "foe0:other", name)).toBe("foe0:other");
  expect(conditionCardNames("已获得疾病 disease:p002")).toBe("已获得疾病 Bulimic");
});

it("同区多选允许少选确认，满额后仍可取消，棋盘选择不提前派发", () => {
  const waiting = aimAt(3);
  expect(waiting.html).toContain("选择目标 0/2");
  expect(waiting.html).toContain("请先选择目标");
  expect(waiting.html.match(/aria-label="选择目标 · /g)).toHaveLength(3);
  const one = aimAt(3, { ids: ["foe0"] });
  expect(one.html).toContain("选择目标 1/2");
  expect(one.html).toContain("可施放或继续同区多选");
  expect(one.target.chosen?.reason).toBeFalsy();
  one.board.entity("foe1").choose!();
  expect(one.select).toHaveBeenCalledWith({ ids: ["foe0", "foe1"] });
  expect(one.send).not.toHaveBeenCalled();
  const two = aimAt(3, { ids: ["foe0", "foe1"] });
  expect(two.target.canAdd).toBe(false);
  expect(two.target.chosen?.reason).toBeFalsy();
  expect(two.board.entity("foe2").choose).toBeUndefined();
  expect(two.board.forecast).toHaveLength(2);
  expect(two.html).toContain("选择目标 2/2");
  expect(two.html.match(/aria-label="选择目标 · /g)).toHaveLength(2);
  expect(two.html).toContain("攻击 2 个目标");
  two.board.entity("foe0").choose!();
  expect(two.select).toHaveBeenCalledWith({ ids: ["foe1"] });
  expect(two.send).not.toHaveBeenCalled();
});

it("逆序选敌时保持原始目标，试算与编号同序，卡面精准和伤害常驻", () => {
  const { html, board, target } = aimAt(3, { ids: ["foe2", "foe0"] });
  expect(board.forecast?.map((row) => row.targetId)).toEqual(["foe2", "foe0"]);
  expect(target.chosen?.reason).toBeFalsy();
  expect(html.match(/class="forecast-id">[^<]+/g)).toEqual([
    'class="forecast-id">1 号',
    'class="forecast-id">3 号',
  ]);
  expect(html).toContain("<dt>精准</dt><dd>9</dd>");
  expect(html).toContain("<dt>伤害</dt><dd>5</dd>");
  expect(html).toContain("命中 90%");
});
