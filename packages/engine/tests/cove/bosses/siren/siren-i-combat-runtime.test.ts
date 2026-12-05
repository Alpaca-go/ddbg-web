import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { createBattleState, type BattleEntity } from "../../../../src/shared/battle/battle";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { nextBattleRoll } from "../../../../src/shared/battle/battle-roll";
import type { HeroSkillCardView } from "../../../../src/core/heroes/hero-skill";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import { readMonsterAttackView } from "../../../../src/shared/core/monster-skill";
import { buildSirenICombatCatalog } from "../../../../src/cove/bosses/siren/siren-i-projection";
import { createLootState } from "../../../../src/shared/trinkets/loot";
import {
  SIREN_I_COMBAT_MONSTER_CARD_ID,
  SIREN_I_HIGH_TIDE_SKILL_SLOT,
  SIREN_I_PELAGIC_MONSTER_CARD_ID,
  SIREN_I_SCRIPT_ID,
  applySirenIHighTidePelagicSummon,
  chainSirenIHighTidePelagicAfterMonsterSkill,
  clearBossScriptsForTest,
  ensureSirenIBossScriptRegistered,
  getBossScript,
  readSirenIHighTidePelagicPlan,
  runBossHook,
  sirenIHighTideShouldSummonPelagic,
  FACE_THE_THREAT_QUEST_ID,
} from "../../../../src/core/bosses/index";

it("Siren I 召唤版 Brine 结算减益与疾病，Pelagic Grouper 无副效照常攻击", () => {
  const catalog = buildSirenICombatCatalog();
  const seaMaggot = catalog.find((card) => card.id === "monster_medium:cove:p013")!;
  expect(readMonsterAttackView(seaMaggot, 1)).toMatchObject({
    status: "ready",
    view: {
      targetDisease: true,
      rules: {
        statuses: [expect.objectContaining({ kind: "debuff", scope: "target", duration: 2 })],
      },
    },
  });
  const grouper = catalog.find((card) => card.id === SIREN_I_PELAGIC_MONSTER_CARD_ID)!;
  for (const { slot } of grouper.skills)
    expect(readMonsterAttackView(grouper, slot).status).toBe("ready");
});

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
    name: id,
    life,
    dodge: 0,
    speed: 1,
    verification: { unverified: false },
    skills: [],
    typeTags: ["Eldritch"],
    type_position_tags: ["Eldritch", "Front"],
    ...(width === 2 ? { size: "large" as const } : {}),
  } as MonsterCardView;
}

const soldier = cards<MonsterCardView>("monster_medium").find(
  (card) => card.id === "monster_medium:p001",
)!;
const smite = cards<HeroSkillCardView>("hero_skill").find(
  (card) => card.id === "hero_skill:core:h01:p001",
)!;
const heroProfiles = cards<
  NonNullable<import("../../../../src/shared/battle/battle").BattleSetup["heroStats"]>[number]
>("hero_stat").filter((card) => card.attributesVerified && card.level === 1);
const crusader = heroProfiles.find((card) => card.name === "CRUSADER")!;

const sirenLife = 72;
const pelagicLife = 20;
/** Boss 夹具只借用印刷形状；核准 coreAttack 属于正式卡，不能随技能一起借用。 */
function borrowedSkill(skill: MonsterCardView["skills"][number]) {
  const { rules, ...rest } = skill;
  if (!rules) return rest;
  const { coreAttack: _coreAttack, ...legacyRules } = rules;
  void _coreAttack;
  return Object.keys(legacyRules).length ? { ...rest, rules: legacyRules } : rest;
}
const sirenCard: MonsterCardView = {
  ...verifiedMonsterCard(SIREN_I_COMBAT_MONSTER_CARD_ID, sirenLife, 2),
  skills: [{ ...borrowedSkill(soldier.skills[0]!), slot: SIREN_I_HIGH_TIDE_SKILL_SLOT }],
};
const pelagicCard = verifiedMonsterCard(SIREN_I_PELAGIC_MONSTER_CARD_ID, pelagicLife);

function sirenBossDungeon(): GameState["dungeon"] {
  return {
    phase: "inBattle",
    cursor: 0,
    heroes: [],
    questDistribution: { questId: FACE_THE_THREAT_QUEST_ID, campaignLevel: 1 },
    activeBossThreatScriptId: SIREN_I_SCRIPT_ID,
  } as unknown as GameState["dungeon"];
}

function sirenBattle(extra?: Partial<GameState["battle"]>): GameState {
  const siren: BattleEntity = {
    id: "siren",
    side: "monster",
    hero: null,
    monsterCardId: sirenCard.id,
    life: sirenLife,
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
  return {
    ...createBattleState(5, {
      entities: [hero, siren],
      monsters: [sirenCard, pelagicCard],
      areas: [
        { id: "a", elevation: "normal", adjacent: ["b"], capacity: 10 },
        { id: "b", elevation: "normal", adjacent: ["a"], capacity: 10 },
      ],
      light: 5,
      skills: [smite],
      heroStats: heroProfiles,
      lootPool: createLootState(),
      monsterStanceAreas: {
        aggressive: "b",
        defensive: "a",
        ranged: "b",
        support: "b",
      },
      encounter: {
        round: 1,
        deck: ["monster"],
        actedIds: [],
        turn: { type: "monster", actorId: "siren" },
      },
      monsterAction: {
        actorId: "siren",
        skillSlot: SIREN_I_HIGH_TIDE_SKILL_SLOT,
        targetId: "h0",
        selectionRoll: null,
      },
      ...extra,
    }),
    dungeon: sirenBossDungeon(),
  } as GameState;
}

describe("Siren I · High Tide Pelagic 最小运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSirenIBossScriptRegistered();
  });

  it("首次选招先结算 Song of Desire，再用原骰序选招", () => {
    const monsters = buildSirenICombatCatalog();
    const siren = monsters.find((card) => card.id === SIREN_I_COMBAT_MONSTER_CARD_ID)!;
    const game = sirenBattle({ monsterAction: null });
    const battle = game.battle!;
    const state = {
      ...game,
      battle: {
        ...battle,
        monsters,
        entities: battle.entities.map((entity) =>
          entity.id === "siren" ? { ...entity, life: siren.life } : entity,
        ),
        areas: [
          { id: "a", elevation: "normal" as const, adjacent: ["H"], capacity: 10 },
          { id: "H", elevation: "normal" as const, adjacent: ["a"], capacity: 10 },
        ],
      },
    };
    const roll = nextBattleRoll(state.seed, battle.rngCursor);
    const result = applyCommand(state, { type: "prepareMonsterAction", actorId: "siren" });

    expect(result.events).toEqual([
      expect.objectContaining({ type: "dungeonUpdated", message: expect.stringContaining("h0→H") }),
      expect.objectContaining({
        type: "monsterActionPrepared",
        targetId: "h0",
        selectionRoll: roll,
      }),
    ]);
    expect(result.state.battle?.entities.find((entity) => entity.id === "h0")?.areaId).toBe("H");
    expect(result.state.battle?.rngCursor).toBe(battle.rngCursor + 1);
  });

  it("summon(highTidePelagic) 声明 Pelagic + stanceArea", () => {
    const script = getBossScript(SIREN_I_SCRIPT_ID)!;
    const plan = readSirenIHighTidePelagicPlan(script, SIREN_I_HIGH_TIDE_SKILL_SLOT);
    expect(plan).toMatchObject({
      summonMonsterCardId: SIREN_I_PELAGIC_MONSTER_CARD_ID,
      miniaturePlacement: "stanceArea",
    });
    const pressure = runBossHook(script, "summon", {
      scriptId: SIREN_I_SCRIPT_ID,
      skillSlot: 1,
      purpose: "skill",
    });
    expect(pressure.status).toBe("ok");
    const stub = runBossHook(script, "summon", {
      scriptId: SIREN_I_SCRIPT_ID,
      skillSlot: 3,
      purpose: "skill",
    });
    expect(stub.status).toBe("stub");
  });

  it("applySirenIHighTidePelagicSummon 按首空姿态写入 Pelagic", () => {
    const applied = applySirenIHighTidePelagicSummon(sirenBattle(), SIREN_I_HIGH_TIDE_SKILL_SLOT);
    const pelagic = applied.state.battle!.entities.find(
      (entity) => entity.monsterCardId === SIREN_I_PELAGIC_MONSTER_CARD_ID,
    );
    expect(pelagic).toMatchObject({
      areaId: "b",
      stance: "aggressive",
    });
  });

  it("sirenIHighTideShouldSummonPelagic 仅 High Tide slot", () => {
    const state = sirenBattle();
    expect(sirenIHighTideShouldSummonPelagic(state, "siren", SIREN_I_HIGH_TIDE_SKILL_SLOT)).toBe(
      true,
    );
    expect(sirenIHighTideShouldSummonPelagic(state, "siren", 1)).toBe(false);
  });

  it("chainSirenIHighTidePelagicAfterMonsterSkill 在技能结算后写入 Pelagic", () => {
    const state = sirenBattle();
    const chained = chainSirenIHighTidePelagicAfterMonsterSkill(
      { state, events: [] },
      "siren",
      SIREN_I_HIGH_TIDE_SKILL_SLOT,
    );
    const pelagic = chained.state.battle!.entities.find(
      (entity) => entity.monsterCardId === SIREN_I_PELAGIC_MONSTER_CARD_ID,
    );
    expect(pelagic).toBeDefined();
  });
});
