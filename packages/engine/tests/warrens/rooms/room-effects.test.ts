import { coreQuestSources } from "../../helpers/core-quest";
import {
  experimentDepositGoal,
  trackExperimentDepositWounds,
} from "../../../src/warrens/rooms/warrens-04-experiment-deposit-battle";
import { approvedWarrensCombatCard } from "../../../src/warrens/monsters/monster-sources";
import { createTrinketPool } from "../../../src/shared/trinkets/trinket-acquisition";
import { createLootState } from "../../../src/shared/trinkets/loot";
import trinkets from "../../../../data/normalized/corebox/trinket.json";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import {
  WARRENS_STYGIAN_ROOM_RULES,
  LEGACY_WARRENS_STYGIAN_ROOM_RULES,
} from "../../../../data/src/warrens/rooms/stygian-rooms";
import { readActiveWarrensStygianRoom } from "../../../src/warrens/rooms/stygian-room-effects";
import { describe, expect, it } from "vitest";
import rooms from "../../../../data/normalized/extension/warrens/room.json";
import {
  warrensOrdinaryRoomEffects,
  warrensRoomReviewedEffectSchema,
} from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { warrensRoomFileSchema } from "../../../../data/src/warrens/rooms/room";
import {
  applyWarrensRoomEffectBattleAreas,
  applyWarrensRoomEffectToAreas,
} from "../../../src/warrens/rooms/room-battle-areas";
import {
  adjustWarrensMonsterSkillHealthEffects,
  applyWarrensFoulThroneBattleStart,
  applyWarrensSewageOrWater,
  endTurnWarrensRoomEffects,
  warrensDisplacementFromEnemy,
  warrensRoomAttackBonus,
  beginMonsterTurnWarrensRottenFood,
} from "../../../src/warrens/rooms/room-effects-runtime";
import type { BattleSetup } from "../../../src/shared/battle/battle";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import { roomEffectFixture } from "../../helpers/room-effects";
import { ensurePackHooksRegistered } from "../../../src/shared/core/registry";
import { runPackBeforeFinishTurnStart } from "../../../src/shared/core/encounter-pack-hooks";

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
  it("选中 Warrens 时只在旧版当地战斗拦截回合开始结算", () => {
    ensurePackHooksRegistered();
    const legacy = warrensBattle("room:warrens:01", WARRENS_GRID);
    const other = roomEffectFixture(WARRENS_GRID);
    const intercept = (state: GameState) =>
      runPackBeforeFinishTurnStart(
        { state, events: [] },
        { actorId: "h0", dead: false, stunned: false, casualtyIds: [] },
      );
    expect(intercept(legacy)?.state).toBe(legacy);
    expect(
      intercept({ ...other, dungeon: { ...other.dungeon!, contentPacks: ["core", "warrens"] } }),
    ).toBeNull();
  });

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

  it("普通房的发布状态与规则目录一致", () => {
    const file = warrensRoomFileSchema.parse(rooms);
    for (const card of file.cards.filter((entry) => !entry.boss)) {
      const effect = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[card.number]);
      expect(card.reviewedEffect).toMatchObject({
        runtimeReady: effect.runtimeReady,
        effectAreaBinding: "confirmed",
      });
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

function stygianBattle(
  number: string,
  heroArea: string,
  level: 1 | 2 | 3 = 1,
  mode: "standard" | "stygian" = "stygian",
) {
  const battle = warrensBattle("room:warrens:" + number, WARRENS_GRID);
  const dungeon: DungeonState = {
    ...battle.dungeon!,
    mode,
    ...(mode === "stygian"
      ? { stygianRoomRules: "full", warrensStygianRoomRules: WARRENS_STYGIAN_ROOM_RULES }
      : { warrensGameplayRules: true }),
    explorationSetup: { ...battle.dungeon!.explorationSetup!, dungeonLevel: level },
  };
  return withEntityArea(
    withBattle({ ...battle, dungeon }, (b) => ({
      ...b,
      areas: applyWarrensRoomEffectBattleAreas(b.areas, dungeon),
      provisions: [],
    })),
    "h0",
    heroArea,
  );
}

describe("Warrens Stygian 房间", () => {
  it("九张普通房替换、Boss 房维持原卡，旧档只替换 01", () => {
    for (const number of ["01", "02", "03", "05", "06", "07", "08", "09", "04", "10", "11", "12"]) {
      const d = stygianBattle(number, "A").dungeon!;
      expect(readActiveWarrensStygianRoom(d)?.id).toBe(
        ["10", "11", "12"].includes(number) ? undefined : "stygian_room:warrens:" + number,
      );
      expect(
        readActiveWarrensStygianRoom({
          ...d,
          warrensStygianRoomRules: LEGACY_WARRENS_STYGIAN_ROOM_RULES,
        })?.id,
      ).toBe(number === "01" ? "stygian_room:warrens:01" : undefined);
    }
  });

  it.each([
    ["02", "E", 2, 3],
    ["08", "D", 4, 2],
  ] as const)(
    "%s 在星区结束英雄回合时使用卡面的腐蚀数量及持续时间",
    (number, area, count, duration) => {
      const state = stygianBattle(number, area);
      const swapped = applyCommand(state, {
        type: "changeStance",
        actorId: "h0",
        direction: "backward",
      });
      const result = applyCommand(swapped.state, {
        type: "changeStance",
        actorId: "h0",
        direction: "forward",
      });
      expect(result.events.filter((e) => e.type === "commandRefused")).toEqual([]);
      const stacks = result.state
        .battle!.entities.find(({ id }) => id === "h0")!
        .statusStacks!.filter(({ kind }) => kind === "blight");
      expect(stacks.map(({ remaining }) => remaining)).toEqual(Array(count).fill(duration));
    },
  );

  it("Trash Search 支付一行动并在同一次操作里选择四份补给", () => {
    const state = stygianBattle("03", "C");
    let result = applyCommand(state, { type: "warrensTrashSearch", actorId: "h0" });
    expect(result.events.some(({ type }) => type === "diseaseAcquired")).toBe(true);
    for (const face of ["food", "torch", "tool", "food"]) {
      expect(result.pendingChoice?.options.map(({ id }) => id)).toContain(face);
      result = applyCommand(result.state, {
        type: "resolveChoice",
        choiceId: result.pendingChoice!.id,
        optionId: face,
      });
    }
    expect(result.state.battle!.provisions?.map(({ face }) => face)).toEqual([
      "food",
      "torch",
      "tool",
      "food",
    ]);
    expect(result.state.battle?.encounter?.turn).toMatchObject({ type: "hero", actions: 1 });
    expect(result.pendingChoice).toBeUndefined();
  });

  it("05 自愿移动进入每个橙星区结算该等级伤害和两堆腐蚀", () => {
    const state = withBattle(stygianBattle("05", "A", 2), (b) => ({
      ...b,
      entities: b.entities.map((e) => (e.id === "h0" ? { ...e, wounds: 0 } : e)),
    }));
    const entered = applyCommand(state, { type: "moveHero", actorId: "h0", path: ["B"] });
    expect(entered.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    const result = applyCommand(entered.state, { type: "moveHero", actorId: "h0", path: ["D"] });
    expect(result.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    const hero = result.state.battle!.entities.find(({ id }) => id === "h0")!;
    expect(hero.wounds).toBe(12);
    expect(
      hero.statusStacks?.filter(({ kind }) => kind === "blight").map(({ remaining }) => remaining),
    ).toEqual([3, 3, 3, 3]);
  });

  it("06 Stygian 加伤随地牢等级且离开星区后失效", () => {
    const state = withEntityArea(stygianBattle("06", "A", 3), "m", "D");
    expect(warrensRoomAttackBonus(state, "m")).toBe(9);
    expect(warrensRoomAttackBonus(withEntityArea(state, "m", "A"), "m")).toBe(0);
  });

  it("07 印刷橙星区 C/D/I 的怪物获得两堆不同持续时间的增益", () => {
    const state = stygianBattle("07", "A");
    expect(state.battle!.areas.filter((a) => a.warrensRottenFoodStore).map(({ id }) => id)).toEqual(
      ["C", "D", "I"],
    );
    const result = beginMonsterTurnWarrensRottenFood({ state, events: [] }, "m");
    expect(
      result?.state
        .battle!.entities.find(({ id }) => id === "m")
        ?.statusStacks?.map(({ remaining }) => remaining),
    ).toEqual([3, 2]);
  });

  it("09 首张先攻为英雄获得增益 2t，为怪物减益 1t", () => {
    for (const side of ["hero", "monster"] as const) {
      const battle = stygianBattle("09", "F");
      const state = withBattle(battle, (b) => ({
        ...b,
        encounter: { ...b.encounter!, deck: [side] },
      }));
      const result = applyWarrensFoulThroneBattleStart(state);
      expect(
        result.state.battle!.entities.find((e) => e.side === side)?.statusStacks?.at(-1),
      ).toMatchObject(
        side === "hero" ? { kind: "buff", remaining: 2 } : { kind: "debuff", remaining: 1 },
      );
    }
  });
});

it.each(["standard", "stygian"] as const)(
  "Experiment Deposit %s 锁定本轮首只新受伤的怪物并强制朝 G 定位",
  (mode) => {
    const card = approvedWarrensCombatCard("monster_medium:warrens:p001");
    const base = withBattle(stygianBattle("04", "B", 1, mode), (b) => ({
      ...b,
      monsters: [card],
      entities: b.entities.map((e) =>
        e.id === "m" ? { ...e, areaId: "A", life: card.life, monsterCardId: card.id } : e,
      ),
    }));
    expect(experimentDepositGoal(base, "m")).toBeUndefined();
    const wounded = withBattle(base, (b) => ({
      ...b,
      entities: b.entities.map((e) => (e.id === "m" ? { ...e, wounds: 2 } : e)),
      monsterAction: { actorId: "m", skillSlot: 1, targetId: "h0", selectionRoll: null },
      encounter: { ...b.encounter!, turn: { type: "monster", actorId: "m" } },
    }));
    const locked = trackExperimentDepositWounds(base, { state: wounded, events: [] }).state;
    expect(experimentDepositGoal(locked, "m")).toBe("G");
    const moved = applyCommand(locked, { type: "moveMonsterToRange", actorId: "m" });
    expect(moved.events.some((e) => e.type === "monsterPositioned" && e.to === "G")).toBe(true);
    const recovered =
      moved.state.battle!.encounter!.turn.type === "monster"
        ? applyCommand(moved.state, {
            type: "playMonsterSkill",
            actorId: "m",
            skillSlot: 1,
            targetId: "h0",
          })
        : moved;
    expect(recovered.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(recovered.state.battle!.entities.find((e) => e.id === "m")).toMatchObject({
      wounds: 0,
      ...(mode === "stygian" ? { statusStacks: [{ kind: "buff", remaining: 2 }] } : {}),
    });
    if (mode === "standard")
      expect(recovered.state.battle!.entities.find(({ id }) => id === "m")?.buffStacks ?? 0).toBe(
        0,
      );
    const newRound = withBattle(recovered.state, (b) => ({
      ...b,
      encounter: { ...b.encounter!, round: b.encounter!.round + 1 },
    }));
    expect(experimentDepositGoal(newRound, "m")).toBeUndefined();
  },
);

it.each([
  [1, 2],
  [1, 1],
  [2, 3],
  [2, 2],
  [3, 3],
] as const)("Shinies 从地牢等级 %i 抽等级 %i 饰品", (level, rewardLevel) => {
  const pool = createTrinketPool(normalizedTrinketFileSchema.parse(trinkets).cards, level);
  const state = withBattle(stygianBattle("05", "B", level), (b) => ({
    ...b,
    trinkets: pool,
    loot: createLootState(),
    provisions: [
      { id: "food-1", face: "food" },
      { id: "tool-1", face: "tool" },
      { id: "torch-1", face: "torch" },
    ],
  }));
  let result = applyCommand(state, { type: "warrensShinies", actorId: "h0" });
  const options = [...(level < 3 ? [String(rewardLevel)] : []), "tool-1", "torch-1", "discard-new"];
  for (const optionId of options) {
    expect(result.pendingChoice?.options.map(({ id }) => id)).toContain(optionId);
    result = applyCommand(result.state, {
      type: "resolveChoice",
      choiceId: result.pendingChoice!.id,
      optionId,
    });
  }
  expect(result.pendingChoice).toBeUndefined();
  expect(result.state.battle!.provisions).toEqual([{ id: "food-1", face: "food" }]);
  expect(result.state.battle!.loot!.gold).toBe(level === rewardLevel ? 20 : 0);
  expect(
    result.state
      .battle!.entities.find(({ id }) => id === "h0")
      ?.statusStacks?.map(({ remaining }) => remaining),
  ).toEqual([2, 2]);
  const finalPool = result.state.battle!.trinkets!;
  expect(
    level !== rewardLevel
      ? finalPool.inactive?.find((p) => p.level === rewardLevel)?.discard
      : finalPool.discard,
  ).toHaveLength(1);
});

it.each(["standard", "stygian"] as const)(
  "%s Corrupting Aura 替换第四张怪癖后只续接一次",
  (mode) => {
    const state = withBattle(stygianBattle("09", "F", 1, mode), (b) => {
      const positive = b
        .conditions!.quirks.filter(({ polarity }) => polarity === "positive")
        .slice(0, mode === "standard" ? 3 : 2);
      const negative = b.conditions!.quirks.find(({ polarity }) => polarity === "negative")!;
      return {
        ...b,
        entities: b.entities.map((e) =>
          e.id === "h0"
            ? {
                ...e,
                quirkIds: [
                  ...positive.map(({ id }) => id),
                  ...(mode === "stygian" ? [negative.id] : []),
                ],
              }
            : e,
        ),
        encounter: {
          ...b.encounter!,
          turn: { type: "hero", actorId: "h0", actions: 1, usedSkillIds: [], mustMove: false },
        },
      };
    });
    const resolved = applyCommand(state, {
      type: "changeStance",
      actorId: "h0",
      direction: "backward",
    });
    expect(resolved.state.battle!.pending).toMatchObject({
      type: "warrensRoom",
      step: "warrensAuraQuirk",
    });
    expect(resolved.pendingChoice?.options).toHaveLength(mode === "standard" ? 3 : 2);
    const chosen = applyCommand(resolved.state, {
      type: "resolveChoice",
      choiceId: resolved.pendingChoice!.id,
      optionId: resolved.pendingChoice!.options[0]!.id,
    });
    expect(chosen.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    expect(chosen.state.battle?.pending).toBe(null);
    expect(chosen.state.battle?.conditions?.negativeDeck).toEqual(
      resolved.state.battle?.conditions?.negativeDeck,
    );
    expect(chosen.state.battle?.encounter?.actedIds).toContain("h0");
  },
);

it("Experiment Deposit 自身技能也先定位，再按原规则结算", () => {
  const rattler = coreQuestSources.catalog.monsters.find((c) => c.id === "monster_medium:p053")!;
  const card = {
    ...rattler,
    stanceGroups: [
      { stances: ["aggressive", "defensive", "ranged", "support"] as const, skill: 1 as const },
    ],
  };
  const state = withBattle(stygianBattle("04", "B"), (b) => ({
    ...b,
    monsters: [card],
    entities: b.entities.map((e) =>
      e.id === "m"
        ? {
            ...e,
            areaId: "A",
            life: card.life,
            wounds: 2,
            monsterCardId: card.id,
          }
        : e,
    ),
    encounter: { ...b.encounter!, turn: { type: "monster", actorId: "m" } },
    warrensExperimentTarget: { round: b.encounter!.round, actorId: "m" },
  }));
  const result = applyCommand(state, { type: "prepareMonsterAction", actorId: "m" });
  expect(result.events.filter((e) => e.type === "commandRefused")).toEqual([]);
  expect(
    result.events
      .filter((e) => e.type === "monsterPositioned" || e.type === "monsterSelfSkillResolved")
      .map(({ type }) => type),
  ).toEqual(["monsterPositioned", "monsterSelfSkillResolved"]);
  expect(result.state.battle!.entities.find(({ id }) => id === "m")).toMatchObject({
    areaId: "G",
    wounds: 0,
  });
});

it("普通 Trash Search 结算疾病并选择六份补给，历史房间版本保留旧行为", () => {
  const state = stygianBattle("03", "C", 1, "standard");
  const { warrensGameplayRules: _, ...legacyDungeon } = state.dungeon!;
  void _;
  const action = { type: "warrensTrashSearch", actorId: "h0" } as const;
  expect(applyCommand({ ...state, dungeon: legacyDungeon }, action).events[0]?.type).toBe(
    "commandRefused",
  );
  let result = applyCommand(state, action);
  expect(result.events.some(({ type }) => type === "diseaseAcquired")).toBe(true);
  for (let i = 0; i < 6; i++) {
    expect(result.pendingChoice).toBeDefined();
    result = applyCommand(result.state, {
      type: "resolveChoice",
      choiceId: result.pendingChoice!.id,
      optionId: "food",
    });
  }
  expect(result.state.battle!.provisions).toHaveLength(6);
  expect(result.state.battle!.encounter?.turn).toMatchObject({ type: "hero", actions: 1 });
});

it("普通 Dumped Shinies 主动入区承受固定伤害，拾取仍可用", () => {
  const state = withBattle(stygianBattle("05", "A", 3, "standard"), (b) => ({
    ...b,
    trinkets: createTrinketPool(normalizedTrinketFileSchema.parse(trinkets).cards, 3),
    loot: createLootState(),
    entities: b.entities.map((e) => (e.id === "h0" ? { ...e, wounds: 0 } : e)),
    provisions: [
      { id: "food-a", face: "food" },
      { id: "food-b", face: "food" },
    ],
  }));
  let result = applyCommand(state, { type: "moveHero", actorId: "h0", path: ["B"] });
  const hero = result.state.battle!.entities.find(({ id }) => id === "h0")!;
  expect(hero.wounds).toBe(3);
  expect(hero.statusStacks?.filter(({ kind }) => kind === "blight")).toMatchObject([
    { remaining: 3 },
  ]);
  result = applyCommand(result.state, { type: "warrensShinies", actorId: "h0" });
  for (const optionId of ["food-a", "food-b", "discard-new"]) {
    expect(result.pendingChoice?.options.map(({ id }) => id)).toContain(optionId);
    result = applyCommand(result.state, {
      type: "resolveChoice",
      choiceId: result.pendingChoice!.id,
      optionId,
    });
  }
  expect(result.state.battle!.provisions).toEqual([]);
  expect(result.state.battle!.loot!.gold).toBe(20);
});

it("新版普通 Infected Weaponry 在攻击参数中加固定伤害，历史追加伤口入口不再重复加", () => {
  const state = withEntityArea(stygianBattle("06", "B", 3, "standard"), "m", "D");
  const wounds = [
    {
      entityId: "h0",
      side: "hero",
      source: "attack",
      effect: { type: "wounds", amounts: [4] },
    },
  ] as const;
  expect(warrensRoomAttackBonus(state, "m")).toBe(3);
  expect(adjustWarrensMonsterSkillHealthEffects(state, "m", wounds)).toBe(wounds);
});

it("Rusted Armory 普通怪物命中时在防护前加伤并额外施加两堆流血，落空时不流血", () => {
  const card = approvedWarrensCombatCard("monster_medium:warrens:p001");
  const state = withBattle(stygianBattle("06", "B", 1, "standard"), (b) => ({
    ...b,
    monsters: [card],
    entities: b.entities.map((e) =>
      e.id === "m"
        ? { ...e, areaId: "D", life: card.life, monsterCardId: card.id }
        : e.id === "h0"
          ? { ...e, protection: true, innateProtection: true, wounds: 0 }
          : e,
    ),
    monsterAction: {
      actorId: "m",
      skillSlot: 1,
      targetId: "h0",
      selectionRoll: null,
      positioned: true,
    },
    encounter: { ...b.encounter!, turn: { type: "monster", actorId: "m" } },
  }));
  const attacks = Array.from({ length: 20 }, (_, seed) =>
    applyCommand(
      { ...state, seed },
      { type: "playMonsterSkill", actorId: "m", skillSlot: 1, targetId: "h0" },
    ),
  );
  for (const outcome of ["hit", "miss"] as const) {
    const result = attacks.find((attack) =>
      attack.events.some(
        (e) => e.type === "monsterSkillResolved" && e.resolution.outcome === outcome,
      ),
    )!;
    expect(result).toBeDefined();
    expect(result.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    const event = result.events.find((e) => e.type === "monsterSkillResolved")!;
    const hero = result.state.battle!.entities.find(({ id }) => id === "h0")!;
    const bleed = hero.statusStacks?.filter(({ kind }) => kind === "bleed") ?? [];
    if (outcome === "hit") {
      expect(event.resolution.damageDealt).toBe(
        Math.ceil((event.resolution.printedAmount! + 3) / 2),
      );
      // 该攻击本身施加一堆，房间再附加两堆。
      expect(bleed.map(({ remaining }) => remaining)).toEqual([2, 2, 2]);
    } else {
      expect(hero.wounds).toBe(0);
      expect(bleed).toHaveLength(0);
    }
  }
});
