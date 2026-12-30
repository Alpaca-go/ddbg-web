import { expect, it, vi } from "vitest";

it("先查询地图与战利品，再按兽窟、海湾、荒野载入，混合战役仍按既定顺序执行", async () => {
  vi.resetModules();
  const { distance } = await import("../../../src/shared/battle/battle");
  const { createLootState } = await import("../../../src/shared/trinkets/loot");
  const { listRegisteredBattlePackHooks } = await import("../../../src/shared/core/pack-hooks");
  const { listRegisteredEncounterPackHooks } =
    await import("../../../src/shared/core/encounter-pack-hooks");
  const { listRegisteredDungeonBattlePackHooks } =
    await import("../../../src/shared/core/dungeon-battle-pack-hooks");
  expect(
    distance(
      [
        { id: "a", elevation: "normal", adjacent: ["b"] },
        { id: "b", elevation: "normal", adjacent: ["a"] },
      ],
      "a",
      "b",
    ),
  ).toBe(1);
  expect(createLootState().available).toHaveLength(10);
  expect(listRegisteredEncounterPackHooks()).toEqual([]);
  const { ensurePackHooksRegistered } = await import("../../../src/shared/core/registry");
  ensurePackHooksRegistered(["core", "warrens"]);
  expect(listRegisteredEncounterPackHooks().map((p) => p.packId)).toEqual(["warrens"]);
  ensurePackHooksRegistered(["core", "cove"]);
  expect(listRegisteredDungeonBattlePackHooks().map((p) => p.packId)).toEqual(["cove", "warrens"]);
  const { applyCommand, createInitialState } = await import("../../../src/shared/core/command");
  expect(
    applyCommand(createInitialState(1), { type: "ping", message: "ready" }).events[0]?.type,
  ).toBe("pong");
  ensurePackHooksRegistered(["core", "weald", "warrens", "cove"]);
  expect(listRegisteredBattlePackHooks().map((p) => p.packId)).toEqual([
    "cove",
    "warrens",
    "weald",
  ]);
  expect(listRegisteredEncounterPackHooks().map((p) => p.packId)).toEqual([
    "weald",
    "cove",
    "warrens",
  ]);
  expect(listRegisteredDungeonBattlePackHooks().map((p) => p.packId)).toEqual([
    "weald",
    "cove",
    "warrens",
  ]);
});

it("先独立读取遭遇再进入命令流程，装配不依赖命令模块的加载副作用", async () => {
  vi.resetModules();
  const { listRegisteredEncounterPackHooks } =
    await import("../../../src/shared/core/encounter-pack-hooks");
  const { readInitiativeActor } = await import("../../../src/shared/dungeon/encounter");
  expect(listRegisteredEncounterPackHooks()).toEqual([]);
  const state = { seed: 7, notes: [] };
  expect(readInitiativeActor(state, "hero")).toBeUndefined();
  const ids = () => listRegisteredEncounterPackHooks().map((hook) => hook.packId);
  expect(ids()).toEqual(["weald", "cove", "warrens"]);
  await import("../../../src/shared/core/command");
  expect(ids()).toEqual(["weald", "cove", "warrens"]);
  expect(state).toEqual({ seed: 7, notes: [] });
});
