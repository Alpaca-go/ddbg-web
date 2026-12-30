import { expect, it } from "vitest";
import { runPackAfterMonsterSummon } from "../../../../src/shared/core/pack-hooks";
import { ensurePackHooksRegistered } from "../../../../src/shared/core/registry";
import {
  canVvulfSummonBrigand,
  vvulfIContent,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import type { GameState } from "../../../../src/shared/core/command";
import type { DungeonState } from "../../../../src/shared/dungeon/dungeon";
import {
  applyVvulfGetThemSummon,
  summonVvulfBrigand,
} from "../../../../src/warrens/bosses/vvulf/vvulf-i-summon";
import {
  applyVvulfBrigandThreat,
  VVULF_I_SCRIPT_ID,
} from "../../../../src/warrens/bosses/vvulf/vvulf-i-threat";
import { hamletUpgradeCost } from "../../../../src/shared/hamlet/hamlet-buildings";
import { coreQuestSources } from "../../../helpers/core-quest";
import { roomEffectFixture } from "../../../helpers/room-effects";

const { fusilierCardId } = vvulfIContent.abilities.getThem;
const brigands = [
  "monster_large:p002",
  "monster_medium:p024",
  "monster_medium:p027",
  "monster_medium:p056",
  "monster_medium:p059",
];
const tiles = ["C", "E", "G"].map((id) => ({
  id,
  capacity: 5,
  elevation: "normal" as const,
  adjacent: ["C", "E", "G"].filter((area) => area !== id),
}));

function setup(): GameState {
  const game = roomEffectFixture(tiles);
  const battle = game.battle!;
  const fusilier = coreQuestSources.catalog.monsters.find(({ id }) => id === fusilierCardId)!;
  return { ...game, battle: { ...battle, monsters: [...battle.monsters!, fusilier] } };
}

it("Get Them! 的 Fusilier 与炸药桶落入目标区，先攻只为 Fusilier 增加", () => {
  const state = setup();
  const { battle } = applyVvulfGetThemSummon({ state, events: [] }, "E", 1).state;
  expect(battle?.vvulfBarrelAreaId).toBe("E");
  expect(battle?.entities.filter(({ monsterCardId }) => monsterCardId === fusilierCardId)).toEqual([
    expect.objectContaining({ areaId: "E", stance: "defensive" }),
  ]);
  expect(battle?.encounter?.deck.length).toBe(state.battle!.encounter!.deck.length + 1);
});

it("Get Them! 无可用姿态时仍放桶，已有桶时继续召唤但保留旧桶", () => {
  const game = setup();
  const battle = game.battle!;
  const boss = battle.entities.find(({ side }) => side === "monster")!;
  const full: GameState = {
    ...game,
    battle: {
      ...battle,
      entities: [
        ...battle.entities,
        { ...boss, id: "defensive", stance: "defensive" },
        { ...boss, id: "ranged", stance: "ranged" },
        { ...boss, id: "support", stance: "support" },
      ],
    },
  };
  const noSummon = applyVvulfGetThemSummon({ state: full, events: [] }, "E", 1).state;
  expect(noSummon.battle?.entities).toEqual(full.battle?.entities);
  expect(noSummon.battle?.rngCursor).toBe(full.battle?.rngCursor);
  expect(noSummon.battle?.vvulfBarrelAreaId).toBe("E");

  const previous: GameState = { ...game, battle: { ...battle, vvulfBarrelAreaId: "C" } };
  const second = applyVvulfGetThemSummon({ state: previous, events: [] }, "E", 1).state;
  expect(second.battle?.vvulfBarrelAreaId).toBe("C");
  expect(
    second.battle?.entities.find(({ monsterCardId }) => monsterCardId === fusilierCardId)?.areaId,
  ).toBe("E");
});

it("Get Them! 目标区无可用容量时仍放桶", () => {
  const game = setup();
  const battle = game.battle!;
  const state: GameState = {
    ...game,
    battle: {
      ...battle,
      areas: battle.areas.map((area) =>
        area.id === "E" ? { ...area, capacity: 1, adjacent: [] } : area,
      ),
    },
  };
  const next = applyVvulfGetThemSummon({ state, events: [] }, "E", 1).state;
  expect(next.battle?.entities).toEqual(state.battle?.entities);
  expect(next.battle?.vvulfBarrelAreaId).toBe("E");
});

it("Vvulf 可召唤同级和低级的核心包 Brigand", () => {
  expect(brigands.map((id) => canVvulfSummonBrigand(id, 1))).toEqual([
    true,
    true,
    true,
    false,
    false,
  ]);
  expect(canVvulfSummonBrigand("monster_medium:p024", 2)).toBe(true);
  expect(brigands.every((id) => canVvulfSummonBrigand(id, 3))).toBe(true);
  expect(canVvulfSummonBrigand("monster_medium:p031", 3)).toBe(false);
  const state = setup();
  expect(summonVvulfBrigand(state, 1, "monster_medium:p056", { entityId: "raider" })).toEqual({
    state,
    events: [],
  });
});

it("Brigand Ambush 接受所有核心包 Brigand，同批只标记一次，并允许跨地点触发", () => {
  const game = setup();
  const dungeon = {
    campaignLevel: 1,
    contentPacks: ["core", "warrens"],
    locationBossThreats: true,
    bossLocationSources: true,
    bossExpeditionRegion: "warrens",
    activeBossThreatScriptId: VVULF_I_SCRIPT_ID,
    imminentThreatDescriptionCardId: vvulfIContent.abilities.descriptionCardId,
    questDistribution: { questId: "quest:p019" },
  } as unknown as DungeonState;
  const state = { ...game, dungeon };
  const result = { state, events: [] };
  expect(applyVvulfBrigandThreat(result, ["monster_medium:p031"])).toBe(result);
  ensurePackHooksRegistered(dungeon.contentPacks);
  expect(runPackAfterMonsterSummon({ state: game, events: [] }, brigands)).toEqual({
    state: game,
    events: [],
  });
  for (const batch of [...brigands.map((id) => [id]), [...brigands, brigands[1]!]]) {
    const marked = applyVvulfBrigandThreat(result, batch);
    expect(runPackAfterMonsterSummon(result, batch)).toEqual(marked);
    for (const hero of marked.state.battle!.entities.filter(({ side }) => side === "hero")) {
      expect(hero.statusStacks?.filter(({ kind }) => kind === "mark")).toEqual([
        expect.objectContaining({ remaining: 1 }),
      ]);
    }
  }
  const elsewhere: GameState = { ...state, dungeon: { ...dungeon, bossExpeditionRegion: "cove" } };
  const markedElsewhere = applyVvulfBrigandThreat({ state: elsewhere, events: [] }, brigands);
  for (const hero of markedElsewhere.state.battle!.entities.filter(({ side }) => side === "hero")) {
    expect(hero.statusStacks?.filter(({ kind }) => kind === "mark")).toEqual([
      expect.objectContaining({ remaining: 1 }),
    ]);
  }
  expect(hamletUpgradeCost("blacksmith", elsewhere.dungeon)).toBe(14);
  expect(
    hamletUpgradeCost("tavern", { ...dungeon, bossCombatThreatCeased: VVULF_I_SCRIPT_ID }),
  ).toBe(20);
});
