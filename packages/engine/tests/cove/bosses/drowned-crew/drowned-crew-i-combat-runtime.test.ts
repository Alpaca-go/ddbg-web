import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { createBattleState, type BattleEntity } from "../../../../src/shared/battle/battle";
import type { GameState } from "../../../../src/shared/core/command";
import type { HeroSkillCardView } from "../../../../src/core/heroes/hero-skill";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import { createLootState } from "../../../../src/shared/trinkets/loot";
import {
  DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID,
  DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
  DROWNED_CREW_I_SCRIPT_ID,
  applyDrownedCrewAllHandsSummon,
  clearBossScriptsForTest,
  drownedCrewAllHandsShouldReplaceSkill,
  ensureDrownedCrewIBossScriptRegistered,
  FACE_THE_THREAT_QUEST_ID,
} from "../../../../src/core/bosses/index";
import { prepareMonsterAction } from "../../../../src/shared/battle/battle-monster-action";

function cards<T>(file: string): T[] {
  return (
    JSON.parse(
      readFileSync(
        new URL(`../../../../../data/normalized/corebox/${file}.json`, import.meta.url),
        "utf8",
      ),
    ) as { cards: T[] }
  ).cards;
}

function verifiedMonsterCard(id: string, life: number, width: 1 | 2 = 1): MonsterCardView {
  return {
    id,
    life,
    dodge: 0,
    speed: 0,
    verification: { unverified: false },
    skills: [],
    type_position_tags: width === 2 ? ["Unholy", "Large"] : ["Unholy", "Small"],
    ...(width === 2 ? { size: "large" as const } : {}),
  } as MonsterCardView;
}

const smite = cards<HeroSkillCardView>("hero_skill").find(
  (card) => card.id === "hero_skill:core:h01:p001",
)!;
const heroProfiles = cards<
  NonNullable<import("../../../../src/shared/battle/battle").BattleSetup["heroStats"]>[number]
>("hero_stat").filter((card) => card.attributesVerified && card.level === 1);
const crusader = heroProfiles.find((card) => card.name === "CRUSADER")!;

const crewLife = 66;
const anchormanLife = 9;
const crewCard = verifiedMonsterCard(DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID, crewLife, 2);
const anchormanCard = verifiedMonsterCard(DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID, anchormanLife);

function crewDungeon(): GameState["dungeon"] {
  return {
    phase: "inBattle",
    cursor: 0,
    heroes: [],
    questDistribution: { questId: FACE_THE_THREAT_QUEST_ID, campaignLevel: 1 },
    activeBossThreatScriptId: DROWNED_CREW_I_SCRIPT_ID,
  } as unknown as GameState["dungeon"];
}

function crewBattle(extra?: Partial<GameState["battle"]>): GameState {
  const crew: BattleEntity = {
    id: "crew",
    side: "monster",
    hero: null,
    monsterCardId: crewCard.id,
    life: crewLife,
    dodge: 0,
    areaId: "a",
    stance: "defensive",
    stanceSlots: 2,
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const hero: BattleEntity = {
    id: "h0",
    side: "hero",
    areaId: "a",
    stance: "aggressive",
    hero: "CRUSADER",
    heroStatId: crusader.id,
    life: crusader.life,
    skillIds: [smite.id],
    wounds: 0,
    stress: 0,
    dodge: 0,
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const state = createBattleState(7, {
    entities: [hero, crew],
    monsters: [crewCard, anchormanCard],
    areas: [
      { id: "a", elevation: "normal", adjacent: ["b"], capacity: 10 },
      { id: "b", elevation: "normal", adjacent: ["a"], capacity: 10 },
    ],
    light: 5,
    skills: [smite],
    heroStats: heroProfiles,
    lootPool: createLootState(),
    encounter: {
      round: 1,
      deck: ["monster"],
      actedIds: [],
      turn: { type: "monster", actorId: "crew" },
    },
    monsterStanceAreas: {
      aggressive: "a",
      defensive: "a",
      ranged: "a",
      support: "a",
    },
    ...extra,
  });
  return { ...state, dungeon: crewDungeon()! };
}

describe("Drowned Crew All Hands On Deck", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureDrownedCrewIBossScriptRegistered();
  });

  it("无 Anchorman 时 prepareMonsterAction 改为召唤", () => {
    const state = crewBattle();
    expect(drownedCrewAllHandsShouldReplaceSkill(state, "crew")).toBe(true);
    const result = prepareMonsterAction(state, { type: "prepareMonsterAction", actorId: "crew" });
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    const anchorman = result.state.battle!.entities.find(
      (e) => e.monsterCardId === DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID && !e.dead,
    );
    expect(anchorman?.life).toBe(anchormanLife);
    expect(anchorman?.stance).toBe("aggressive");
    const deck = result.state.battle!.encounter!.deck;
    expect(deck.filter((t) => t === "monster").length).toBeGreaterThan(1);
  });

  it("已在场 Anchorman 时拒绝召唤", () => {
    const base = crewBattle();
    const withAnchorman = applyDrownedCrewAllHandsSummon(base, "crew");
    const state = {
      ...withAnchorman.state,
      battle: {
        ...withAnchorman.state.battle!,
        encounter: {
          ...withAnchorman.state.battle!.encounter!,
          turn: { type: "monster" as const, actorId: "crew" },
        },
        monsterAction: null,
      },
    };
    const result = applyDrownedCrewAllHandsSummon(state, "crew");
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(true);
    expect(result.events.find((e) => e.type === "commandRefused")?.message).toContain(
      "instead of using a Skill",
    );
  });
});
