import { nextBattleRoll } from "../../../../src/shared/dungeon/encounter";
import { readFileSync } from "node:fs";
import { describe, expect, it, beforeEach } from "vitest";
import { createBattleState, type BattleEntity } from "../../../../src/shared/battle/battle";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { createLootState } from "../../../../src/shared/trinkets/loot";
import type { SkillStance } from "../../../../src/core/heroes/hero-skill";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import {
  DARKEST_SHUFFLING_HORROR_SCRIPT_ID,
  ensureDarkestMidBossScriptsRegistered,
} from "../../../../src/core/bosses/darkest/darkest-mid-boss-scripts";
import {
  applyLegacyShufflingHorrorEchoingDisassembly,
  applyLegacyShufflingHorrorUndulations,
  DARKEST_MID_BOSS_HERO_STANCE_AREAS,
  DARKEST_MID_BOSS_MONSTER_STANCE_AREAS,
  SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
  SHUFFLING_HORROR_ECHOING_DISASSEMBLY_SKILL_SLOT,
  SHUFFLING_HORROR_ECHOING_LIGHT_DELTA,
  SHUFFLING_HORROR_ECHOING_STRESS_AMOUNT,
  SHUFFLING_HORROR_ECHOING_SUMMON_CARD_IDS,
} from "../../../../src/core/bosses/shuffling-horror/darkest-shuffling-horror-combat-runtime";
import { bossQuestScriptId } from "../../../../src/core/bosses/quest-bridge";

const stances: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

function loadShufflingHorrorCard(): MonsterCardView {
  const large = JSON.parse(
    readFileSync(
      new URL("../../../../../data/normalized/corebox/monster_large.json", import.meta.url),
      {
        encoding: "utf8",
      },
    ),
  ) as { cards: MonsterCardView[] };
  const card = large.cards.find((entry) => entry.id === SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID);
  if (!card) throw new Error("monster_large:p017 missing from normalized catalog");
  return card;
}

const horrorCard: MonsterCardView = loadShufflingHorrorCard();

const cultistCard: MonsterCardView = {
  id: "monster_medium:p072",
  name: "Cultist Priest",
  life: 26,
  dodge: 15,
  speed: 1,
  verification: { unverified: false, reasons: [] },
  skills: [],
  typeTags: ["Eldritch"],
  type_position_tags: ["Eldritch", "Beast", "Back"],
} as MonsterCardView;

const growthCard: MonsterCardView = {
  id: "monster_medium:p075",
  name: "Malignant Growth",
  life: 28,
  dodge: 0,
  speed: 1,
  verification: { unverified: false, reasons: [] },
  skills: [],
  typeTags: ["Eldritch"],
  type_position_tags: ["Eldritch", "Front"],
} as MonsterCardView;

function monsterStanceAreas() {
  return Object.values(DARKEST_MID_BOSS_MONSTER_STANCE_AREAS).map((id, index, list) => ({
    id,
    elevation: "normal" as const,
    capacity: 4,
    adjacent: [list[index - 1], list[index + 1]].filter(Boolean) as string[],
  }));
}

function horrorDungeon(): GameState["dungeon"] {
  return {
    phase: "inBattle",
    cursor: 0,
    heroes: [],
    questDistribution: { questId: "quest:p016", source: "fixture", counts: [] },
  } as unknown as GameState["dungeon"];
}

function horrorBattle(seed = 7, heroIds = ["h0", "h1", "h2", "h3"]): GameState {
  const heroes: BattleEntity[] = heroIds.map((id, index) => {
    const stance = stances[index]!;
    return {
      id,
      side: "hero",
      areaId: DARKEST_MID_BOSS_HERO_STANCE_AREAS[stance],
      stance,
      hero: "CRUSADER",
      skillIds: [],
      wounds: 0,
      stress: 0,
      dodge: 0,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
  });
  const horror: BattleEntity = {
    id: "horror",
    side: "monster",
    hero: null,
    monsterCardId: SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
    life: horrorCard.life,
    dodge: 0,
    areaId: "darkest-mid-boss-aggressive",
    stance: "aggressive",
    stanceSlots: 2,
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const areas = Object.values(DARKEST_MID_BOSS_HERO_STANCE_AREAS).map((id, index, list) => ({
    id,
    elevation: "normal" as const,
    capacity: 4,
    adjacent: [list[index - 1], list[index + 1]].filter(Boolean) as string[],
  }));
  return {
    ...createBattleState(seed, {
      entities: [...heroes, horror],
      monsters: [horrorCard, cultistCard, growthCard],
      areas: [...areas, ...monsterStanceAreas()],
      light: 4,
      skills: [],
      heroStats: [],
      lootPool: createLootState(),
    }),
    dungeon: horrorDungeon(),
  } as GameState;
}

function onHorrorTurn(state: GameState): GameState {
  return {
    ...state,
    battle: {
      ...state.battle!,
      rngCursor: 0,
      encounter: {
        round: 1,
        deck: [],
        actedIds: [],
        turn: { type: "monster", actorId: "horror" },
      },
    },
  };
}

function attackFixture(hitCount: number): GameState {
  const base = onHorrorTurn(horrorBattle());
  const battle = base.battle!;
  const actorArea = DARKEST_MID_BOSS_MONSTER_STANCE_AREAS.aggressive;
  const targetArea = DARKEST_MID_BOSS_HERO_STANCE_AREAS.aggressive;
  let cursor = 0;
  while (nextBattleRoll(base.seed, cursor) !== 5) cursor++;
  return {
    ...base,
    battle: {
      ...battle,
      rngCursor: cursor,
      areas: battle.areas.map((area) =>
        area.id === actorArea
          ? { ...area, adjacent: [...area.adjacent, targetArea] }
          : area.id === targetArea
            ? { ...area, adjacent: [...area.adjacent, actorArea] }
            : area,
      ),
      entities: battle.entities.map((entity) =>
        entity.side !== "hero"
          ? entity
          : {
              ...entity,
              areaId: targetArea,
              life: 30,
              dodge: Number(entity.id.slice(1)) < hitCount ? 0 : 99,
            },
      ),
    },
  };
}

describe("Shuffling Horror · Undulations", () => {
  beforeEach(() => {
    ensureDarkestMidBossScriptsRegistered();
    bossQuestScriptId["quest:p016"] = DARKEST_SHUFFLING_HORROR_SCRIPT_ID;
  });

  it("洗混从 front（aggressive）起放回姿态，英雄区域不移动", () => {
    const before = horrorBattle(7);
    const areas = new Map(
      before
        .battle!.entities.filter((entity) => entity.side === "hero")
        .map((entity) => [entity.id, entity.areaId]),
    );
    const result = applyLegacyShufflingHorrorUndulations(onHorrorTurn(before), "horror");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
    const heroes = result.state.battle!.entities.filter((entity) => entity.side === "hero");
    expect(heroes).toHaveLength(4);
    const expected = { h2: "aggressive", h1: "defensive", h3: "ranged", h0: "support" } as const;
    for (const hero of heroes) {
      expect(hero.stance).toBe(expected[hero.id as keyof typeof expected]);
      expect(hero.areaId).toBe(areas.get(hero.id));
    }
    expect(result.events.find((event) => event.type === "dungeonUpdated")?.message).toContain(
      "h2→h1→h3→h0",
    );
    expect(result.state.battle!.encounter!.turn.type).not.toBe("monster");
  });

  it("拒绝非 Horror 实体与非 p016 脚本", () => {
    const state = onHorrorTurn(horrorBattle());
    const wrongActor = applyLegacyShufflingHorrorUndulations(state, "h0");
    expect(wrongActor.events.some((event) => event.type === "commandRefused")).toBe(true);
    const templars = applyLegacyShufflingHorrorUndulations(
      {
        ...state,
        dungeon: {
          ...state.dungeon!,
          questDistribution: { questId: "quest:p017", source: "fixture", counts: [] },
        },
      },
      "horror",
    );
    expect(templars.events.some((event) => event.type === "commandRefused")).toBe(true);
  });

  it.each([0, 2])("Undulations 有 %i 名命中时按整次攻击决定是否重排", (hitCount) => {
    const state = attackFixture(hitCount);
    const result = applyCommand(state, {
      type: "applyShufflingHorrorUndulations",
      actorId: "horror",
    });
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    const attack = result.events.find((event) => event.type === "monsterSkillTargetsResolved")!;
    expect(attack.resolutions.filter(({ outcome }) => outcome === "hit")).toHaveLength(hitCount);
    const rearrangements = result.events.filter(
      (event) => event.type === "dungeonUpdated" && event.message.includes("重排英雄姿态"),
    );
    expect(rearrangements).toHaveLength(hitCount ? 1 : 0);
    // 现代路径经 autoMonsterTurn 重新选招并定位，除攻击骰与重排外还会消耗选招 / 目标选择骰。
    expect(result.state.battle!.rngCursor - state.battle!.rngCursor).toBe(hitCount ? 8 : 5);
  });

  it("boss_ability:p033 combatReady 已批准为 true", () => {
    const abilities = JSON.parse(
      readFileSync(
        new URL(
          "../../../../../data/normalized/corebox/darkest_boss_abilities.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const card = abilities.cards.find((entry: { id: string }) => entry.id === "boss_ability:p033");
    expect(card?.combatReady).toBe(true);
  });
});

describe("Shuffling Horror · Echoing Disassembly", () => {
  beforeEach(() => {
    ensureDarkestMidBossScriptsRegistered();
    bossQuestScriptId["quest:p016"] = DARKEST_SHUFFLING_HORROR_SCRIPT_ID;
  });

  it("空槽召唤 Cultist Priest 与 Malignant Growth，并各洗入 1 张先攻卡", () => {
    const before = onHorrorTurn(horrorBattle());
    const result = applyLegacyShufflingHorrorEchoingDisassembly(before, "horror");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
    const monsters = result.state.battle!.entities.filter(
      (entity) => entity.side === "monster" && !entity.dead,
    );
    expect(monsters).toHaveLength(3);
    for (const cardId of SHUFFLING_HORROR_ECHOING_SUMMON_CARD_IDS) {
      const entity = monsters.find((entry) => entry.monsterCardId === cardId);
      expect(entity?.life).toBe(cardId === "monster_medium:p072" ? 26 : 28);
      expect(entity?.stanceSlots).toBe(1);
    }
    expect(result.state.battle!.encounter!.turn.type).not.toBe("monster");
    // R-034 #5：每只召唤物 1 张先攻卡（side 牌）洗入当前牌堆；同状态重放一致。
    expect(result.state.battle!.encounter!.deck).toEqual(["monster", "monster"]);
    expect(result.state.battle!.rngCursor).toBe(before.battle!.rngCursor + 2);
    expect(result.events.find((event) => event.type === "dungeonUpdated")?.message).toContain(
      "先攻 +2",
    );
    expect(applyLegacyShufflingHorrorEchoingDisassembly(before, "horror").state).toEqual(
      result.state,
    );
  });

  it("Crowded 区英雄 +2 压力、Torch −1，与召唤并存", () => {
    const base = onHorrorTurn(horrorBattle());
    const crowdedArea = DARKEST_MID_BOSS_HERO_STANCE_AREAS.aggressive;
    const patch = Object.fromEntries(
      base
        .battle!.entities.filter((entity) => entity.side === "hero")
        .map((hero, index) => [
          hero.id,
          index < 2 ? crowdedArea : DARKEST_MID_BOSS_HERO_STANCE_AREAS.ranged,
        ]),
    );
    const game: GameState = {
      ...base,
      battle: {
        ...base.battle!,
        light: 4,
        entities: base.battle!.entities.map((entity) =>
          entity.side === "hero" && patch[entity.id]
            ? { ...entity, areaId: patch[entity.id]!, stress: 1 }
            : entity,
        ),
      },
    };
    expect(
      horrorCard.skills.find(
        (skill) => skill.slot === SHUFFLING_HORROR_ECHOING_DISASSEMBLY_SKILL_SLOT,
      )?.rules?.effects?.effects,
    ).toEqual([
      { type: "stress", scope: "target", amount: SHUFFLING_HORROR_ECHOING_STRESS_AMOUNT },
      { type: "light", scope: "target", amount: SHUFFLING_HORROR_ECHOING_LIGHT_DELTA },
    ]);
    const crowdedHeroes = game.battle!.entities.filter(
      (entity) => entity.side === "hero" && entity.areaId === crowdedArea,
    );
    expect(crowdedHeroes).toHaveLength(2);
    const result = applyLegacyShufflingHorrorEchoingDisassembly(game, "horror");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
    for (const hero of crowdedHeroes) {
      expect(result.state.battle!.entities.find((entity) => entity.id === hero.id)!.stress).toBe(
        1 + SHUFFLING_HORROR_ECHOING_STRESS_AMOUNT,
      );
    }
    expect(result.state.battle!.light).toBe(4 + SHUFFLING_HORROR_ECHOING_LIGHT_DELTA);
    expect(result.events.find((event) => event.type === "dungeonUpdated")?.message).toContain(
      "Torch -1",
    );
    expect(
      result.state.battle!.entities.filter(
        (entity) => entity.monsterCardId === "monster_medium:p075" && !entity.dead,
      ),
    ).toHaveLength(1);
  });

  it("已在场则跳过对应召唤物", () => {
    const base = onHorrorTurn(horrorBattle());
    const withPriest: GameState = {
      ...base,
      battle: {
        ...base.battle!,
        entities: [
          ...base.battle!.entities,
          {
            id: "priest",
            side: "monster",
            hero: null,
            monsterCardId: "monster_medium:p072",
            life: 26,
            dodge: 15,
            areaId: DARKEST_MID_BOSS_MONSTER_STANCE_AREAS.defensive,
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
      },
    };
    const result = applyLegacyShufflingHorrorEchoingDisassembly(withPriest, "horror");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
    expect(result.events.find((event) => event.type === "dungeonUpdated")?.message).toContain(
      "跳过已在场 monster_medium:p072",
    );
    expect(
      result.state.battle!.entities.filter(
        (entity) => entity.monsterCardId === "monster_medium:p075" && !entity.dead,
      ),
    ).toHaveLength(1);
    // 只召唤 1 只 → 只洗入 1 张先攻卡。
    expect(result.state.battle!.encounter!.deck).toHaveLength(1);
  });

  it("怪物姿态轨已满则拒绝", () => {
    const base = onHorrorTurn(horrorBattle());
    const filled: GameState = {
      ...base,
      battle: {
        ...base.battle!,
        entities: [
          ...base.battle!.entities,
          {
            id: "filler-a",
            side: "monster",
            hero: null,
            monsterCardId: "monster_medium:p001",
            life: 7,
            dodge: 0,
            areaId: DARKEST_MID_BOSS_MONSTER_STANCE_AREAS.defensive,
            stance: "defensive",
            stanceSlots: 1,
            wounds: 0,
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
          {
            id: "filler-b",
            side: "monster",
            hero: null,
            monsterCardId: "monster_medium:p002",
            life: 7,
            dodge: 0,
            areaId: DARKEST_MID_BOSS_MONSTER_STANCE_AREAS.ranged,
            stance: "ranged",
            stanceSlots: 1,
            wounds: 0,
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
          {
            id: "filler-c",
            side: "monster",
            hero: null,
            monsterCardId: "monster_medium:p003",
            life: 7,
            dodge: 0,
            areaId: DARKEST_MID_BOSS_MONSTER_STANCE_AREAS.support,
            stance: "support",
            stanceSlots: 1,
            wounds: 0,
            skillIds: [],
            guard: false,
            dead: false,
            bleed: [],
            blight: [],
          },
        ],
      },
    };
    const result = applyLegacyShufflingHorrorEchoingDisassembly(filled, "horror");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(true);
  });

  it("拒绝非 Horror 实体与非 p016 脚本", () => {
    const state = onHorrorTurn(horrorBattle());
    expect(
      applyLegacyShufflingHorrorEchoingDisassembly(state, "h0").events.some(
        (event) => event.type === "commandRefused",
      ),
    ).toBe(true);
    expect(
      applyLegacyShufflingHorrorEchoingDisassembly(
        {
          ...state,
          dungeon: {
            ...state.dungeon!,
            questDistribution: { questId: "quest:p017", source: "fixture", counts: [] },
          },
        },
        "horror",
      ).events.some((event) => event.type === "commandRefused"),
    ).toBe(true);
  });

  it.each([0, 2, 4])("Echoing 有 %i 名命中时仅为命中施压，降光和召唤各一次", (hitCount) => {
    const state = attackFixture(hitCount);
    const result = applyCommand(state, {
      type: "applyShufflingHorrorEchoingDisassembly",
      actorId: "horror",
    });
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    const battle = result.state.battle!;
    expect(battle.light).toBe(state.battle!.light - 1);
    expect(battle.entities.filter((e) => e.side === "hero").map((e) => e.stress)).toEqual(
      [0, 1, 2, 3].map((i) => (i < hitCount ? 2 : 0)),
    );
    for (const cardId of SHUFFLING_HORROR_ECHOING_SUMMON_CARD_IDS)
      expect(battle.entities.filter((e) => e.monsterCardId === cardId)).toHaveLength(1);
    expect(battle.rngCursor - state.battle!.rngCursor).toBe(3);
  });
});
