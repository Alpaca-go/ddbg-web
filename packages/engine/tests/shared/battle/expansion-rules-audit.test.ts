import { describe, expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../data/src/core/write";
import { createBattleState } from "../../../src/shared/battle/battle";
import { removeCasualties, finishTurn } from "../../../src/shared/dungeon/encounter";
import { registerCovePackHooks } from "../../../src/cove/index";
import { registerWarrensPackHooks } from "../../../src/warrens/index";
import { readPounderThreatContext } from "../../../src/weald/bosses/pounder/pounder-threat-runtime";
import { pounderContextForLevel } from "../../../src/weald/bosses/pounder/pounder-shared";
import { buildLocationActTransitionPlan } from "../../../src/shared/hamlet/act-transition-plan";
import type { MonsterCardView } from "../../../src/shared/core/monster-skill";

const coreData = loadNormalizedCorebox();

function dummyMonster(id: string, life: number): MonsterCardView {
  return {
    id,
    life,
    verification: { unverified: false },
    skills: [],
    stanceGroups: [],
  };
}

describe("三扩展（Weald / Cove / Warrens）规则书审计回归测试", () => {
  it("Cove Boss（Shambler / Siren / Drowned Crew）阵亡时立即移除场上剩余随从怪物", () => {
    registerCovePackHooks();
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const base = createBattleState(7, {
      heroStats: [h0Stat] as never[],
      skills: [],
      monsters: [
        dummyMonster("monster_large:cove:p006", 40),
        dummyMonster("monster_medium:cove:p001", 10),
      ],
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
          id: "boss:siren",
          side: "monster",
          hero: null,
          monsterCardId: "monster_large:cove:p006",
          life: 40,
          dodge: 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 2,
          wounds: 40,
          skillIds: [],
          guard: false,
          dead: true,
          bleed: [],
          blight: [],
        },
        {
          id: "summon:grouper",
          side: "monster",
          hero: null,
          monsterCardId: "monster_medium:cove:p001",
          life: 10,
          dodge: 0,
          areaId: "A",
          stance: "ranged",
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
    });

    const withEncounter = {
      ...base,
      battle: {
        ...base.battle!,
        coveMechanics: true as const,
        encounter: {
          round: 1,
          deck: [] as const,
          actedIds: [],
          turn: { type: "hero" as const, actorId: "h0", actions: 1, usedSkillIds: [] },
        },
      },
    };
    const cleared = removeCasualties({ state: withEncounter, events: [] }, ["boss:siren"]);
    expect(cleared.state.battle!.entities.find((e) => e.id === "summon:grouper")!.dead).toBe(true);
  });

  it("Warrens Swine Prince 阵亡时立即移除 Wilbur", () => {
    registerWarrensPackHooks();
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const base = createBattleState(7, {
      heroStats: [h0Stat] as never[],
      skills: [],
      monsters: [
        dummyMonster("monster_large:warrens:p005", 50),
        dummyMonster("monster_medium:warrens:p022", 10),
      ],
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
          id: "boss:swine-prince",
          side: "monster",
          hero: null,
          monsterCardId: "monster_large:warrens:p005",
          life: 50,
          dodge: 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 2,
          wounds: 50,
          skillIds: [],
          guard: false,
          dead: true,
          bleed: [],
          blight: [],
        },
        {
          id: "boss:wilbur",
          side: "monster",
          hero: null,
          monsterCardId: "monster_medium:warrens:p022",
          life: 10,
          dodge: 0,
          areaId: "A",
          stance: "ranged",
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
    });

    const withEncounter = {
      ...base,
      battle: {
        ...base.battle!,
        coveMechanics: true as const,
        encounter: {
          round: 1,
          deck: [] as const,
          actedIds: [],
          turn: { type: "hero" as const, actorId: "h0", actions: 1, usedSkillIds: [] },
        },
      },
    };
    const cleared = removeCasualties({ state: withEncounter, events: [] }, ["boss:swine-prince"]);
    expect(cleared.state.battle!.entities.find((e) => e.id === "boss:wilbur")!.dead).toBe(true);
  });

  it("Cove 零容量区域注册了结束回合拦截", () => {
    registerCovePackHooks();
    const h0Stat = coreData.hero_stat.cards.find((c) => c.name === "CRUSADER" && c.level === 1)!;
    const base = createBattleState(7, {
      heroStats: [h0Stat] as never[],
      skills: [],
      monsters: [],
      areas: [{ id: "Z", elevation: "normal", adjacent: [], capacity: 0, zeroCapacity: true }],
      entities: [
        {
          id: "h0",
          side: "hero",
          hero: "CRUSADER",
          heroStatId: h0Stat.id,
          heroLevel: 1,
          life: h0Stat.life,
          dodge: h0Stat.dodge,
          areaId: "Z",
          stance: "aggressive",
          wounds: 0,
          stress: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
      ],
      light: 5,
      provisions: [],
    });
    const withTurn = {
      ...base,
      dungeon: { contentPacks: ["core", "cove"] } as never,
      battle: {
        ...base.battle!,
        coveMechanics: true as const,
        encounter: {
          round: 1,
          deck: [] as const,
          actedIds: [],
          turn: { type: "hero" as const, actorId: "h0", actions: 0, usedSkillIds: [] },
        },
      },
    };
    const res = finishTurn(withTurn, "h0", []);
    expect(res.events.some((e) => e.type === "commandRefused")).toBe(true);
  });

  it("Weald Pounder II 在 Stygian 模式下正常激活地牢与村庄威胁上下文", () => {
    const p2 = pounderContextForLevel(2);
    const context = readPounderThreatContext({
      seed: 1,
      notes: [],
      dungeon: {
        mode: "stygian",
        campaignLevel: 2,
        contentPacks: ["core", "weald"],
        wealdHigherBosses: true,
        pounderDungeonThreats: true,
        activeBossThreatScriptId: p2.scriptId,
        imminentThreatDescriptionCardId: p2.description,
      } as never,
    });
    expect(context?.scriptId).toBe(p2.scriptId);
  });

  it("升幕计划 nextOrdinaryQuestIds 在启用 Warrens 包时包含 Warrens 普通任务", () => {
    const plan = buildLocationActTransitionPlan(1, [], {
      contentPacks: ["core", "warrens"],
      defeatedWealdBossIdentities: [],
      defeatedCoveBossIdentities: [],
      defeatedWarrensBossIdentities: ["swinePrince"],
      defeatedRuinsBossIdentities: [],
      warrensLevelOneBosses: true,
      poolLocation: "ruins",
    });
    expect(plan.nextOrdinaryQuestIds.some((id) => id.startsWith("quest:warrens:"))).toBe(true);
  });
});
