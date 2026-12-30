import { expect, it } from "vitest";
import {
  applyCommand,
  type GameState,
  type ApplyResult,
  type Command,
} from "../../../src/shared/core/command";
import { wealdSuppliesLootFixture, wealdTaskSources } from "../../helpers/weald-task-battle";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { withInventoryOverflow } from "../../../src/shared/core/inventory-overflow";

it("补齐本局和饰品原始状态的容量标记，已经完整时复用原状态", () => {
  const game = createCoreDungeonQuest(0, "quest:p001", "radiant", coreParty, coreQuestSources);
  const enabled = withInventoryOverflow(game);
  expect(withInventoryOverflow(enabled)).toBe(enabled);
  const original: GameState = { ...game, inventoryOverflow: true };
  const current: GameState = {
    ...enabled,
    trinketChoice: {
      generation: 0,
      original,
      command: { type: "rollDungeonProvisions" },
      decisions: [],
      choice: { id: "test", prompt: "", options: [] },
    },
  };
  const updated = withInventoryOverflow(current);
  expect(updated.trinketChoice?.original.dungeon?.inventoryOverflow).toBe(true);
  expect(original.dungeon?.inventoryOverflow).not.toBe(true);
  expect(withInventoryOverflow(updated)).toBe(updated);
});

const ok = (state: GameState, command: Command) => {
  const r = applyCommand(state, command);
  expect(r.events.filter((e) => e.type === "commandRefused")).toEqual([]);
  return r;
};
function chooseFaces(result: ApplyResult) {
  const rolled = [...result.events];
  for (let i = 0; result.pendingChoice && !result.state.inventoryOverflowHold && i < 50; i++) {
    const p = result.pendingChoice;
    result = ok(result.state, {
      type: "resolveChoice",
      choiceId: p.id,
      optionId: p.options[0]!.id,
    });
    rolled.push(...result.events);
  }
  return { result, rolled };
}
it.each([15, 16])(
  "Lost Supplies 已有%s颗仍掷足两次，从新旧补给选弃至16，JSON续接不重领",
  (count) => {
    const initial = wealdSuppliesLootFixture(),
      b = initial.battle!,
      actorId = b.entities[0]!.id;
    const game = {
      ...initial,
      battle: {
        ...b,
        provisions: Array.from({ length: count }, (_, i) => ({
          id: `old:${i}`,
          face: "food" as const,
        })),
      },
    };
    const obtained = chooseFaces(
      ok(game, { type: "interactLoot", actorId, inventoryOverflow: true }),
    );
    let result = obtained.result;
    expect(obtained.rolled.filter((e) => e.type === "provisionRolled")).toHaveLength(2);
    expect(result.state.battle!.provisions).toHaveLength(count + 2);
    expect(result.state.battle!.loot!.placed).toEqual([]);
    expect(result.state.battle!.loot!.claimedIds).toHaveLength(1);
    expect(result.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 1 });
    expect(result.pendingChoice!.options.some((o) => o.id.startsWith("loot-provision:"))).toBe(
      true,
    );
    const held = result.state;
    expect(applyCommand(held, { type: "drawInitiative" }).state).toBe(held);
    const cursor = held.battle!.rngCursor;
    for (let i = 0; result.state.inventoryOverflowHold && i < 4; i++) {
      const p = result.pendingChoice!,
        optionId =
          i === 0
            ? p.options.find((o) => o.id.startsWith("loot-provision:"))!.id
            : p.options[0]!.id;
      const cmd = { type: "resolveChoice" as const, choiceId: p.id, optionId };
      const checkpoint = JSON.parse(JSON.stringify(result.state)) as GameState;
      result = ok(result.state, cmd);
      expect(applyCommand(checkpoint, cmd)).toEqual(result);
    }
    expect(result.state.battle!.provisions).toHaveLength(16);
    expect(result.state.battle!.rngCursor).toBe(cursor);
    expect(result.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 1 });
    expect(game.inventoryOverflow).toBeUndefined();
  },
);
it("最后一个行动拾取，先弃超额再结束英雄回合", () => {
  const game = wealdSuppliesLootFixture(),
    b = game.battle!,
    actorId = b.entities[0]!.id;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") throw new Error("hero fixture");
  let result = chooseFaces(
    ok(
      {
        ...game,
        battle: {
          ...b,
          provisions: Array.from({ length: 16 }, (_, i) => ({ id: `p${i}`, face: "tool" })),
          encounter: { ...b.encounter!, turn: { ...turn, actions: 1 } },
        },
      },
      { type: "interactLoot", actorId, inventoryOverflow: true },
    ),
  ).result;
  expect(result.state.battle!.encounter!.turn).toMatchObject({ type: "hero", actions: 0 });
  for (let i = 0; result.state.inventoryOverflowHold && i < 4; i++) {
    const p = result.pendingChoice!;
    result = ok(result.state, {
      type: "resolveChoice",
      choiceId: p.id,
      optionId: p.options[0]!.id,
    });
  }
  expect(result.state.inventoryOverflowTurn).toBeUndefined();
  expect(result.state.battle!.encounter!.turn.type).toBe("awaitingInitiative");
});
it("非Weald任务奖励骰全部掷完，先选齐Wild再从22颗弃至16", () => {
  let game = createCoreDungeonQuest(0, "quest:p001", "radiant", coreParty, coreQuestSources);
  game = {
    ...game,
    dungeon: {
      ...game.dungeon!,
      nextQuestPartyProvisionDice: 2,
      heroes: game.dungeon!.heroes.map((h, i) =>
        i === 0 ? { ...h, nextQuestProvisionDice: 12 } : h,
      ),
    },
  };
  const obtained = chooseFaces(
    ok(game, { type: "rollDungeonProvisions", inventoryOverflow: true }),
  );
  let result = obtained.result;
  expect(obtained.rolled.filter((e) => e.type === "provisionRolled")).toHaveLength(18);
  expect(result.state.dungeon!.explorationSetup!.provisions).toHaveLength(22);
  expect(result.state.inventoryOverflowHold?.resume.type).toBe("questProvisionFlow");
  for (let i = 0; result.state.inventoryOverflowHold && i < 8; i++) {
    const p = result.pendingChoice!;
    result = ok(result.state, {
      type: "resolveChoice",
      choiceId: p.id,
      optionId: p.options[0]!.id,
    });
  }
  expect(result.state.dungeon!.explorationSetup!.provisions).toHaveLength(16);
  expect(result.state.dungeon!.phase).toBe("ready");
});
it("新标记进入完整初始日志，旧日志不自动改变容量规则", () => {
  const initial = createCoreDungeonQuest(
    0,
    "quest:weald:p010",
    "radiant",
    naturalParty,
    wealdTaskSources,
    true,
    "full",
    ["core", "weald"],
    undefined,
    undefined,
    "tasks-v1",
  );
  const first = { type: "rollDungeonProvisions" as const, inventoryOverflow: true as const };
  const ready = ok(initial, first).state;
  const run = naturalQuest(0, "quest:weald:p010", true, wealdTaskSources, 2, {
    continueFrom: ready,
    exitAfterBattles: 1,
    toxicMushrooms: true,
    wealdUnprepared: true,
    wealdPrecious: true,
    wealdAbyssalPuff: true,
    wealdClearing: true,
    wealdOurs: true,
  });
  const start = {
    seed: 0,
    questId: "quest:weald:p010" as const,
    mode: "radiant" as const,
    party: naturalParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
    contentPacks: ["core" as const, "weald" as const],
    bossEdgeRooms: true,
    stygianRoomRules: "full" as const,
    wealdHigherQuestOffers: "tasks-v1" as const,
  };
  const save = createQuestSave(start, [first, ...run.commands], run.state, wealdTaskSources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), wealdTaskSources).game).toEqual(run.state);
  expect(() =>
    loadQuestSave(
      {
        ...save,
        commands: save.commands.map((c, i) => (i === 0 ? { type: "rollDungeonProvisions" } : c)),
      },
      wealdTaskSources,
    ),
  ).toThrow();
  const old = wealdSuppliesLootFixture();
  const full = {
    ...old,
    battle: {
      ...old.battle!,
      provisions: Array.from({ length: 16 }, (_, i) => ({ id: `old${i}`, face: "tool" as const })),
    },
  };
  expect(
    applyCommand(full, { type: "interactLoot", actorId: old.battle!.entities[0]!.id }).state,
  ).toBe(full);
}, 60000);

it("页面同样的全饰品命令标记下，满池Wild仍进入真实奖励与容量待选", () => {
  const initial = wealdSuppliesLootFixture(),
    b = initial.battle!;
  let result = ok(
    {
      ...initial,
      battle: {
        ...b,
        provisions: Array.from({ length: 15 }, (_, i) => ({ id: `ui:${i}`, face: "food" })),
      },
    },
    {
      type: "interactLoot",
      actorId: b.entities[0]!.id,
      allTrinkets: true,
      inventoryOverflow: true,
    },
  );
  expect(result.state.battle!.pending?.type).toBe("lootReward");
  for (let i = 0; result.state.battle!.pending?.type === "lootReward" && i < 3; i++) {
    const p = result.pendingChoice!;
    result = ok(result.state, {
      type: "resolveChoice",
      choiceId: p.id,
      optionId: "torch",
      allTrinkets: true,
      inventoryOverflow: true,
    });
  }
  expect(result.state.battle!.pending?.type).toBe("inventoryOverflow");
  expect(result.state.battle!.provisions).toHaveLength(17);
  const p = result.pendingChoice!;
  result = ok(result.state, {
    type: "resolveChoice",
    choiceId: p.id,
    optionId: p.options[0]!.id,
    allTrinkets: true,
    inventoryOverflow: true,
  });
  expect(result.state.battle!.provisions).toHaveLength(16);
});

it("超额校验拒绝也原子回滚当前命令的奖励、RNG和行动", () => {
  const initial = wealdSuppliesLootFixture(),
    b = initial.battle!;
  const game = {
    ...initial,
    battle: {
      ...b,
      provisions: Array.from({ length: 16 }, (_, i) => ({
        id: i === 0 ? "loot-provision:0" : `old:${i}`,
        face: "food" as const,
      })),
    },
  };
  let result = ok(game, {
    type: "interactLoot",
    actorId: b.entities[0]!.id,
    inventoryOverflow: true,
  });
  let refused = false;
  for (let i = 0; result.pendingChoice && i < 3; i++) {
    const before = result.state,
      p = result.pendingChoice;
    result = applyCommand(before, { type: "resolveChoice", choiceId: p.id, optionId: "torch" });
    if (result.events.some((e) => e.type === "commandRefused")) {
      expect(result.state).toBe(before);
      refused = true;
      break;
    }
  }
  expect(refused).toBe(true);
});

it("独立战斗沙盒没有地牢状态，普通补给箱满池也先领取后弃", () => {
  const initial = wealdSuppliesLootFixture(),
    { dungeon: _d, ...battleOnly } = initial;
  void _d;
  const b = initial.battle!,
    token = b.loot!.available.find((t) => t.kind === "chooseProvision")!;
  let result = ok(
    {
      ...battleOnly,
      battle: {
        ...b,
        provisions: Array.from({ length: 16 }, (_, i) => ({ id: `battle:${i}`, face: "food" })),
        loot: {
          ...b.loot!,
          available: b.loot!.available.filter((t) => t.id !== token.id),
          placed: [{ ...token, areaId: "a", revealed: false }],
        },
      },
    },
    { type: "interactLoot", actorId: b.entities[0]!.id, inventoryOverflow: true },
  );
  const p = result.pendingChoice!;
  result = ok(result.state, { type: "resolveChoice", choiceId: p.id, optionId: "torch" });
  expect(result.state.dungeon).toBeUndefined();
  expect(result.state.battle!.provisions).toHaveLength(17);
  const overflow = result.pendingChoice!;
  result = ok(result.state, {
    type: "resolveChoice",
    choiceId: overflow.id,
    optionId: overflow.options[0]!.id,
  });
  expect(result.state.battle!.provisions).toHaveLength(16);
});
