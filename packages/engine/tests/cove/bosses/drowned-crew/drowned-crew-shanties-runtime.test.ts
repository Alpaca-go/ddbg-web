import { describe, expect, it } from "vitest";
import {
  createBattleState,
  type BattleEntity,
  type BattleState,
} from "../../../../src/shared/battle/battle";
import type { GameState } from "../../../../src/shared/core/command";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";
import { DROWNED_CREW_II_SCRIPT_ID } from "../../../../src/cove/bosses/drowned-crew/drowned-crew-higher-content";
import {
  applyDrownedCrewShantiesOnBattleStart,
  applyDrownedCrewShantiesOnMonsterSpawn,
} from "../../../../src/cove/bosses/drowned-crew/drowned-crew-shanties-runtime";

const card: MonsterCardView = {
  id: "shanties-monster",
  life: 9,
  type_position_tags: ["Eldritch"],
  skills: [],
  verification: { unverified: false },
  resistances: [],
  immunities: [],
};

function monster(id: string, stance: NonNullable<BattleEntity["stance"]>, life = card.life) {
  return {
    id,
    side: "monster",
    hero: null,
    monsterCardId: life === card.life ? card.id : "lower-life-monster",
    life,
    dodge: 0,
    areaId: "a",
    stance,
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  } satisfies BattleEntity;
}

function hauntedShantiesBattle(
  entities: BattleEntity[],
  coveShanties: NonNullable<BattleState["coveShanties"]>,
): GameState {
  const state = createBattleState(7, {
    entities,
    monsters: [card, { ...card, id: "lower-life-monster", life: 4 }],
    areas: [{ id: "a", elevation: "normal", adjacent: [] }],
    light: 5,
    skills: [],
  });
  const dungeon = {
    phase: "inBattle",
    bossExpeditionRegion: "cove",
    contentPacks: ["core", "cove"],
    activeBossThreatScriptId: DROWNED_CREW_II_SCRIPT_ID,
  } as unknown as NonNullable<GameState["dungeon"]>;
  return {
    ...state,
    dungeon,
    battle: {
      ...state.battle!,
      coveShanties,
      encounter: { round: 1, deck: [], actedIds: [], turn: { type: "awaitingInitiative" } },
    },
  };
}

describe("Haunted Shanties 同生命值结算（Q-196）", () => {
  const rear = monster("rear", "support");
  const front = { ...monster("front", "defensive"), wounds: 3 };
  const lowerLife = monster("lower-life", "aggressive", 4);

  it("初始部署先比较卡面 Life，并列时给姿态最靠前者 Guard 3t", () => {
    const result = applyDrownedCrewShantiesOnBattleStart(
      hauntedShantiesBattle([rear, front, lowerLife], "stance-tie"),
    );
    const guarded = result.state.battle!.entities.filter((entity) => entity.guard);
    expect(guarded.map((entity) => entity.id)).toEqual([front.id]);
    expect(guarded[0]?.statusStacks).toEqual([
      expect.objectContaining({ kind: "guard", remaining: 3 }),
    ]);
  });

  it("同批生成并列时，只比较新怪物的位置", () => {
    const alreadyPresent = monster("already-present", "aggressive");
    const before = hauntedShantiesBattle([alreadyPresent], "stance-tie");
    const after = hauntedShantiesBattle([rear, alreadyPresent, front], "stance-tie");
    const result = applyDrownedCrewShantiesOnMonsterSpawn(before, { state: after, events: [] });
    expect(result.state.battle!.entities.filter((entity) => entity.guard).map((e) => e.id)).toEqual(
      [front.id],
    );
  });

  it("旧开战命令继续回放原有并列结果", () => {
    const state = hauntedShantiesBattle([rear, front], true);
    const result = applyDrownedCrewShantiesOnBattleStart(state);
    expect(result.state).toBe(state);
    expect(result.events).toEqual([
      { type: "dungeonUpdated", message: "Haunted Shanties：最高 Life 并列，Guard 分配待 Q-196" },
    ]);
  });
});
