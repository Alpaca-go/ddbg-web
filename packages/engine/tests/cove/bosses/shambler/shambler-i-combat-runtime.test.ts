import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
  SHAMBLER_I_SCRIPT_ID,
  SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
  ensureShamblerIBossScriptRegistered,
} from "../../../../src/cove/bosses/shambler/shambler-i";
import {
  applyShamblerBattleStart,
  readShamblerBattleStartTentaclePlan,
} from "../../../../src/cove/bosses/shambler/shambler-i-combat-runtime";
import {
  clearBossScriptsForTest,
  FACE_THE_THREAT_QUEST_ID,
  getBossScript,
} from "../../../../src/core/bosses/index";
import type { GameState } from "../../../../src/shared/core/command";
import type { BattleEntity } from "../../../../src/shared/battle/battle";
import type { MonsterCardView } from "../../../../src/shared/core/monster-skill";

function loadShamblerCatalog(): { shambler: MonsterCardView; tentacle: MonsterCardView } {
  const raw = JSON.parse(
    readFileSync(
      new URL("../../../../../data/normalized/extension/cove/shambler_i.json", import.meta.url),
      "utf8",
    ),
  );
  const shamblerFace = raw.faces[0];
  const tentacleFace = raw.faces[1];
  return {
    shambler: {
      id: shamblerFace.rawId,
      life: shamblerFace.life,
      speed: shamblerFace.speed,
      dodge: shamblerFace.dodge,
      verification: { unverified: false },
      skills: [],
      type_position_tags: ["Eldritch", "Large"],
    } as MonsterCardView,
    tentacle: {
      id: tentacleFace.rawId,
      life: tentacleFace.life,
      speed: tentacleFace.speed,
      dodge: tentacleFace.dodge,
      verification: { unverified: false },
      skills: [],
      type_position_tags: ["Eldritch", "Small"],
    } as MonsterCardView,
  };
}

function shamblerBattle(light = 4): GameState {
  const { shambler, tentacle } = loadShamblerCatalog();
  const heroes: BattleEntity[] = [
    {
      id: "h0",
      side: "hero",
      hero: "CRUSADER",
      areaId: "B",
      stance: "aggressive",
      stanceSlots: 1,
      wounds: 0,
      stress: 0,
      dodge: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    },
    {
      id: "h1",
      side: "hero",
      hero: "HIGHWAYMAN",
      areaId: "B",
      stance: "defensive",
      stanceSlots: 1,
      wounds: 0,
      stress: 0,
      dodge: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    },
  ];
  return {
    seed: 1,
    notes: [],
    battle: {
      skills: [],
      areas: [
        { id: "A", capacity: 4, elevation: "normal", adjacent: ["B"] },
        { id: "B", capacity: 4, elevation: "normal", adjacent: ["A"] },
      ],
      entities: [
        {
          id: "monster:shambler",
          side: "monster",
          hero: null,
          monsterCardId: SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
          life: shambler.life,
          dodge: shambler.dodge ?? 0,
          areaId: "A",
          stance: "aggressive",
          stanceSlots: 2,
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
        ...heroes,
      ],
      monsters: [shambler, tentacle],
      light,
      choiceCursor: 0,
      rngCursor: 0,
      encounter: { round: 0, deck: [], actedIds: [], turn: { type: "awaitingInitiative" } },
    },
    dungeon: {
      phase: "inBattle",
      questDistribution: { questId: FACE_THE_THREAT_QUEST_ID, campaignLevel: 1 },
      activeBossThreatScriptId: SHAMBLER_I_SCRIPT_ID,
      contentPacks: ["cove"],
      heroes: [{ id: "h0", dead: false, stress: 0 }],
    } as unknown as GameState["dungeon"],
  } as unknown as GameState;
}

describe("Shambler I 开战运行时", () => {
  beforeEach(() => {
    clearBossScriptsForTest();
    ensureShamblerIBossScriptRegistered();
  });

  it("battleStartTentacle 计划可读", () => {
    const script = getBossScript(SHAMBLER_I_SCRIPT_ID)!;
    expect(readShamblerBattleStartTentaclePlan(script)?.summonMonsterCardId).toBe(
      SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
    );
  });

  it("applyShamblerBattleStart：light=0 且写入至多 2 条触手", () => {
    const applied = applyShamblerBattleStart(shamblerBattle(4));
    expect(applied.state.battle!.light).toBe(0);
    const tentacles = applied.state.battle!.entities.filter(
      (e) => e.monsterCardId === SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
    );
    expect(tentacles.length).toBeGreaterThanOrEqual(1);
    expect(tentacles.length).toBeLessThanOrEqual(2);
  });
});
