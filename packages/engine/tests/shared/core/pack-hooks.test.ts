import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { listRegisteredBattlePackHooks } from "../../../src/shared/core/pack-hooks";
import { listRegisteredEncounterPackHooks } from "../../../src/shared/core/encounter-pack-hooks";
import { listRegisteredDungeonBattlePackHooks } from "../../../src/shared/core/dungeon-battle-pack-hooks";
import { ensurePackHooksRegistered } from "../../../src/shared/core/registry";

const ENGINE_SHARED_ROOT = resolve(import.meta.dirname, "../../../src/shared");

const DECOUPLED_SHARED_FILES = [
  "core/pack-hooks.ts",
  "core/encounter-pack-hooks.ts",
  "core/dungeon-battle-pack-hooks.ts",
  "dungeon/encounter.ts",
  "dungeon/encounter-casualties.ts",
  "dungeon/encounter-state.ts",
  "dungeon/encounter-round.ts",
  "dungeon/encounter-skills.ts",
  "dungeon/encounter-turn-start.ts",
  "dungeon/encounter-turn-end.ts",
  "battle/battle-monster-summon.ts",
  "battle/battle-skill-flow.ts",
  "dungeon/dungeon-resolution.ts",
  "dungeon/dungeon-battle.ts",
  "hamlet/hamlet-actions.ts",
  "hamlet/hamlet-guild.ts",
  "hamlet/hamlet-blacksmith.ts",
  "hamlet/hamlet-nomad.ts",
  "battle/battle-hero-movement.ts",
  "battle/battle-monster-movement.ts",
  "battle/battle-shuffle.ts",
] as const;

describe("shared pack hook registry & decoupling boundary", () => {
  it("registers cove, weald, and warrens hooks deterministically and idempotently", () => {
    ensurePackHooksRegistered();
    ensurePackHooksRegistered(["weald", "cove", "warrens"]);

    expect(listRegisteredBattlePackHooks().map((entry) => entry.packId)).toEqual([
      "cove",
      "warrens",
      "weald",
    ]);
    expect(listRegisteredEncounterPackHooks().map((entry) => entry.packId)).toEqual([
      "weald",
      "cove",
      "warrens",
    ]);
    expect(listRegisteredDungeonBattlePackHooks().map((entry) => entry.packId)).toEqual([
      "weald",
      "cove",
      "warrens",
    ]);
  });

  it("keeps decoupled shared modules free of direct expansion pack imports", () => {
    const forbidden = /from\s+["'](?:\.\.\/)+(?:weald|cove|warrens)\//;
    for (const relPath of DECOUPLED_SHARED_FILES) {
      const source = readFileSync(resolve(ENGINE_SHARED_ROOT, relPath), "utf8");
      expect(source, `${relPath} must not directly import expansion packs`).not.toMatch(forbidden);
    }
  });
});
