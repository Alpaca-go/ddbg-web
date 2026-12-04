import { describe, expect, it, beforeAll } from "vitest";
import statsFile from "../../../../../data/normalized/corebox/hero_stat.json";
import skillsFile from "../../../../../data/normalized/corebox/hero_skill.json";
import resolveFile from "../../../../../data/normalized/corebox/virtue_affliction.json";
import { normalizedHeroStatFileSchema } from "../../../../../data/src/core/heroes/hero-stat";
import {
  applyCommand,
  createBattleState,
  type BattleEntity,
  type BattleSetup,
  type HeroSkillCardView,
} from "../../../../src/index";
import type { GameState } from "../../../../src/shared/core/command";
import type { DungeonState } from "../../../../src/shared/dungeon/dungeon";
import type { ResolveCard } from "../../../../src/shared/core/pressure";
import {
  COVE_GEOMETRY_VERIFIED_TILES,
  findCoveRoomTileGeometry,
} from "../../../../src/cove/rooms/room-tile-catalog";
import { coveRoomTileBattleAreas } from "../../../../src/cove/mechanics";
import {
  assertShamblerAltarGeometry,
  shamblerAltarSectionIds,
} from "../../../../src/cove/bosses/shambler/shambler-altar-geometry";
import {
  ensureShamblerIBossScriptRegistered,
  SHAMBLER_I_SCRIPT_ID,
} from "../../../../src/cove/bosses/shambler/shambler-i";

const tileEleven = findCoveRoomTileGeometry("room_tile:cove:11")!;
const crusaderStat = normalizedHeroStatFileSchema
  .parse(statsFile)
  .cards.find((c) => c.name === "CRUSADER" && c.level === 1 && c.face === "front")!;
const skillCards = (skillsFile as { cards: HeroSkillCardView[] }).cards;
const smite = skillCards.find((c) => c.id === "hero_skill:core:h01:p001")!;

function altarBattle(heroArea: "C" | "I" | "J", light = 2): GameState {
  const areas = coveRoomTileBattleAreas(tileEleven, { coveMechanics: true });
  expect(areas.find((a) => a.id === "C")?.shamblerAltar).toBe(true);
  expect(areas.find((a) => a.id === "I")?.shamblerAltar).toBe(true);

  const hero: BattleEntity = {
    id: "h0",
    side: "hero",
    hero: "CRUSADER",
    heroStatId: crusaderStat.id,
    heroLevel: 1,
    life: crusaderStat.life,
    wounds: 0,
    stress: 0,
    areaId: heroArea,
    stance: "aggressive",
    skillIds: [smite.id],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
    dodge: crusaderStat.dodge,
  };
  const monster: BattleEntity = {
    id: "m0",
    side: "monster",
    hero: null,
    areaId: "G",
    stance: "aggressive",
    stanceSlots: 1,
    monsterCardId: "fixture-shambler",
    life: 10,
    wounds: 0,
    dodge: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const setup: BattleSetup = {
    areas,
    skills: [smite],
    light,
    resolveCards: resolveFile.cards as ResolveCard[],
    coveMechanics: true,
    heroStats: [
      {
        id: crusaderStat.id,
        name: crusaderStat.name,
        life: crusaderStat.life,
        speed: 2,
        attributesVerified: true as const,
        level: 1,
      },
    ],
    entities: [hero, monster],
    monsters: [
      {
        id: "fixture-shambler",
        life: 10,
        verification: { unverified: false },
        skills: [],
        stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
      },
    ],
  };
  const base = createBattleState(42, setup);
  return {
    ...base,
    battle: {
      ...base.battle!,
      light,
      encounter: {
        round: 1,
        deck: ["hero"],
        actedIds: [],
        turn: { type: "hero", actorId: "h0", actions: 2, usedSkillIds: [], mustMove: false },
      },
    },
    dungeon: {
      phase: "inBattle",
      contentPacks: ["core", "cove"],
      position: "room:cove:11",
      roomCards: {
        cards: [],
        deck: null,
        active: {
          roomId: "room:cove:11",
          cardId: "room:cove:11",
          tileId: "room_tile:cove:11",
          blockedReason: "",
        },
      },
      heroes: [{ id: "h0", dead: false }],
      activeBossThreatScriptId: SHAMBLER_I_SCRIPT_ID,
    } as unknown as DungeonState,
  };
}

describe("Shambler 祭坛 × room_tile:cove:11 几何", () => {
  beforeAll(() => {
    ensureShamblerIBossScriptRegistered();
  });

  it("已签几何绿区与数据 C/I 一致", () => {
    expect(shamblerAltarSectionIds(tileEleven)).toEqual(["C", "I"]);
    expect(assertShamblerAltarGeometry()).toBeNull();
  });

  it("战斗内站立 C/I、花费 1 行动：Torch +1", () => {
    const applied = applyCommand(altarBattle("C", 2), {
      type: "useShamblersAltar",
      actorId: "h0",
      tileSection: "C",
    });
    expect(applied.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(applied.state.battle!.light).toBe(3);
    expect(applied.state.battle!.encounter!.turn).toMatchObject({
      type: "hero",
      actions: 1,
    });
  });

  it("未站在祭坛区或未匹配板块时拒绝", () => {
    const wrongArea = applyCommand(altarBattle("J"), {
      type: "useShamblersAltar",
      actorId: "h0",
      tileSection: "C",
    });
    expect(wrongArea.events[0]).toMatchObject({ type: "commandRefused" });

    const { battle: _battle, ...outside } = altarBattle("C");
    void _battle;
    const noBattle = applyCommand(outside, {
      type: "useShamblersAltar",
      actorId: "h0",
      tileSection: "I",
    });
    expect(noBattle.events[0]?.type).toBe("commandRefused");
    expect((noBattle.events[0] as { message: string }).message).toContain("待确认");
  });

  it("01–12 纳入 COVE_GEOMETRY_VERIFIED_TILES", () => {
    expect(COVE_GEOMETRY_VERIFIED_TILES.map((t) => t.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });
});
