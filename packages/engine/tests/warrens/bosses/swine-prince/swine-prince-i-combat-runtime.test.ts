import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import {
  createBattleState,
  type BattleEntity,
  type BattleSetup,
} from "../../../../src/shared/battle/battle";
import { applyCommand } from "../../../../src/shared/core/command";
import type { GameState } from "../../../../src/shared/core/command";
import type { HeroSkillCardView } from "../../../../src/core/heroes/hero-skill";
import { applyEncounterCommand, nextBattleRoll } from "../../../../src/shared/dungeon/encounter";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import { readMonsterAttackView } from "../../../../src/shared/core/monster-skill";
import { readPrintedTargets } from "../../../../src/core/heroes/hero-skill";
import type { SkillStance } from "../../../../src/core/heroes/hero-skill";
import { createLootState } from "../../../../src/shared/trinkets/loot";
import {
  SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID,
  SWINE_PRINCE_I_ENRAGED_DESTRUCTION_SKILL_SLOT,
  SWINE_PRINCE_I_SCRIPT_ID,
  SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT,
  SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
  applySwinePrinceIEnragedDestruction,
  applySwinePrinceIWilburBattleStart,
  chainSwinePrinceIEnragedDestructionAfterHeroSkill,
  clearBossScriptsForTest,
  ensureSwinePrinceIBossScriptRegistered,
  getBossScript,
  readSwinePrinceIEnragedDestructionEnabled,
  readSwinePrinceIWilburBattleStartPlan,
  readSwinePrinceIWilburMarkEnabled,
  readSwinePrinceIWilburMarkSkillSlot,
  runBossHook,
  swinePrinceIWilburBattleStartStance,
  swinePrinceIWilburMarkShouldForceSkill,
  FACE_THE_THREAT_QUEST_ID,
} from "../../../../src/core/bosses/index";

const stances: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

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
    typeTags: ["Beast"],
    type_position_tags: ["Beast", "Front"],
    ...(width === 2 ? { size: "large" as const } : {}),
  } as MonsterCardView;
}

const princeLife = 84;
const wilburLife = 12;
const soldier = cards<MonsterCardView>("monster_medium").find(
  (card) => card.id === "monster_medium:p001",
)!;
const smite = cards<HeroSkillCardView>("hero_skill").find(
  (card) => card.id === "hero_skill:core:h01:p001",
)!;
const heroProfiles = cards<NonNullable<BattleSetup["heroStats"]>[number]>("hero_stat").filter(
  (card) => card.attributesVerified && card.level === 1,
);
/** Boss 夹具只借用印刷形状；核准 coreAttack 属于正式卡，不能随技能一起借用。 */
function borrowedSkill(skill: MonsterCardView["skills"][number]) {
  const { rules, ...rest } = skill;
  if (!rules) return rest;
  const { coreAttack: _coreAttack, ...legacyRules } = rules;
  void _coreAttack;
  return Object.keys(legacyRules).length ? { ...rest, rules: legacyRules } : rest;
}
const enragedSkill = borrowedSkill(soldier.skills.find((skill) => skill.slot === 1)!);
const princeCard: MonsterCardView = {
  ...verifiedMonsterCard(SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID, princeLife, 2),
  skills: [{ ...enragedSkill, slot: SWINE_PRINCE_I_ENRAGED_DESTRUCTION_SKILL_SLOT }],
};
const markSkillTemplate = borrowedSkill(soldier.skills.find((skill) => skill.slot === 1)!);
const wilburMarkSkill = {
  ...markSkillTemplate,
  slot: SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT,
  target: "Furthest",
};
const wilburDecoySkill = { ...markSkillTemplate, slot: 2 as const };
const wilburCard = verifiedMonsterCard(SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID, wilburLife);
const wilburCardForMarkAi: MonsterCardView = {
  ...wilburCard,
  skills: [wilburMarkSkill, wilburDecoySkill],
  stanceGroups: [{ stances: ["support"], skill: 2 }],
};

function swinePrinceBossDungeon(): GameState["dungeon"] {
  return {
    phase: "inBattle",
    cursor: 0,
    heroes: [],
    questDistribution: { questId: FACE_THE_THREAT_QUEST_ID, campaignLevel: 1 },
    activeBossThreatScriptId: SWINE_PRINCE_I_SCRIPT_ID,
  } as unknown as GameState["dungeon"];
}

function swinePrinceBattle(extra?: Partial<GameState["battle"]>): GameState {
  const heroes: BattleEntity[] = stances.map((stance, index) => ({
    id: `h${index}`,
    side: "hero",
    areaId: stance === "support" ? "b" : "a",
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
  }));
  const prince: BattleEntity = {
    id: "swine-prince",
    side: "monster",
    hero: null,
    monsterCardId: princeCard.id,
    life: princeLife,
    dodge: 0,
    areaId: "a",
    stance: "aggressive",
    stanceSlots: 2,
    shuffleResist: false,
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  return {
    ...createBattleState(7, {
      entities: [...heroes, prince],
      monsters: [princeCard, wilburCard],
      areas: [
        { id: "a", elevation: "normal", adjacent: ["b"], capacity: 10 },
        { id: "b", elevation: "normal", adjacent: ["a"], capacity: 8 },
      ],
      light: 5,
      skills: [],
      heroStats: [],
      lootPool: createLootState(),
      ...extra,
    }),
    dungeon: swinePrinceBossDungeon(),
  } as GameState;
}

function swinePrinceBattleWithSmite(extra?: Partial<GameState["battle"]>): GameState {
  const names = ["CRUSADER", "HELLION", "HIGHWAYMAN", "VESTAL"] as const;
  const heroes: BattleEntity[] = names.map((name, index) => {
    const stat = heroProfiles.find((card) => card.name === name)!;
    return {
      id: `h${index}`,
      side: "hero",
      areaId: stances[index] === "support" ? "b" : "a",
      stance: stances[index]!,
      hero: name,
      heroStatId: stat.id,
      life: stat.life,
      skillIds: index === 0 ? [smite.id] : [],
      wounds: 0,
      stress: 0,
      dodge: 0,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
  });
  const prince: BattleEntity = {
    id: "swine-prince",
    side: "monster",
    hero: null,
    monsterCardId: princeCard.id,
    life: princeLife,
    dodge: 0,
    areaId: "a",
    stance: "aggressive",
    stanceSlots: 2,
    shuffleResist: false,
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  return {
    ...createBattleState(7, {
      entities: [...heroes, prince],
      monsters: [princeCard, wilburCard],
      heroStats: heroProfiles,
      skills: [smite],
      areas: [
        { id: "a", elevation: "normal", adjacent: ["b"], capacity: 10 },
        { id: "b", elevation: "normal", adjacent: ["a"], capacity: 8 },
      ],
      light: 5,
      lootPool: createLootState(),
      ...extra,
    }),
    dungeon: swinePrinceBossDungeon(),
  } as GameState;
}

describe("Swine Prince I · Wilbur 最小运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSwinePrinceIBossScriptRegistered();
  });

  it("summon(battleStartWilbur) 声明 Wilbur 支援姿态 + stanceArea", () => {
    const script = getBossScript(SWINE_PRINCE_I_SCRIPT_ID)!;
    const plan = readSwinePrinceIWilburBattleStartPlan(script);
    expect(plan).toMatchObject({
      summonMonsterCardId: SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
      miniaturePlacement: "stanceArea",
      fixedStance: swinePrinceIWilburBattleStartStance(),
    });
    const hook = runBossHook(script, "summon", {
      scriptId: SWINE_PRINCE_I_SCRIPT_ID,
      skillSlot: 0,
      purpose: "skill",
    });
    expect(hook.status).toBe("stub");
  });

  it("applySwinePrinceIWilburBattleStart 写入 Wilbur 实体", () => {
    const state = swinePrinceBattle();
    const applied = applySwinePrinceIWilburBattleStart(state);
    expect(applied.events.some((event) => event.type === "commandRefused")).toBe(false);
    const wilbur = applied.state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    );
    expect(wilbur).toMatchObject({
      stance: "support",
      stanceSlots: 1,
      areaId: "b",
      dead: false,
      life: wilburLife,
    });
  });

  it("Wilbur 已在场时 applySwinePrinceIWilburBattleStart 为 no-op", () => {
    const state = swinePrinceBattle();
    const first = applySwinePrinceIWilburBattleStart(state);
    const second = applySwinePrinceIWilburBattleStart(first.state);
    expect(second.events).toHaveLength(0);
    expect(second.state).toBe(first.state);
  });

  it("缺 Wilbur 卡面时 startBattle 拒绝", () => {
    const state = swinePrinceBattle({
      monsters: [princeCard],
    });
    const started = applyEncounterCommand(state, { type: "startBattle" });
    expect(started.events.some((event) => event.type === "commandRefused")).toBe(true);
    expect(
      started.state.battle!.entities.some(
        (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
      ),
    ).toBe(false);
  });

  it("startBattle 写入 Wilbur 实体（Boss 战 + 已核实 Wilbur 卡）", () => {
    const state = swinePrinceBattle();
    const started = applyEncounterCommand(state, { type: "startBattle" });
    expect(started.events.some((event) => event.type === "commandRefused")).toBe(false);
    const wilbur = started.state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    );
    expect(wilbur).toBeTruthy();
    expect(started.state.battle!.encounter?.round).toBe(1);
  });

  it("10 号房按怪物远程标记放 Wilbur，Prince 两次行动后轮到 Wilbur", () => {
    const setup = swinePrinceBattle();
    const initial: GameState = {
      ...setup,
      dungeon: {
        ...setup.dungeon!,
        roomCards: {
          cards: [],
          deck: null,
          discard: [],
          active: {
            roomId: "boss",
            cardId: "room:warrens:10",
            tileId: "room_tile:warrens:10",
            blockedReason: "Swine Prince 已部署",
          },
        },
      },
      battle: {
        ...setup.battle!,
        monsterStanceAreas: { aggressive: "a", defensive: "a", ranged: "b", support: "a" },
      },
    };
    const started = applyEncounterCommand(initial, { type: "startBattle" });
    expect(started.events.some((event) => event.type === "commandRefused")).toBe(false);
    let state = started.state;
    const wilbur = state.battle!.entities.find((entity) => entity.monsterCardId === wilburCard.id)!;
    expect(wilbur).toMatchObject({ stance: "ranged", areaId: "b", life: 11, dodge: 2 });
    const cards = state.battle!.monsters!;
    const officialWilbur = cards.find((card) => card.id === wilburCard.id)!;
    const officialPrince = cards.find((card) => card.id === princeCard.id)!;
    expect(officialPrince.skills.map((skill) => skill.name)).toEqual([
      "Obliterate Body",
      "Obliterate Masses",
      "Wild Flailing",
    ]);
    expect(officialPrince.skills[0]?.rules?.warrensAttack?.effects).toEqual([
      { type: "damageBonus", condition: "marked", amount: 7 },
    ]);
    const both = readMonsterAttackView(officialWilbur, 2);
    expect(both.status).toBe("ready");
    if (both.status !== "ready") throw new Error(both.reason);
    expect(readPrintedTargets(both.view)).toMatchObject({ kind: "exact", max: 2 });
    expect(officialWilbur.skills[1]?.rules?.warrensAttack?.effects).toEqual([
      { type: "shuffle", scope: "self", direction: "push", distance: 1 },
      { type: "status", scope: "target", kind: "mark", duration: 1 },
    ]);
    expect(state.battle!.encounter!.deck).toHaveLength(7);
    expect(state.battle!.encounter!.deck.filter((side) => side === "monster")).toHaveLength(3);
    const order = [];
    for (let i = 0; i < 3; i++) {
      state = {
        ...state,
        battle: {
          ...state.battle!,
          encounter: { ...state.battle!.encounter!, deck: ["monster", "hero"] },
        },
      };
      const drawn = applyEncounterCommand(state, { type: "drawInitiative" });
      const turn = drawn.state.battle!.encounter!.turn;
      expect(turn.type).toBe("monster");
      if (turn.type !== "monster") throw new Error("没有怪物回合");
      order.push(turn.actorId);
      state = applyEncounterCommand(drawn.state, {
        type: "finishMonsterTurn",
        actorId: turn.actorId,
      }).state;
    }
    expect(order).toEqual(["swine-prince", "swine-prince", wilbur.id]);
  });
});

describe("Swine Prince I · Enraged Destruction 最小运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSwinePrinceIBossScriptRegistered();
  });

  it("10 号房 Wilbur 被击杀仍触发全体伤害，先算 Riposte 再应用 Protection", () => {
    const setup = swinePrinceBattleWithSmite();
    const start = applyCommand(
      {
        ...setup,
        dungeon: {
          ...setup.dungeon!,
          roomCards: {
            cards: [],
            deck: null,
            discard: [],
            active: {
              roomId: "boss",
              cardId: "room:warrens:10",
              tileId: "room_tile:warrens:10",
              blockedReason: "已部署",
            },
          },
        },
        battle: {
          ...setup.battle!,
          monsterStanceAreas: { aggressive: "a", defensive: "a", ranged: "b", support: "a" },
        },
      },
      { type: "startBattle" },
    ).state;
    const battle = start.battle!;
    const wilbur = battle.entities.find((entity) => entity.monsterCardId === wilburCard.id)!;
    const prince = battle.entities.find((entity) => entity.monsterCardId === princeCard.id)!;
    const actors = battle.entities.map((entity): BattleEntity => {
      if (entity.id === wilbur.id) return { ...entity, wounds: 5 };
      if (entity.id === prince.id) return { ...entity, wounds: entity.life! - 3 };
      if (entity.id === "h0")
        return {
          ...entity,
          areaId: "b",
          protection: true,
          riposte: true,
          statusStacks: [
            { kind: "protection", remaining: 1 },
            { kind: "riposte", remaining: 1 },
          ],
        };
      return entity;
    });
    let rngCursor = battle.rngCursor;
    while (nextBattleRoll(start.seed, rngCursor) !== 5) rngCursor += 1;
    const state: GameState = {
      ...start,
      battle: {
        ...battle,
        rngCursor,
        entities: actors,
        encounter: {
          ...battle.encounter!,
          turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [] },
        },
      },
    };
    const woundsOnly = chainSwinePrinceIEnragedDestructionAfterHeroSkill(
      {
        state: {
          ...state,
          battle: {
            ...state.battle!,
            entities: actors.map((e) => (e.id === wilbur.id ? { ...e, wounds: 6 } : e)),
          },
        },
        events: [],
      },
      actors,
      "h0",
    );
    expect(woundsOnly.events).toEqual([]);

    const bled = applyCommand(
      {
        ...state,
        battle: {
          ...state.battle!,
          entities: actors.map((entity) =>
            entity.id === wilbur.id
              ? { ...entity, statusStacks: [{ kind: "bleed", amount: 1, remaining: 1 }] }
              : entity,
          ),
          encounter: {
            ...battle.encounter!,
            deck: ["monster"],
            actedIds: [prince.id],
            turn: { type: "awaitingInitiative" },
          },
        },
      },
      { type: "drawInitiative" },
    );
    expect(bled.state.battle!.entities.find((entity) => entity.id === wilbur.id)?.wounds).toBe(6);
    expect(
      bled.events.some(
        (event) => "message" in event && event.message.includes("Enraged Destruction"),
      ),
    ).toBe(false);

    const wilburAttack = applyCommand(
      {
        ...state,
        battle: {
          ...state.battle!,
          areas: [
            { id: "a", elevation: "normal", adjacent: ["c"], capacity: 10 },
            { id: "c", elevation: "normal", adjacent: ["a", "b"], capacity: 10 },
            { id: "b", elevation: "normal", adjacent: ["c"], capacity: 8 },
          ],
          entities: actors.map((entity) =>
            entity.id === "h0" ? { ...entity, areaId: "a" } : entity,
          ),
          encounter: { ...battle.encounter!, turn: { type: "monster", actorId: wilbur.id } },
        },
      },
      { type: "playMonsterSkill", actorId: wilbur.id, targetId: "h0", skillSlot: 1 },
    );
    const reflected = wilburAttack.state.battle!.shuffleIntents.length
      ? applyCommand(wilburAttack.state, { type: "resolveShuffles" })
      : wilburAttack;
    expect(reflected.state.battle!.entities.find((entity) => entity.id === wilbur.id)?.wounds).toBe(
      6,
    );
    expect(reflected.state.battle!.entities.find((entity) => entity.id === "h1")?.wounds).toBe(6);

    const attacked = applyCommand(state, {
      type: "playHeroSkill",
      actorId: "h0",
      targetId: wilbur.id,
      skillId: smite.id,
    });
    const refused = attacked.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    expect(
      attacked.state.battle!.entities.filter((e) => e.side === "hero").map((e) => e.wounds),
    ).toEqual([3, 6, 6, 6]);
    expect(attacked.state.battle!.entities.find((entity) => entity.id === prince.id)).toMatchObject(
      { dead: true, wounds: prince.life },
    );
    expect(attacked.events.filter((event) => event.type === "casualtyRemoved")).toHaveLength(2);
    expect(attacked.state.battle!.encounter?.turn).toEqual({
      type: "finished",
      outcome: "victory",
    });
    expect(attacked.state.battle!.rngCursor).toBe(rngCursor + 1);
  });

  it("enragedDestruction 钩子与 slot 常量已声明", () => {
    const script = getBossScript(SWINE_PRINCE_I_SCRIPT_ID)!;
    expect(readSwinePrinceIEnragedDestructionEnabled(script)).toBe(true);
    expect(SWINE_PRINCE_I_ENRAGED_DESTRUCTION_SKILL_SLOT).toBe(3);
    const hook = runBossHook(script, "enragedDestruction", { scriptId: SWINE_PRINCE_I_SCRIPT_ID });
    expect(hook).toMatchObject({
      status: "ok",
      effect: "princeUsesSkillWhenWilburDamaged",
      targetPolicy: "offendingHero",
      skillSlot: 3,
    });
  });

  it("applySwinePrinceIEnragedDestruction：Wilbur 受伤后 Prince 反击施法英雄", () => {
    let state = applySwinePrinceIWilburBattleStart(swinePrinceBattleWithSmite()).state;
    const wilburId = state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    )!.id;
    state = {
      ...state,
      battle: {
        ...state.battle!,
        rngCursor: 0,
        entities: state.battle!.entities.map((entity) => {
          if (entity.id === wilburId) return { ...entity, wounds: 2 };
          if (entity.id === "h0") return { ...entity, areaId: "b" };
          return entity;
        }),
        encounter: {
          round: 1,
          deck: ["hero"],
          actedIds: [],
          turn: { type: "hero", actorId: "h0", actions: 1, usedSkillIds: [] },
        },
      },
    };
    const heroBefore = state.battle!.entities.find((entity) => entity.id === "h0")!.wounds;
    const result = applySwinePrinceIEnragedDestruction(state, "h0");
    expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
    expect(
      result.events.some(
        (event) => event.type === "dungeonUpdated" && event.message.includes("Enraged Destruction"),
      ),
    ).toBe(true);
    expect(result.events.some((event) => event.type === "monsterSkillResolved")).toBe(true);
    const heroAfter = result.state.battle!.entities.find((entity) => entity.id === "h0")!.wounds;
    expect(heroAfter).toBeGreaterThanOrEqual(heroBefore);
  });

  it("Wilbur 伤口未增加时不链接 Enraged Destruction", () => {
    const state = applySwinePrinceIWilburBattleStart(swinePrinceBattleWithSmite()).state;
    const result = chainSwinePrinceIEnragedDestructionAfterHeroSkill(
      { state, events: [] },
      state.battle!.entities,
      "h0",
    );
    expect(result.events).toHaveLength(0);
    expect(result.state).toBe(state);
  });

  it("英雄技能命中 Wilbur 后自动触发 Prince Enraged Destruction", () => {
    let state = applySwinePrinceIWilburBattleStart(swinePrinceBattleWithSmite()).state;
    const wilbur = state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    )!;
    state = {
      ...state,
      battle: {
        ...state.battle!,
        rngCursor: 0,
        entities: state.battle!.entities.map((entity) =>
          entity.id === "h0" || entity.id === wilbur.id ? { ...entity, areaId: "b" } : entity,
        ),
        encounter: {
          round: 1,
          deck: ["hero"],
          actedIds: [],
          turn: { type: "hero", actorId: "h0", actions: 1, usedSkillIds: [] },
        },
      },
    };
    const heroWoundsBefore = state.battle!.entities.find((entity) => entity.id === "h0")!.wounds;
    const played = applyCommand(state, {
      type: "playHeroSkill",
      actorId: "h0",
      targetId: wilbur.id,
      skillId: smite.id,
    });
    const refused = played.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    expect(
      played.events.some(
        (event) => event.type === "dungeonUpdated" && event.message.includes("Enraged Destruction"),
      ),
    ).toBe(true);
    const wilburAfter = played.state.battle!.entities.find((entity) => entity.id === wilbur.id)!;
    expect(wilburAfter.wounds).toBeGreaterThan(wilbur.wounds);
    const heroWoundsAfter = played.state.battle!.entities.find(
      (entity) => entity.id === "h0",
    )!.wounds;
    expect(heroWoundsAfter).toBeGreaterThanOrEqual(heroWoundsBefore);
  });
});

describe("Swine Prince I · Wilbur Mark AI 最小运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureSwinePrinceIBossScriptRegistered();
  });

  it("wilburMark 钩子与 Mark slot 常量已声明", () => {
    const script = getBossScript(SWINE_PRINCE_I_SCRIPT_ID)!;
    expect(readSwinePrinceIWilburMarkEnabled(script)).toBe(true);
    expect(readSwinePrinceIWilburMarkSkillSlot(script)).toBe(SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT);
    expect(runBossHook(script, "wilburMark", { scriptId: SWINE_PRINCE_I_SCRIPT_ID })).toMatchObject(
      {
        status: "ok",
        effect: "forceMarkSkillWhilePrinceAlive",
        skillSlot: 1,
      },
    );
  });

  it("Prince 存活且 Wilbur 怪物回合时应强制 Mark 选招", () => {
    let state = applySwinePrinceIWilburBattleStart(
      swinePrinceBattle({ monsters: [princeCard, wilburCardForMarkAi] }),
    ).state;
    const wilbur = state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    )!;
    state = {
      ...state,
      battle: {
        ...state.battle!,
        monsters: [princeCard, wilburCardForMarkAi],
        encounter: {
          round: 1,
          deck: ["monster"],
          actedIds: [],
          turn: { type: "monster", actorId: wilbur.id },
        },
      },
    };
    expect(swinePrinceIWilburMarkShouldForceSkill(state, wilbur.id)).toBe(true);
    const prepared = applyCommand(state, { type: "prepareMonsterAction", actorId: wilbur.id });
    const refused = prepared.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    expect(prepared.state.battle!.monsterAction).toMatchObject({
      actorId: wilbur.id,
      skillSlot: SWINE_PRINCE_I_WILBUR_MARK_SKILL_SLOT,
    });
  });

  it("Prince 已倒下时不强制 Wilbur Mark 选招", () => {
    let state = applySwinePrinceIWilburBattleStart(
      swinePrinceBattle({ monsters: [princeCard, wilburCardForMarkAi] }),
    ).state;
    const wilbur = state.battle!.entities.find(
      (entity) => entity.monsterCardId === SWINE_PRINCE_I_WILBUR_MONSTER_CARD_ID,
    )!;
    const prince = state.battle!.entities.find((entity) => entity.id === "swine-prince")!;
    state = {
      ...state,
      battle: {
        ...state.battle!,
        entities: state.battle!.entities.map((entity) =>
          entity.id === prince.id ? { ...entity, dead: true } : entity,
        ),
        encounter: {
          round: 1,
          deck: ["monster"],
          actedIds: [],
          turn: { type: "monster", actorId: wilbur.id },
        },
      },
    };
    expect(swinePrinceIWilburMarkShouldForceSkill(state, wilbur.id)).toBe(false);
  });

  it("非 Wilbur 怪物回合不触发 Wilbur Mark 强制", () => {
    const state = swinePrinceBattle();
    expect(swinePrinceIWilburMarkShouldForceSkill(state, "swine-prince")).toBe(false);
  });
});
