import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { listRegisteredBattlePackHooks } from "../../../src/shared/core/pack-hooks";
import { ensurePackHooksRegistered } from "../../../src/shared/core/registry";

const ENGINE_SHARED_ROOT = resolve(import.meta.dirname, "../../../src/shared");

const DECOUPLED_SHARED_FILES = [
  "core/pack-hooks.ts",
  "hamlet/hamlet-actions.ts",
  "hamlet/hamlet-guild.ts",
  "hamlet/hamlet-blacksmith.ts",
  "hamlet/hamlet-nomad.ts",
  "battle/battle-hero-movement.ts",
  "battle/battle-monster-movement.ts",
  "battle/battle-shuffle.ts",
] as const;

describe("shared pack hook registry & decoupling boundary", () => {
  it("registers cove and weald battle hooks deterministically and idempotently", () => {
    ensurePackHooksRegistered();
    ensurePackHooksRegistered(["weald", "cove"]);

    const ids = listRegisteredBattlePackHooks().map((entry) => entry.packId);
    expect(ids).toEqual(["cove", "weald"]);
  });

  it("keeps decoupled shared modules free of direct expansion pack imports", () => {
    const forbidden = /from\s+["'](?:\.\.\/)+(?:weald|cove|warrens)\//;
    for (const relPath of DECOUPLED_SHARED_FILES) {
      const source = readFileSync(resolve(ENGINE_SHARED_ROOT, relPath), "utf8");
      expect(source, `${relPath} must not directly import expansion packs`).not.toMatch(forbidden);
    }
  });
});
