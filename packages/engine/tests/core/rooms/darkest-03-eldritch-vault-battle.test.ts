import { expect, it } from "vitest";
import { approvedEldritchVault as tile } from "../../../../data/src/core/tiles/darkest-03-eldritch-vault-room-tile.build";
import rooms from "../../../../data/normalized/corebox/room.json";
import catalog from "../../../../data/normalized/corebox/room_tile_geometry.json";
import { selectRoomTile } from "../../../../data/src/core/tiles/room-tile-selection";
import { coreQuestSources, coreParty } from "../../helpers/core-quest";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createBattleState } from "../../../src/shared/battle/battle";
import type { BattleEntity } from "../../../src/shared/battle/battle";
import { applyCommand } from "../../../src/shared/core/command";
import type { GameState } from "../../../src/shared/core/command";
import { roomTileBattleAreas } from "../../../src/shared/battle/battle-monster-movement";
import { readRoomTile } from "../../../src/shared/core/room-tile-selection";
import { savedCommandSchema } from "../../../../data/src/shared/quest-save";

function vaultFixture(seed = 3): GameState {
  const d = createCoreDungeonQuest(
    seed,
    "quest:p001",
    "radiant",
    coreParty,
    coreQuestSources,
  ).dungeon!;
  const card = coreQuestSources.catalog.monsters.find((c) => c.id === "monster_medium:p001")!;
  const heroes = d.heroes.map((hero, index): BattleEntity => {
    const stat = coreQuestSources.catalog.heroStats.find((s) => s.id === hero.heroStatId)!;
    return {
      id: hero.id,
      side: "hero",
      hero: stat.name,
      heroStatId: stat.id,
      heroLevel: stat.level,
      life: stat.life,
      wounds: 0,
      stress: 0,
      dodge: stat.dodge,
      stance: hero.stance!,
      areaId: index === 0 ? "E" : "A",
      skillIds: hero.skillIds!,
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
  });
  const s = createBattleState(seed, {
    ...coreQuestSources.catalog,
    roomName: tile.name,
    trinkets: coreQuestSources.catalog.trinkets!,
    resolveCards: coreQuestSources.resolveCards,
    skills: coreQuestSources.catalog.skills,
    light: 5,
    provisions: [],
    areas: roomTileBattleAreas(tile),
    entities: [
      ...heroes,
      {
        id: "m",
        side: "monster",
        hero: null,
        life: card.life,
        monsterCardId: card.id,
        wounds: 0,
        areaId: "B",
        stance: "aggressive",
        stanceSlots: 1,
        dodge: card.dodge,
        skillIds: [],
        guard: false,
        dead: false,
        bleed: [],
        blight: [],
      },
    ],
  });
  return {
    ...s,
    dungeon: { ...d, phase: "inBattle" },
    battle: {
      ...s.battle!,
      encounter: {
        round: 1,
        deck: ["monster"],
        actedIds: [],
        turn: { type: "hero", actorId: "hero-0", actions: 2, usedSkillIds: [] },
      },
    },
  };
}

it("R-156：Eldritch Vault 参战闸门与 E 区投影", () => {
  expect(tile.usable).toBe(true);
  expect(
    selectRoomTile(
      rooms.cards.find((c) => c.id === "room:darkest:03"),
      catalog,
    ).status,
  ).toBe("matched");
  expect(readRoomTile(rooms.cards.find((c) => c.id === "room:darkest:03")).status).toBe("matched");
  const areas = roomTileBattleAreas(tile);
  expect(areas.filter((a) => a.eldritchVaultTrinkets).map((a) => a.id)).toEqual(["E"]);
});

it("R-289：花 2 行动抽存活英雄数量张 III 级饰品；择一装备 +2 压力，未选饰品洗回牌堆", () => {
  expect(savedCommandSchema.parse({ type: "eldritchVault", actorId: "hero-0" })).toEqual({
    type: "eldritchVault",
    actorId: "hero-0",
  });
  const opened = applyCommand(vaultFixture(), { type: "eldritchVault", actorId: "hero-0" });
  expect(opened.pendingChoice).toBeDefined();
  expect(opened.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 0 });
  expect(opened.state.battle!.eldritchVaultReward).toBe(true);
  expect(opened.state.battle!.eldritchVaultOffer?.cardIds).toHaveLength(4);
  const drawnIds = opened.state.battle!.eldritchVaultOffer!.cardIds;

  const equipOpt = opened.pendingChoice!.options.find((o) => o.id.startsWith("equip:"))!;
  const chosenCardId = equipOpt.id.slice("equip:".length);
  const equip = applyCommand(opened.state, {
    type: "resolveChoice",
    choiceId: opened.pendingChoice!.id,
    optionId: equipOpt.id,
  });
  expect(equip.events.some((e) => e.type === "commandRefused")).toBe(false);
  const hero = equip.state.battle!.entities.find((e) => e.id === "hero-0")!;
  expect(hero.stress).toBe(2);
  expect(equip.state.battle!.pending).toBeNull();
  expect(equip.state.battle).not.toHaveProperty("eldritchVaultOffer");
  expect(equip.state.battle).not.toHaveProperty("eldritchVaultReward");
  // 所选饰品已装备在 hero-0，其余 3 张未选饰品洗回 III 级牌堆，不在弃牌堆
  expect(equip.state.battle!.trinkets!.held).toContainEqual({
    cardId: chosenCardId,
    heroId: "hero-0",
    face: "upright",
  });
  const level3 = equip.state.battle!.trinkets!.inactive!.find((p) => p.level === 3)!;
  expect(level3.discard).toEqual([]);
  expect(level3.deck).toHaveLength(11);
  for (const unselected of drawnIds.filter((id) => id !== chosenCardId)) {
    expect(level3.deck).toContain(unselected);
  }
});

it("R-289：一张也不选时不加压力，全部抽出的 III 级饰品洗回牌堆", () => {
  const opened = applyCommand(vaultFixture(), { type: "eldritchVault", actorId: "hero-0" });
  const drawnIds = opened.state.battle!.eldritchVaultOffer!.cardIds;
  expect(drawnIds).toHaveLength(4);
  const skipped = applyCommand(opened.state, {
    type: "resolveChoice",
    choiceId: opened.pendingChoice!.id,
    optionId: "skip",
  });
  expect(skipped.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(skipped.state.battle!.entities.find((e) => e.id === "hero-0")!.stress).toBe(0);
  expect(skipped.state.battle!.trinkets!.held).toEqual([]);
  const level3 = skipped.state.battle!.trinkets!.inactive!.find((p) => p.level === 3)!;
  expect(level3.discard).toEqual([]);
  expect(level3.deck).toHaveLength(12);
  for (const id of drawnIds) expect(level3.deck).toContain(id);
  expect(skipped.state.battle!.pending).toBeNull();
});

it("R-289：槽位已满时可替换原装备（+2 压力，原饰品进弃牌，未选饰品洗回牌堆）", () => {
  const base = vaultFixture();
  const heldCardId = base.battle!.trinkets!.cards.find(
    (c) => c.level === 1 && !c.verification.unverified,
  )!.id;
  const fullHeroState: GameState = {
    ...base,
    battle: {
      ...base.battle!,
      trinkets: {
        ...base.battle!.trinkets!,
        held: [{ cardId: heldCardId, heroId: "hero-0", face: "upright" }],
      },
    },
  };
  const opened = applyCommand(fullHeroState, { type: "eldritchVault", actorId: "hero-0" });
  const replaceOpt = opened.pendingChoice!.options.find((o) => o.id.startsWith("replace:"))!;
  expect(replaceOpt).toBeDefined();
  const replaced = applyCommand(opened.state, {
    type: "resolveChoice",
    choiceId: opened.pendingChoice!.id,
    optionId: replaceOpt.id,
  });
  expect(replaced.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(replaced.state.battle!.entities.find((e) => e.id === "hero-0")!.stress).toBe(2);
  expect(replaced.state.battle!.trinkets!.discard).toContain(heldCardId);
  expect(replaced.state.battle!.trinkets!.held).toHaveLength(1);
  expect(replaced.state.battle!.trinkets!.held[0]!.cardId).not.toBe(heldCardId);
});

it.each([false, true])("Stygian 秘库预付压力，装备时使用者阵亡 %s", (dies) => {
  const s = vaultFixture();
  const b = s.battle!;
  const state = {
    ...s,
    battle: {
      ...b,
      entities: b.entities.map((e) =>
        dies && e.id === "hero-0"
          ? {
              ...e,
              stress: 4,
              resolveTested: true,
              resolveCardId: coreQuestSources.resolveCards[0]!.id,
            }
          : e,
      ),
      areas: b.areas.map((a) =>
        a.eldritchVaultTrinkets ? { ...a, eldritchVaultPayBeforeDraw: true as const } : a,
      ),
    },
  };
  let result = applyCommand(state, { type: "eldritchVault", actorId: "hero-0" });
  const actor = () => result.state.battle!.entities.find((e) => e.id === "hero-0")!;
  expect(actor().stress).toBe(dies ? 8 : 4);
  expect(result.state.battle!.encounter!.turn).toMatchObject({ actions: 0 });
  const choice = result.state.battle!.pending!.choice;
  const optId = dies ? choice.options.find((o) => o.id.startsWith("equip:"))!.id : "skip";
  result = applyCommand(result.state, {
    type: "resolveChoice",
    choiceId: choice.id,
    optionId: optId,
  });
  expect(result.events.find((event) => event.type === "commandRefused")).toBeUndefined();
  const death = result.state.dungeon!.deathTrinketChoice;
  if (death) {
    result = applyCommand(result.state, {
      type: "resolveChoice",
      choiceId: death.id,
      optionId: "discard",
    });
    expect(result.events.find((event) => event.type === "commandRefused")).toBeUndefined();
  }
  expect(actor().dead).toBe(dies);
  if (!dies) expect(actor().stress).toBe(4);
  expect(result.state.battle!.pending).toBeNull();
});
