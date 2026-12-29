import { questDistributionById } from "../../../../data/src/shared/quests/basic-quests";
import { expect, it } from "vitest";
import { questMapP001 as layout } from "../../../../data/tests/helpers/quest-map-p001";
import {
  applyCommand,
  type Command,
  type GameEvent,
  type GameState,
} from "../../../src/shared/core/command";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import {
  isQuestProvisionId,
  QUEST_PROVISION_PREFIX,
} from "../../../src/shared/quest/quest-provisions";
const purify = questDistributionById("quest:p010");

const heroes = (["aggressive", "defensive", "ranged", "support"] as const).map((stance, i) => ({
  id: `h${i}`,
  stance,
  stress: 0,
}));

function embark(seed = 1, bonus = 0): GameState {
  const s = createDungeonSandbox(
    seed,
    layout,
    purify,
    "standard",
    "S",
    heroes,
    [],
    { dungeonLevel: 2, light: 5, provisions: [] },
    undefined,
    undefined,
    undefined,
    undefined,
    true,
  );
  return bonus
    ? {
        ...s,
        dungeon: {
          ...s.dungeon!,
          heroes: s.dungeon!.heroes.map((hero, index) =>
            index === 0 ? { ...hero, nextQuestProvisionDice: bonus } : hero,
          ),
        },
      }
    : s;
}

function resolveAllChoices(result: { state: GameState; events: readonly GameEvent[] }): {
  state: GameState;
  events: readonly GameEvent[];
} {
  let current = result;
  while (current.state.dungeon!.pending) {
    const pending = current.state.dungeon!.pending;
    const command: Command = {
      type: "resolveChoice",
      choiceId: pending.id,
      optionId: pending.id.startsWith("dungeon-provision-discard:")
        ? pending.options[0]!.id
        : "torch",
    };
    const next = applyCommand(current.state, command);
    current = { state: next.state, events: [...current.events, ...next.events] };
  }
  return current;
}

it("Purify the Fountains 开局携带 3 个不可丢弃的任务药水", () => {
  const rolled = resolveAllChoices(applyCommand(embark(), { type: "rollDungeonProvisions" })).state;
  const provisions = rolled.dungeon!.explorationSetup!.provisions;
  const questProvision = provisions.filter((provision) => isQuestProvisionId(provision.id));
  expect(questProvision).toHaveLength(3);
  expect(questProvision.every((provision) => provision.face === "potion")).toBe(true);
  expect(provisions).toHaveLength(11);
  expect(rolled.dungeon!.phase).toBe("ready");
});

it("补给池已满 16 时先拿任务药水，再丢弃既有超出部分（任务药水保留）", () => {
  const rolled = resolveAllChoices(applyCommand(embark(1, 8), { type: "rollDungeonProvisions" }));
  const provisions = rolled.state.dungeon!.explorationSetup!.provisions;
  expect(provisions).toHaveLength(16);
  expect(provisions.filter((provision) => isQuestProvisionId(provision.id))).toHaveLength(3);
  expect(
    rolled.events.some(
      (event) =>
        event.type === "dungeonUpdated" &&
        event.message.includes("任务补给") &&
        event.message.includes("丢弃"),
    ),
  ).toBe(true);
});

function objectiveState(seed = 3): GameState {
  const s = createDungeonSandbox(
    seed,
    layout,
    purify,
    "standard",
    "D",
    heroes,
    [],
    { dungeonLevel: 2, light: 5, provisions: [] },
    undefined,
    undefined,
    undefined,
    undefined,
    false,
  );
  return {
    ...s,
    dungeon: {
      ...s.dungeon!,
      phase: "awaitingRoom",
      position: "D",
      rooms: s.dungeon!.rooms.map((room) =>
        room.id === "D" ? { ...room, kind: "objective", revealed: true } : room,
      ),
      roomResolution: {
        kind: "objective",
        roomId: "D",
        dungeonLevel: 2,
        resolvedHeroIds: [],
        actionsRemaining: 2,
        completed: false,
      },
      explorationSetup: {
        ...s.dungeon!.explorationSetup!,
        provisions: [0, 1, 2].map((index) => ({
          id: `${QUEST_PROVISION_PREFIX}potion:${index}`,
          face: "potion" as const,
        })),
      },
      pending: {
        id: "dungeon-objective-recover:1",
        prompt: "净化喷泉：选择英雄",
        options: heroes.map((hero) => ({ id: hero.id, label: hero.id })),
      },
    },
  };
}

it("净化消耗 1 个任务药水 + 2 行动，任务房仅在完成后清理", () => {
  const state = objectiveState();
  const firstCommand: Command = {
    type: "resolveChoice",
    choiceId: state.dungeon!.pending!.id,
    optionId: "h0",
  };
  const first = applyCommand(state, firstCommand);
  expect(first.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(
    first.state.dungeon!.explorationSetup!.provisions.filter((provision) =>
      isQuestProvisionId(provision.id),
    ),
  ).toHaveLength(2);
  expect(first.state.dungeon!.roomResolution!.actionsRemaining).toBe(1);
  expect(first.state.dungeon!.rooms.find((room) => room.id === "D")!.cleared).toBeUndefined();
  const second = applyCommand(first.state, {
    type: "resolveChoice",
    choiceId: first.state.dungeon!.pending!.id,
    optionId: "h1",
  });
  expect(second.state.dungeon!.roomResolution!.completed).toBe(true);
  expect(second.state.dungeon!.rooms.find((room) => room.id === "D")!.cleared).toBe(true);
  expect(
    second.state.dungeon!.explorationSetup!.provisions.filter((provision) =>
      isQuestProvisionId(provision.id),
    ),
  ).toHaveLength(2);
});

it("任务药水不能作普通药水使用", () => {
  const rolled = resolveAllChoices(applyCommand(embark(), { type: "rollDungeonProvisions" })).state;
  const questProvision = rolled.dungeon!.explorationSetup!.provisions.find((provision) =>
    isQuestProvisionId(provision.id),
  )!;
  const result = applyCommand(rolled, {
    type: "useProvision",
    targetId: "h0",
    provisionId: questProvision.id,
    effect: "reduceStress",
  });
  expect(result.state).toBe(rolled);
  expect(result.events[0]!.type).toBe("commandRefused");
  expect((result.events[0] as { message?: string }).message).toContain("任务药水只用于净化喷泉");
});

it("没有任务药水时净化被拒绝且状态不变", () => {
  const state = objectiveState();
  const without = {
    ...state,
    dungeon: {
      ...state.dungeon!,
      explorationSetup: { ...state.dungeon!.explorationSetup!, provisions: [] },
    },
  };
  const result = applyCommand(without, {
    type: "resolveChoice",
    choiceId: without.dungeon!.pending!.id,
    optionId: "h0",
  });
  expect(result.state).toBe(without);
  expect(result.events[0]!.type).toBe("commandRefused");
});

it("补给池满 16 时由玩家选择丢弃既有补给，任务药水不可丢弃", () => {
  let result = applyCommand(embark(1, 8), { type: "rollDungeonProvisions" });
  for (let guard = 0; guard < 20; guard++) {
    const pending = result.state.dungeon!.pending;
    if (!pending || pending.id.startsWith("dungeon-provision-discard:")) break;
    result = applyCommand(result.state, {
      type: "resolveChoice",
      choiceId: pending.id,
      optionId: "torch",
    });
  }
  const pending = result.state.dungeon!.pending!;
  expect(pending.id.startsWith("dungeon-provision-discard:")).toBe(true);
  expect(pending.options.length).toBeGreaterThan(0);
  expect(pending.options.every((option) => !option.id.startsWith(QUEST_PROVISION_PREFIX))).toBe(
    true,
  );
  const before = result.state.dungeon!.explorationSetup!.provisions.length;
  const after = applyCommand(result.state, {
    type: "resolveChoice",
    choiceId: pending.id,
    optionId: pending.options[0]!.id,
  });
  expect(after.events.some((event) => event.type === "commandRefused")).toBe(false);
  expect(after.state.dungeon!.explorationSetup!.provisions.length).toBe(before - 1);
});

it("旧版已耗尽任务药水时可放弃本次净化，不消费普通药水，不清房或补发奖励", () => {
  const { dungeon, ...rest } = objectiveState();
  const provisions = [{ id: "ordinary", face: "potion" as const }];
  const state = {
    ...rest,
    dungeon: {
      ...dungeon!,
      pending: null,
      explorationSetup: { ...dungeon!.explorationSetup!, provisions },
    },
  };
  const blocked = applyCommand(state, { type: "resolveDungeonRoom" });
  const choice = blocked.pendingChoice!;
  expect(choice.options.map((o) => o.id)).toEqual(["leave-unpurified"]);
  const skip = {
    type: "resolveChoice" as const,
    choiceId: choice.id,
    optionId: "leave-unpurified",
  };
  expect(applyCommand(blocked.state, { ...skip, optionId: "h0" }).state).toBe(blocked.state);
  const back = applyCommand(blocked.state, skip).state;
  expect(back.dungeon!.phase).toBe("ready");
  expect(back.dungeon!.rooms).toEqual(dungeon!.rooms);
  expect(back.dungeon!.explorationSetup!.provisions).toEqual(provisions);
  expect(back.dungeon!.cursor).toBe(dungeon!.cursor);
  expect(back.dungeon!.roomResolution).toBeUndefined();
  expect(applyCommand(back, skip).state).toBe(back);
  expect(
    applyCommand(back, { type: "leaveDungeon" }).pendingChoice?.options.map((o) => o.id),
  ).toContain("agree");
});
it("最后一瓶已在第一个行动支付，第二个行动仍可完成净化，不能放弃", () => {
  const state = objectiveState(),
    d = state.dungeon!;
  const one = {
    ...state,
    dungeon: {
      ...d,
      explorationSetup: {
        ...d.explorationSetup!,
        provisions: d.explorationSetup!.provisions.slice(0, 1),
      },
    },
  };
  const pick = { type: "resolveChoice" as const, choiceId: d.pending!.id, optionId: "h0" };
  expect(applyCommand(one, { ...pick, optionId: "leave-unpurified" }).state).toBe(one);
  const paid = applyCommand(one, pick);
  expect(paid.state.dungeon!.explorationSetup!.provisions).toHaveLength(0);
  const done = applyCommand(paid.state, { ...pick, choiceId: paid.pendingChoice!.id });
  expect(done.state.dungeon!.rooms.find((r) => r.id === d.position)?.cleared).toBe(true);
});
