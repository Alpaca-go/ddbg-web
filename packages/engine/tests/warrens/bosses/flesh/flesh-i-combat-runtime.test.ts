import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import {
  createBattleState,
  type BattleEntity,
  type BattleSetup,
} from "../../../../src/shared/battle/battle";
import type { GameState } from "../../../../src/shared/core/command";
import { applyCommand } from "../../../../src/shared/core/command";
import { applyEncounterCommand, nextBattleRoll } from "../../../../src/shared/dungeon/encounter";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import type { SkillStance } from "../../../../src/core/heroes/hero-skill";
import { createLootState } from "../../../../src/shared/trinkets/loot";
import {
  FLESH_I_HEAD_MONSTER_CARD_ID,
  FLESH_I_ONE_BODY_POOL_ID,
  FLESH_I_SCRIPT_ID,
  applyFleshIOneBodyBattleStart,
  applyFleshOneBodyMorphAtRoundStart,
  clearBossScriptsForTest,
  ensureFleshIBossScriptRegistered,
  getBossScript,
  readFleshIOneBodyMorphEnabled,
  readFleshIOneBodyPartBattleStartPlan,
  withFleshOneBodyPoolState,
  FACE_THE_THREAT_QUEST_ID,
} from "../../../../src/core/bosses/index";

const stances: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];
const { cards: heroProfiles } = JSON.parse(
  readFileSync(
    new URL("../../../../../data/normalized/corebox/hero_stat.json", import.meta.url),
    "utf8",
  ),
) as { cards: readonly (NonNullable<BattleSetup["heroStats"]>[number] & { dodge: number })[] };

function verifiedFleshPartCard(id: string, life: number): MonsterCardView {
  return {
    id,
    name: id,
    life,
    dodge: 0,
    speed: 1,
    verification: { unverified: false },
    skills: [],
    typeTags: ["Beast"],
  } as MonsterCardView;
}

const sharedLife = 30;
const fleshCards = [
  verifiedFleshPartCard("monster_medium:warrens:p023", sharedLife),
  verifiedFleshPartCard("monster_medium:warrens:p026", sharedLife),
  verifiedFleshPartCard("monster_medium:warrens:p029", sharedLife),
  verifiedFleshPartCard("monster_medium:warrens:p032", sharedLife),
];

function fleshBossDungeon(): GameState["dungeon"] {
  return {
    phase: "inBattle",
    cursor: 0,
    heroes: [],
    questDistribution: { questId: FACE_THE_THREAT_QUEST_ID, campaignLevel: 1 },
    activeBossThreatScriptId: FLESH_I_SCRIPT_ID,
  } as unknown as GameState["dungeon"];
}

function fleshBattle(extra?: Partial<GameState["battle"]>): GameState {
  const heroes: BattleEntity[] = stances.map((stance, index) => ({
    id: `h${index}`,
    side: "hero",
    areaId: stance === "ranged" ? "b" : "a",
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
  const head: BattleEntity = {
    id: "flesh:head",
    side: "monster",
    hero: null,
    monsterCardId: FLESH_I_HEAD_MONSTER_CARD_ID,
    life: sharedLife,
    wounds: 0,
    dodge: 0,
    areaId: "a",
    stance: "aggressive",
    stanceSlots: 1,
    shuffleResist: false,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  return {
    ...createBattleState(7, {
      entities: [...heroes, head],
      monsters: fleshCards,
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
    dungeon: fleshBossDungeon(),
  } as GameState;
}

function startFleshRoom() {
  const initial = fleshBattle();
  const hero = heroProfiles.find((card) => card.name === "OCCULTIST" && card.level === 1)!;
  return applyCommand(
    {
      ...initial,
      dungeon: {
        ...initial.dungeon!,
        roomCards: {
          cards: [],
          deck: null,
          discard: [],
          active: {
            roomId: "boss",
            cardId: "room:warrens:11",
            tileId: "room_tile:warrens:11",
            blockedReason: "Flesh 已部署",
          },
        },
      },
      battle: {
        ...initial.battle!,
        heroStats: [hero],
        entities: initial.battle!.entities.map((entity) =>
          entity.id === "h0"
            ? {
                ...entity,
                hero: hero.name,
                heroStatId: hero.id,
                life: hero.life,
                dodge: hero.dodge,
              }
            : entity,
        ),
        monsterStanceAreas: { aggressive: "a", defensive: "b", ranged: "a", support: "b" },
      },
    },
    { type: "startBattle" },
  );
}

function fleshTurn(state: GameState, actorId: string, roll: number) {
  const battle = state.battle!;
  let rngCursor = battle.rngCursor;
  while (nextBattleRoll(state.seed, rngCursor) !== roll) rngCursor += 1;
  return {
    ...state,
    battle: {
      ...battle,
      rngCursor,
      encounter: { ...battle.encounter!, turn: { type: "monster" as const, actorId } },
    },
  };
}

describe("The Flesh I · One Body 最小运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureFleshIBossScriptRegistered();
  });

  it("readFleshIOneBodyPartBattleStartPlan 四部位 ok", () => {
    const script = getBossScript(FLESH_I_SCRIPT_ID)!;
    for (const part of ["head", "bone", "heart", "butt"] as const) {
      const plan = readFleshIOneBodyPartBattleStartPlan(script, part);
      expect(plan?.oneBodyPart).toBe(part);
      expect(plan?.miniaturePlacement).toBe("stanceArea");
    }
    expect(readFleshIOneBodyMorphEnabled(script)).toBe(true);
  });

  it("startBattle 写入四部位并挂共享 Life 池", () => {
    const state = fleshBattle();
    const started = applyEncounterCommand(state, { type: "startBattle" });
    expect(started.events.some((event) => event.type === "commandRefused")).toBe(false);
    const monsters = started.state.battle!.entities.filter((entity) => entity.side === "monster");
    expect(monsters).toHaveLength(4);
    expect(monsters.every((entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID)).toBe(
      true,
    );
    expect(started.state.battle!.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: sharedLife,
      wounds: 0,
    });
  });

  it("11 号房按板块怪物部署区放四部位，各有一张先攻", () => {
    const started = startFleshRoom();
    expect(started.events.some((event) => event.type === "commandRefused")).toBe(false);
    const battle = started.state.battle!;
    expect(
      battle.entities
        .filter((entity) => entity.side === "monster")
        .map((entity) => ({
          stance: entity.stance,
          area: entity.areaId,
        })),
    ).toEqual([
      { stance: "aggressive", area: "a" },
      { stance: "defensive", area: "b" },
      { stance: "ranged", area: "a" },
      { stance: "support", area: "b" },
    ]);
    expect(battle.encounter!.deck).toHaveLength(8);
    expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(4);
  });

  it.each([
    ["head", "h0", "bleed", 8],
    ["bone", "h0", "stun", 3],
    ["butt", "h0", "blight", 6],
  ] as const)("11 号房 %s 固定选招后按卡面攻击", (part, targetId, kind, damage) => {
    const actorId = `flesh:${part}`;
    const state = fleshTurn(startFleshRoom().state, actorId, 5);
    const prepared = applyCommand(state, { type: "prepareMonsterAction", actorId });
    expect(prepared.state.battle?.monsterAction).toMatchObject({
      targetId,
      selectionRoll: null,
      skillSlot: 1,
    });
    expect(prepared.state.battle?.rngCursor).toBe(state.battle.rngCursor);
    const played = applyCommand(prepared.state, {
      type: "playMonsterSkill",
      actorId,
      targetId,
      skillSlot: 1,
    });
    const refused = played.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    const target = played.state.battle!.entities.find((entity) => entity.id === targetId)!;
    expect(target.wounds).toBe(damage);
    expect(target.statusStacks).toEqual([expect.objectContaining({ kind })]);
  });

  it.each([
    [2, 11],
    [5, 6],
    [10, 0],
  ])("Sanguine Stroke 掷出 %i 时治疗 %i，四部位共享结果", (roll, heal) => {
    const initial = fleshTurn(startFleshRoom().state, "flesh:heart", roll);
    const battle = withFleshOneBodyPoolState(
      initial.battle,
      initial.battle.entities.map((entity) =>
        entity.id === "flesh:head" ? { ...entity, wounds: 15 } : entity,
      ),
    );
    const action = applyCommand(
      { ...initial, battle },
      { type: "prepareMonsterAction", actorId: "flesh:heart" },
    );
    const refused = action.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    expect(action.events).toContainEqual(
      expect.objectContaining({ type: "monsterSupportResolved", targetId: "flesh:head", heal }),
    );
    const updated = action.state.battle!;
    expect(updated.rngCursor).toBe(battle.rngCursor + 1);
    expect(updated.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: 93,
      wounds: 15 - heal,
    });
    expect(
      updated.entities.filter((entity) => entity.side === "monster").map((entity) => entity.wounds),
    ).toEqual(Array(4).fill(15 - heal));
  });

  it.each([false, true])("持续伤害同步共享生命，致死时清除四部位（致死：%s）", (lethal) => {
    const initial = startFleshRoom().state;
    const original = initial.battle!;
    const wounds = lethal ? 90 : 12;
    const battle = withFleshOneBodyPoolState(
      original,
      original.entities.map((entity) =>
        entity.id === "flesh:head"
          ? {
              ...entity,
              wounds,
              statusStacks: [
                { kind: "bleed", amount: 2, remaining: 2 },
                { kind: "blight", amount: 1, remaining: 1 },
              ],
            }
          : entity.id === "flesh:bone"
            ? { ...entity, statusStacks: [{ kind: "bleed", amount: 1, remaining: 2 }] }
            : entity,
      ),
    );
    const started = applyCommand(
      {
        ...initial,
        battle: { ...battle, encounter: { ...battle.encounter!, deck: ["monster", "monster"] } },
      },
      { type: "drawInitiative" },
    );
    const refused = started.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    const updated = started.state.battle!;
    const parts = updated.entities.filter(
      (entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID,
    );
    expect(updated.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: 93,
      wounds: wounds + 3,
    });
    expect(parts.map((entity) => entity.wounds)).toEqual(Array(4).fill(wounds + 3));
    expect(parts.map((entity) => entity.dead)).toEqual(Array(4).fill(lethal));
    expect(parts.find((entity) => entity.id === "flesh:head")?.statusStacks).toEqual([
      { kind: "bleed", amount: 2, remaining: 1 },
    ]);
    expect(parts.find((entity) => entity.id === "flesh:bone")?.statusStacks).toEqual([
      { kind: "bleed", amount: 1, remaining: 2 },
    ]);
    expect(updated.rngCursor).toBe(original.rngCursor);
    const casualties = started.events.filter((event) => event.type === "casualtyRemoved");
    expect(casualties).toEqual(
      lethal ? parts.map((part) => expect.objectContaining({ actorId: part.id })) : [],
    );
    expect(updated.encounter?.turn).toEqual(
      lethal
        ? { type: "finished", outcome: "victory" }
        : { type: "monster", actorId: "flesh:head" },
    );
    if (lethal) expect(updated.encounter?.deck).toEqual([]);
  });

  it("Head 攻击承受致死反击时，同一步结算全部部位阵亡", () => {
    const initial = fleshTurn(startFleshRoom().state, "flesh:head", 5);
    const battle = withFleshOneBodyPoolState(
      initial.battle,
      initial.battle.entities.map((entity) =>
        entity.id === "flesh:head"
          ? { ...entity, wounds: 90 }
          : entity.id === "h0"
            ? {
                ...entity,
                riposte: true,
                statusStacks: [{ kind: "riposte", remaining: 1 }],
              }
            : entity,
      ),
    );
    const attacked = applyCommand(
      { ...initial, battle },
      { type: "playMonsterSkill", actorId: "flesh:head", targetId: "h0", skillSlot: 1 },
    );
    const refused = attacked.events.find((event) => event.type === "commandRefused");
    expect(refused, refused?.message).toBeUndefined();
    expect(attacked.events.filter((event) => event.type === "casualtyRemoved")).toHaveLength(4);
    expect(attacked.state.battle!.encounter!.turn).toEqual({
      type: "finished",
      outcome: "victory",
    });
    expect(attacked.state.battle!.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]?.wounds).toBe(94);
  });

  it("共享 Life：任一部位受伤同步到全池，且致命一击同步击杀全部四部位并更新池 wounds", () => {
    const battle = fleshBattle().battle!;
    const withParts = applyFleshIOneBodyBattleStart({
      battle,
      seed: 1,
      dungeon: fleshBossDungeon(),
    } as GameState);
    expect(withParts.events.some((event) => event.type === "commandRefused")).toBe(false);
    const wounded = withParts.state.battle!.entities.map((entity) =>
      entity.id === "flesh:bone" ? { ...entity, wounds: 5 } : entity,
    );
    const syncedBattle = withFleshOneBodyPoolState(withParts.state.battle!, wounded);
    const flesh = syncedBattle.entities.filter(
      (entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID,
    );
    expect(flesh.every((entity) => entity.wounds === 5 && !entity.dead)).toBe(true);
    expect(syncedBattle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: sharedLife,
      wounds: 5,
    });

    const lethal = syncedBattle.entities.map((entity) =>
      entity.id === "flesh:heart" ? { ...entity, wounds: sharedLife, dead: true } : entity,
    );
    const killedBattle = withFleshOneBodyPoolState(syncedBattle, lethal);
    const killedFlesh = killedBattle.entities.filter(
      (entity) => entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID,
    );
    expect(killedFlesh.every((entity) => entity.wounds === sharedLife && entity.dead)).toBe(true);
    expect(killedBattle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: sharedLife,
      wounds: sharedLife,
    });
  });

  it("morph 第 2 轮起拒绝且不改状态", () => {
    const state = fleshBattle();
    const morph = applyFleshOneBodyMorphAtRoundStart(state, 2);
    expect(morph.events.some((event) => event.type === "commandRefused")).toBe(true);
    expect(morph.state).toBe(state);
  });
});
