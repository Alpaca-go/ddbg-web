import { describe, expect, it } from "vitest";
import rooms from "../../../../data/normalized/extension/warrens/room.json";
import {
  warrensOrdinaryRoomEffects,
  warrensRoomReviewedEffectSchema,
} from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { warrensRoomFileSchema } from "../../../../data/src/warrens/rooms/room";
import { applyWarrensRoomEffectToAreas } from "../../../src/warrens/rooms/room-battle-areas";
import {
  adjustWarrensMonsterSkillHealthEffects,
  applyWarrensFoulThroneBattleStart,
  applyWarrensSewageOrWater,
  endTurnWarrensRoomEffects,
  warrensDisplacementFromEnemy,
} from "../../../src/warrens/rooms/room-effects-runtime";
import type { BattleSetup } from "../../../src/shared/battle/battle";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import { roomEffectFixture } from "../../helpers/room-effects";

function blightStacks(entity: {
  blight: readonly unknown[];
  statusStacks?: readonly { kind: string }[];
}) {
  const fromStacks = entity.statusStacks?.filter((s) => s.kind === "blight").length ?? 0;
  return entity.blight.length + fromStacks;
}

const baseAreas = (ids: string[]) =>
  ids.map((id) => ({
    id,
    capacity: 4,
    elevation: "normal" as const,
    adjacent: ids.filter((x) => x !== id),
  }));

const WARRENS_GRID = baseAreas(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);

function warrensDungeon(roomId: string): DungeonState {
  return {
    phase: "inBattle",
    contentPacks: ["core", "warrens"],
    mode: "radiant",
    heroes: [{ id: "h0", quirkIds: [] }],
    roomCards: { active: { roomId: "r", cardId: roomId, blockedReason: "" } },
    explorationSetup: { dungeonLevel: 1, light: 5, provisions: [{ face: "food", count: 1 }] },
  } as unknown as DungeonState;
}

function withEntityArea(state: GameState, entityId: string, areaId: string): GameState {
  const battle = state.battle!;
  return {
    ...state,
    battle: {
      ...battle,
      entities: battle.entities.map((e) => (e.id === entityId ? { ...e, areaId } : e)),
    },
  };
}

function withBattle(
  state: GameState,
  patch: (battle: NonNullable<GameState["battle"]>) => NonNullable<GameState["battle"]>,
): GameState {
  const battle = state.battle!;
  return { ...state, battle: patch(battle) };
}

function warrensBattle(
  roomId: string,
  areas: NonNullable<BattleSetup["areas"]>,
  battlePatch?: (battle: NonNullable<GameState["battle"]>) => NonNullable<GameState["battle"]>,
): GameState {
  const base = roomEffectFixture(WARRENS_GRID);
  let battle: NonNullable<GameState["battle"]> = {
    ...base.battle!,
    areas,
    warrensMechanics: true,
    entities: base.battle!.entities,
  };
  if (battlePatch) battle = battlePatch(battle);
  return { ...base, dungeon: warrensDungeon(roomId), battle };
}

describe("Warrens 房间效果", () => {
  it.each([1, 2, 3] as const)("12 号房进入橙星区时按 DL %i 受到直接伤口", (level) => {
    const base = warrensBattle("room:warrens:12", WARRENS_GRID, (battle) => ({
      ...battle,
      entities: battle.entities.map((entity) =>
        entity.id === "h0" ? { ...entity, areaId: "B", wounds: 0, guard: true } : entity,
      ),
    }));
    const d = base.dungeon!;
    const state: GameState = {
      ...base,
      dungeon: {
        ...d,
        bossExpeditionRegion: "warrens",
        explorationSetup: { ...d.explorationSetup!, dungeonLevel: level },
        roomCards: {
          ...d.roomCards!,
          active: { ...d.roomCards!.active!, tileId: "room_tile:warrens:12" },
        },
      },
    };
    const moved = applyCommand(state, { type: "moveHero", actorId: "h0", path: ["E"] });
    expect(moved.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    expect(moved.state.battle?.entities.find(({ id }) => id === "h0")).toMatchObject({
      areaId: "E",
      guard: true,
      wounds: 2 * level,
    });
    expect(moved.state.battle?.rngCursor).toBe(state.battle!.rngCursor);
    const left = applyCommand(moved.state, { type: "moveHero", actorId: "h0", path: ["F"] });
    expect(left.state.battle?.entities.find(({ id }) => id === "h0")).toMatchObject({
      areaId: "F",
      wounds: 2 * level,
    });
  });

  it("normalized 数据不声明 confirmed / runtimeReady（引擎以 catalog 为准）", () => {
    const file = warrensRoomFileSchema.parse(rooms);
    for (const card of file.cards) {
      expect(card.verifiedEffect?.runtimeReady).toBe(false);
      expect(card.verifiedEffect?.effectAreaBinding).toBe("partial");
    }
  });

  it("01 Infectious Mucus 仅标记橙星区 A/B/D", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[1]);
    const tagged = applyWarrensRoomEffectToAreas(baseAreas(["A", "B", "C", "D"]), effect);
    expect(tagged.find((a) => a.id === "A")?.warrensInfectiousMucus).toBe(true);
    expect(tagged.find((a) => a.id === "B")?.warrensInfectiousMucus).toBe(true);
    expect(tagged.find((a) => a.id === "D")?.warrensInfectiousMucus).toBe(true);
    expect(tagged.find((a) => a.id === "C")?.warrensInfectiousMucus).toBeUndefined();
  });

  it("01 结束回合在 A 区弃第一份补给（非自选）", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[1]);
    const areas = applyWarrensRoomEffectToAreas(WARRENS_GRID, effect);
    const state = withEntityArea(warrensBattle("room:warrens:01", areas), "h0", "A");
    const ended = endTurnWarrensRoomEffects(state, "h0", []);
    expect(ended?.state.dungeon?.explorationSetup?.provisions).toEqual([]);
    expect(ended?.events.some((e) => e.type === "passiveTriggered")).toBe(true);
  });

  it("09 Sneak Attack 读取 encounter.deck[0]，不消耗 RNG", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[9]);
    const areas = applyWarrensRoomEffectToAreas(WARRENS_GRID, effect);
    const heroFirst = warrensBattle("room:warrens:09", areas, (b) => ({
      ...b,
      encounter: {
        round: 1,
        deck: ["hero", "monster"],
        actedIds: [],
        turn: { type: "awaitingInitiative" },
      },
    }));
    const cursorBefore = heroFirst.battle!.rngCursor;
    const applied = applyWarrensFoulThroneBattleStart(heroFirst);
    expect(applied.state.battle!.rngCursor).toBe(cursorBefore);
    expect(
      applied.state.battle!.entities.find((e) => e.id === "h0")?.statusStacks?.length,
    ).toBeGreaterThan(0);

    const monsterFirst = warrensBattle("room:warrens:09", areas, (b) => ({
      ...b,
      encounter: {
        round: 1,
        deck: ["monster", "hero"],
        actedIds: [],
        turn: { type: "awaitingInitiative" },
      },
    }));
    const debuffed = applyWarrensFoulThroneBattleStart(monsterFirst);
    expect(
      debuffed.state
        .battle!.entities.find((e) => e.id === "m")
        ?.statusStacks?.some((s) => s.kind === "debuff"),
    ).toBe(true);
  });

  it("02 Toxic Sewage 结束回合仅英雄上腐蚀", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[2]);
    const areas = applyWarrensRoomEffectToAreas(WARRENS_GRID, effect);
    const heroState = withEntityArea(warrensBattle("room:warrens:02", areas), "h0", "E");
    const heroEnd = endTurnWarrensRoomEffects(
      withBattle(heroState, (b) => ({
        ...b,
        encounter: {
          ...b.encounter!,
          turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
        },
      })),
      "h0",
      [],
    );
    expect(blightStacks(heroEnd!.state.battle!.entities[0]!)).toBeGreaterThan(0);

    const monsterState = withEntityArea(heroState, "m", "E");
    const monsterEnd = endTurnWarrensRoomEffects(
      withBattle(monsterState, (b) => ({
        ...b,
        encounter: { ...b.encounter!, turn: { type: "monster", actorId: "m" } },
      })),
      "m",
      [],
    );
    expect(monsterEnd).toBeNull();
  });

  it("08 Blighted Water 结束回合对区内角色上腐蚀（英雄；运行时不对 side 过滤）", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[8]);
    const areas = applyWarrensRoomEffectToAreas(WARRENS_GRID, effect);
    const heroEndTurn = endTurnWarrensRoomEffects(
      withBattle(withEntityArea(warrensBattle("room:warrens:08", areas), "h0", "D"), (b) => ({
        ...b,
        encounter: {
          ...b.encounter!,
          turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
        },
      })),
      "h0",
      [],
    );
    expect(
      blightStacks(heroEndTurn!.state.battle!.entities.find((e) => e.id === "h0")!),
    ).toBeGreaterThan(0);
    expect(
      heroEndTurn!.events.some(
        (e) => e.type === "passiveTriggered" && e.trigger === "warrensBlightedWaterEndTurn",
      ),
    ).toBe(true);
  });

  it("位移进入：仅 monsterSkillResolved 来源触发；Putrid 仅英雄", () => {
    const tox = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[2]);
    const toxAreas = applyWarrensRoomEffectToAreas(WARRENS_GRID, tox);
    let state = withEntityArea(warrensBattle("room:warrens:02", toxAreas), "h0", "E");
    state = withBattle(state, (b) => ({
      ...b,
      encounter: {
        ...b.encounter!,
        turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
      },
    }));
    expect(warrensDisplacementFromEnemy(state)).toBe(false);
    expect(applyWarrensSewageOrWater(state, "h0", true)).toBeNull();

    state = withBattle(state, (b) => ({
      ...b,
      shuffleContinuation: {
        type: "monsterSkillResolved",
        actorId: "m",
        skillSlot: 0,
        roll: 5,
        actorDead: false,
        resolution: {
          targetId: "h0",
        } as import("../../../src/core/heroes/hero-skill").HeroSkillResolution,
        message: "",
      },
    }));
    expect(warrensDisplacementFromEnemy(state)).toBe(true);
    const blighted = applyWarrensSewageOrWater(state, "h0", true);
    expect(blightStacks(blighted!.state.battle!.entities[0]!)).toBeGreaterThan(0);

    const putrid = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[5]);
    const putridAreas = applyWarrensRoomEffectToAreas(WARRENS_GRID, putrid);
    state = withBattle(
      withEntityArea(warrensBattle("room:warrens:05", putridAreas), "m", "B"),
      (b) => ({
        ...b,
        shuffleContinuation: {
          type: "monsterSkillResolved",
          actorId: "m",
          skillSlot: 0,
          roll: 5,
          actorDead: false,
          resolution: {
            targetId: "m",
          } as import("../../../src/core/heroes/hero-skill").HeroSkillResolution,
          message: "",
        },
      }),
    );
    const monsterEnter = applyWarrensSewageOrWater(state, "m", true);
    expect(monsterEnter).toBeNull();
  });

  it("06 Infected Weaponry +3 伤害接入怪物技能生命效果", () => {
    const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[6]);
    const areas = applyWarrensRoomEffectToAreas(WARRENS_GRID, effect);
    const state = withEntityArea(warrensBattle("room:warrens:06", areas), "m", "D");
    const adjusted = adjustWarrensMonsterSkillHealthEffects(state, "m", [
      {
        entityId: "h0",
        side: "hero",
        source: "attack",
        effect: { type: "wounds", amounts: [4] },
      },
    ]);
    expect(adjusted[0]?.effect.type).toBe("wounds");
    if (adjusted[0]?.effect.type === "wounds") expect(adjusted[0].effect.amounts[0]).toBe(7);
  });
});
