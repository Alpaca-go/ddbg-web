import { describe, expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../data/src/core/write";
import { createBattleState, type BattleEntity } from "../../../src/shared/battle/battle";
import { nextBattleRoll } from "../../../src/shared/battle/battle-roll";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import { createConditionPool } from "../../../src/shared/core/conditions";
import {
  resolveMonsterSkillEffects,
  type MonsterCardView,
} from "../../../src/shared/core/monster-skill";
import { createLootState } from "../../../src/shared/trinkets/loot";

const coreData = loadNormalizedCorebox();

describe("战斗规则流程审计回归测试", () => {
  it("最后一次行动移入无相邻空位可挤出小型怪的满员区域时在扣减行动前直接拒绝，不产生 0 行动卡死", () => {
    const smallCard = coreData.monster_medium.cards.find((c) =>
      c.type_position_tags?.includes("Small"),
    )! as unknown as MonsterCardView;
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const state = createBattleState(7, {
      heroStats: [h0Stat] as never[],
      skills: [],
      monsters: [smallCard],
      areas: [
        { id: "A", elevation: "normal", adjacent: ["B"], capacity: 1 },
        { id: "B", elevation: "normal", adjacent: ["A"], capacity: 1 },
      ],
      entities: [
        {
          id: "h0",
          side: "hero",
          hero: "CRUSADER",
          heroStatId: h0Stat.id,
          heroLevel: 1,
          life: h0Stat.life,
          dodge: h0Stat.dodge,
          areaId: "A",
          stance: "aggressive",
          wounds: 0,
          stress: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
        {
          id: "m-small-b",
          side: "monster",
          hero: null,
          monsterCardId: smallCard.id,
          life: smallCard.life!,
          dodge: 0,
          areaId: "B",
          stance: "aggressive",
          stanceSlots: 1,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
        {
          id: "m-blocker-a",
          side: "monster",
          hero: null,
          monsterCardId: smallCard.id,
          life: smallCard.life!,
          dodge: 0,
          areaId: "A",
          stance: "defensive",
          stanceSlots: 1,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
      ],
      light: 5,
    });
    const lastAction: GameState = {
      ...state,
      battle: {
        ...state.battle!,
        encounter: {
          round: 1,
          deck: [],
          actedIds: [],
          turn: { type: "hero", actorId: "h0", actions: 1, usedSkillIds: [] },
        },
      },
    };
    // h0 离开 A 后 A 仍被 m-blocker-a 占满（capacity=1），B 的 Small 无相邻空区可去，须直接拒绝且保留 actions: 1
    const refused = applyCommand(lastAction, { type: "moveHero", actorId: "h0", path: ["B"] });
    expect(refused.events.some((e) => e.type === "commandRefused")).toBe(true);
    expect(refused.state.battle!.encounter!.turn).toMatchObject({
      type: "hero",
      actorId: "h0",
      actions: 1,
    });
  });

  it("存活英雄少于 4 人时允许通过换姿态行动移入相邻空姿态格", () => {
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const monsterCard = coreData.monster_medium.cards.find(
      (c) => c.id === "monster_medium:p001",
    )! as unknown as MonsterCardView;
    const base = createBattleState(7, {
      heroStats: [h0Stat] as never[],
      skills: [],
      monsters: [monsterCard],
      areas: [{ id: "A", elevation: "normal", adjacent: [], capacity: 4 }],
      entities: [
        {
          id: "h0",
          side: "hero",
          hero: "CRUSADER",
          heroStatId: h0Stat.id,
          heroLevel: 1,
          life: h0Stat.life,
          dodge: h0Stat.dodge,
          areaId: "A",
          stance: "aggressive",
          wounds: 0,
          stress: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
        {
          id: "m0",
          side: "monster",
          hero: null,
          monsterCardId: monsterCard.id,
          life: monsterCard.life!,
          dodge: 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 1,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
      ],
      light: 5,
    });
    const turnState: GameState = {
      ...base,
      battle: {
        ...base.battle!,
        encounter: {
          round: 1,
          deck: [],
          actedIds: [],
          turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [] },
        },
      },
    };
    const moved = applyCommand(turnState, {
      type: "changeStance",
      actorId: "h0",
      direction: "backward",
    });
    expect(moved.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(moved.state.battle!.entities.find((e) => e.id === "h0")?.stance).toBe("defensive");
  });

  it("0 压力英雄对自身使用非 Self 友方治疗打出暴击时保持 0 压力，不反增 1 点压力", () => {
    const vestalStat = coreData.hero_stat.cards.find((c) => c.name === "VESTAL" && c.level === 1)!;
    const divineGrace = coreData.hero_skill.cards.find(
      (c) => c.hero === "VESTAL" && c.name === "Divine Grace" && c.level === 1,
    )!;
    const monsterCard = coreData.monster_medium.cards.find(
      (c) => c.id === "monster_medium:p001",
    )! as unknown as MonsterCardView;
    const base = createBattleState(5, {
      heroStats: [vestalStat] as never[],
      skills: [divineGrace] as never[],
      monsters: [monsterCard],
      areas: [{ id: "A", elevation: "normal", adjacent: [], capacity: 4 }],
      entities: [
        {
          id: "vestal",
          side: "hero",
          hero: "VESTAL",
          heroStatId: vestalStat.id,
          heroLevel: 1,
          life: vestalStat.life,
          dodge: vestalStat.dodge,
          areaId: "A",
          stance: "ranged",
          wounds: 6,
          stress: 0,
          skillIds: [divineGrace.id],
          buffStacks: 10, // 必暴击
          statusStacks: Array.from({ length: 10 }, () => ({ kind: "buff" as const, remaining: 2 })),
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        } satisfies BattleEntity,
        {
          id: "m0",
          side: "monster",
          hero: null,
          monsterCardId: monsterCard.id,
          life: monsterCard.life!,
          dodge: 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 1,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
      ],
      light: 5,
    });
    const turnState: GameState = {
      ...base,
      battle: {
        ...base.battle!,
        encounter: {
          round: 1,
          deck: [],
          actedIds: [],
          turn: { type: "hero", actorId: "vestal", actions: 2, usedSkillIds: [] },
        },
      },
    };
    const healed = applyCommand(turnState, {
      type: "playHeroSkill",
      actorId: "vestal",
      targetId: "vestal",
      skillId: divineGrace.id,
    });
    expect(healed.events.some((e) => e.type === "commandRefused")).toBe(false);
    const ev = healed.events.find((e) => e.type === "heroSkillResolved");
    expect(ev && "resolution" in ev ? ev.resolution.outcome : null).toBe("crit");
    expect(healed.state.battle!.entities.find((e) => e.id === "vestal")!.stress).toBe(0);
  });

  it("怪物技能层透传极暗首领 +1 Crit，且迫近威胁平面加伤在防护减半前生效", () => {
    const soldier = coreData.monster_medium.cards.find(
      (c) => c.id === "monster_medium:p001",
    )! as unknown as MonsterCardView;
    const combatBase = {
      actor: { id: "m", wounds: 0 },
      target: {
        id: "h",
        side: "hero" as const,
        wounds: 0,
        dodge: 0,
        stress: 0,
        protection: true,
      },
      areaDistance: 1,
      light: 5,
    };
    // 骰面 2：默认命中，stygianBossCrit: true 时提升为暴击
    const plain = resolveMonsterSkillEffects(soldier, 1, combatBase, 2);
    const stygian = resolveMonsterSkillEffects(
      soldier,
      1,
      { ...combatBase, stygianBossCrit: true },
      2,
    );
    expect(plain.status === "resolved" ? plain.resolution.outcome : null).toBe("hit");
    expect(stygian.status === "resolved" ? stygian.resolution.outcome : null).toBe("crit");

    // 骰面 8 命中（Bone Soldier 基础伤害 5）：无加伤减半为 ceil(5/2)=3；加 threatFlatDamageBonus=2 后基础总伤 7，再经 Protection 减半应为 ceil(7/2)=4（而非旧逻辑 ceil(5/2)+2=5）
    const plainHit = resolveMonsterSkillEffects(soldier, 1, combatBase, 8);
    expect(plainHit.status === "resolved" ? plainHit.resolution.damageDealt : null).toBe(3);
    const withThreatAndProt = resolveMonsterSkillEffects(
      soldier,
      1,
      { ...combatBase, threatFlatDamageBonus: 2 },
      8,
    );
    expect(withThreatAndProt.status).toBe("resolved");
    if (withThreatAndProt.status === "resolved") {
      expect(withThreatAndProt.resolution.damageDealt).toBe(4);
      const attackWound = withThreatAndProt.healthEffects.find(
        (e) => e.source === "attack",
      )?.effect;
      expect(attackWound).toEqual({ type: "wounds", amounts: [4] });
    }
  });

  it("战斗摸宝箱掷金币 d10 掷出 10 / 1 时分别触发 Bad Gambler 与 Skilled Gambler 怪癖", () => {
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const monsterCard = coreData.monster_medium.cards.find(
      (c) => c.id === "monster_medium:p001",
    )! as unknown as MonsterCardView;
    const badGamblerId = coreData.quirk.cards.find((q) => q.name === "Bad Gambler")!.id;
    const skilledGamblerId = coreData.quirk.cards.find((q) => q.name === "Skilled Gambler")!.id;

    const findCursor = (targetRoll: number) => {
      let c = 0;
      while (nextBattleRoll(7, c) !== targetRoll) c += 1;
      return c;
    };

    const makeChestState = (quirkId: string, cursor: number, stress: number): GameState => {
      const pool = createLootState();
      const token = pool.available.find((t) => t.kind === "doubleGold")!;
      const base = createBattleState(7, {
        heroStats: [h0Stat] as never[],
        skills: [],
        monsters: [monsterCard],
        areas: [{ id: "A", elevation: "normal", adjacent: [], capacity: 4 }],
        entities: [
          {
            id: "h0",
            side: "hero",
            hero: "CRUSADER",
            heroStatId: h0Stat.id,
            heroLevel: 1,
            life: h0Stat.life,
            dodge: h0Stat.dodge,
            areaId: "A",
            stance: "aggressive",
            wounds: 0,
            stress,
            quirkIds: [quirkId],
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
          {
            id: "m0",
            side: "monster",
            hero: null,
            monsterCardId: monsterCard.id,
            life: monsterCard.life!,
            dodge: 0,
            areaId: "A",
            stance: "aggressive",
            stanceSlots: 1,
            wounds: 0,
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
        ],
        light: 5,
        provisions: [],
        lootAreas: ["A"],
        conditions: createConditionPool(coreData.disease.cards, coreData.quirk.cards),
      });
      return {
        ...base,
        battle: {
          ...base.battle!,
          rngCursor: cursor,
          loot: {
            ...pool,
            available: pool.available.filter((t) => t.id !== token.id),
            placed: [{ ...token, areaId: "A", revealed: false }],
          },
          encounter: {
            round: 1,
            deck: [],
            actedIds: [],
            turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [] },
          },
        },
      };
    };

    // 掷出 10：Bad Gambler 承受 HL(1) 点伤口，同时正常获得 20 金币
    const badRes = applyCommand(makeChestState(badGamblerId, findCursor(10), 2), {
      type: "interactLoot",
      actorId: "h0",
    });
    expect(badRes.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(badRes.state.battle!.loot!.gold).toBe(20);
    expect(badRes.state.battle!.entities.find((e) => e.id === "h0")!.wounds).toBe(1);

    // 掷出 1：Skilled Gambler 恢复 1 点压力，同时正常获得 2 金币
    const skilledRes = applyCommand(makeChestState(skilledGamblerId, findCursor(1), 3), {
      type: "interactLoot",
      actorId: "h0",
    });
    expect(skilledRes.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(skilledRes.state.battle!.loot!.gold).toBe(2);
    expect(skilledRes.state.battle!.entities.find((e) => e.id === "h0")!.stress).toBe(2);
  });
});
