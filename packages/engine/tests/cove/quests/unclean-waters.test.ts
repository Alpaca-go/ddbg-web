import { describe, expect, it } from "vitest";
import type { BattleEntity, BattleState } from "../../../src/shared/battle/battle";
import { recordEncounterSkill } from "../../../src/shared/dungeon/encounter";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import type { ApplyResult, GameState } from "../../../src/shared/core/command";
import { applyCoveUncleanWatersHeroKills } from "../../../src/cove/quests/unclean-waters";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { coreQuestSources } from "../../helpers/core-quest";

function coveBattle(questId: string): GameState {
  const quest = basicQuests.find((q) => q.id === questId)!;
  const stat = coreQuestSources.catalog.heroStats.find(
    (s) => s.name === "CRUSADER" && s.level === 1,
  )!;
  const heroes: BattleEntity[] = ["h0", "h1"].map((id) => ({
    id,
    side: "hero" as const,
    hero: "CRUSADER",
    heroStatId: stat.id,
    heroLevel: 1,
    life: 30,
    wounds: 0,
    stress: 0,
    areaId: "a",
    stance: "aggressive" as const,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    dodge: 0,
  }));
  const liveMonster: BattleEntity = {
    id: "m1",
    side: "monster",
    hero: null,
    monsterCardId: "monster_medium:cove:p006",
    life: 8,
    wounds: 0,
    dead: false,
    areaId: "a",
    stance: "aggressive",
    stanceSlots: 1,
    skillIds: [],
    dodge: 0,
    guard: false,
    bleed: [],
    blight: [],
  };
  const battle: BattleState = {
    areas: [{ id: "a", elevation: "normal", adjacent: [], capacity: 4 }],
    entities: [...heroes, liveMonster],
    heroStats: [stat],
    skills: [],
    rngCursor: 0,
    choiceCursor: 0,
    light: 5,
    encounter: {
      deck: ["hero", "monster"],
      actedIds: [],
      turn: { type: "hero", actorId: "h0", actions: 1, usedSkillIds: [], mustMove: false },
      round: 1,
    },
    shuffleIntents: [],
    shuffleContinuation: null,
    pending: null,
    monsterAction: null,
  };
  return {
    seed: 1,
    notes: [],
    dungeon: {
      contentPacks: ["core", "cove"],
      questDistribution: quest.distribution,
    } as unknown as DungeonState,
    battle,
  };
}

describe("Unclean Waters 击杀腐蚀", () => {
  it("只打击杀者，层数按卡面不叠双", () => {
    const state = coveBattle("quest:cove:p004");
    const stacks = (
      basicQuests.find((q) => q.id === "quest:cove:p004")! as {
        coveUncleanWaters: { stacks: number };
      }
    ).coveUncleanWaters.stacks;
    const before: ApplyResult = {
      state: {
        ...state,
        battle: {
          ...state.battle!,
          entities: state.battle!.entities.map((e) =>
            e.id === "m1" ? { ...e, wounds: 8, dead: true } : e,
          ),
        },
      },
      events: [],
    };
    const applied = applyCoveUncleanWatersHeroKills(before, "h0", ["m1"]);
    expect(applied.events.some((e) => e.message?.includes("Unclean Waters"))).toBe(true);
    const h0 = applied.state.battle!.entities.find((e) => e.id === "h0")!;
    const h1 = applied.state.battle!.entities.find((e) => e.id === "h1")!;
    const blightStacks = (h0.statusStacks ?? []).filter((s) => s.kind === "blight");
    expect(blightStacks).toHaveLength(stacks);
    expect(blightStacks.every((b) => b.amount === 1)).toBe(true);
    expect((h1.statusStacks ?? []).filter((s) => s.kind === "blight")).toHaveLength(0);
  });

  it("一次技能击杀两只 Cove 怪各结算腐蚀", () => {
    const state = coveBattle("quest:cove:p004");
    const stacks = (
      basicQuests.find((q) => q.id === "quest:cove:p004")! as {
        coveUncleanWaters: { stacks: number };
      }
    ).coveUncleanWaters.stacks;
    const m2: BattleEntity = {
      id: "m2",
      side: "monster",
      hero: null,
      monsterCardId: "monster_medium:cove:p007",
      life: 8,
      wounds: 0,
      dead: false,
      areaId: "a",
      stance: "aggressive",
      stanceSlots: 1,
      skillIds: [],
      dodge: 0,
      guard: false,
      bleed: [],
      blight: [],
    };
    const before: ApplyResult = {
      state: {
        ...state,
        battle: {
          ...state.battle!,
          entities: [
            ...state.battle!.entities.filter((e) => e.id !== "m1"),
            { ...state.battle!.entities.find((e) => e.id === "m1")!, wounds: 8, dead: true },
            { ...m2, wounds: 8, dead: true },
          ],
        },
      },
      events: [],
    };
    const applied = applyCoveUncleanWatersHeroKills(before, "h0", ["m1", "m2"]);
    expect(applied.events.filter((e) => e.message?.includes("Unclean Waters"))).toHaveLength(2);
    const h0 = applied.state.battle!.entities.find((e) => e.id === "h0")!;
    const blightStacks = (h0.statusStacks ?? []).filter((s) => s.kind === "blight");
    expect(blightStacks).toHaveLength(stacks * 2);
  });

  it("recordEncounterSkill 英雄技能击杀后接通", () => {
    const state = coveBattle("quest:cove:p007");
    const stacks = (
      basicQuests.find((q) => q.id === "quest:cove:p007")! as {
        coveUncleanWaters: { stacks: number };
      }
    ).coveUncleanWaters.stacks;
    const result: ApplyResult = {
      state: {
        ...state,
        battle: {
          ...state.battle!,
          entities: state.battle!.entities.map((e) =>
            e.id === "m1" ? { ...e, wounds: 8, dead: true } : e,
          ),
        },
      },
      events: [
        {
          type: "heroSkillResolved",
          message: "x",
          actorId: "h0",
          roll: 5,
          resolution: {
            skillId: "skill",
            targetId: "m1",
            status: "resolved",
            reason: null,
            outcome: "hit",
            effect: null,
            printedAmount: 8,
            damageDealt: 8,
            riposteDamage: null,
            wounds: 8,
            actorWounds: null,
            targetDead: true,
            targetBleedCleared: false,
            targetBlightCleared: false,
            actorBleedCleared: false,
            actorBlightCleared: false,
            actorShuffle: null,
            targetShuffle: null,
            targetProtectionIgnored: false,
            actorStunMarkCleared: false,
            targetStunMarkCleared: false,
            actorForm: null,
            actorStress: null,
            targetStress: null,
            besideActorStress: null,
            untargetedBesideTargetStress: null,
            skipped: [],
          },
        },
      ],
    };
    const skill = result.events.find((event) => event.type === "heroSkillResolved");
    const settled = recordEncounterSkill(result, skill, ["m1"]);
    const h0 = settled.state.battle!.entities.find((e) => e.id === "h0")!;
    const blightStacks = (h0.statusStacks ?? []).filter((s) => s.kind === "blight");
    expect(blightStacks).toHaveLength(stacks);
  });
});
