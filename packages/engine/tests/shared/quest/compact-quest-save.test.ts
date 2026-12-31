import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { campaignEvents } from "../../../src/shared/battle/battle-log";
import { sha256Hex } from "../../../src/shared/core/sha256";
import {
  canonicalJson,
  computeRuleStateDigest,
  projectRuleStateCore,
} from "../../../src/shared/quest/rule-state-projection";
import {
  createCompactQuestSave,
  prepareCompactQuestSave,
  verifyCompactQuestSave,
  createQuestRecoveryCopy,
  createQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { applyCommand } from "../../../src/shared/core/command";
import type { Command, GameState } from "../../../src/shared/core/command";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

const start: QuestStart = {
  seed: 1,
  questId: "quest:p001",
  mode: "radiant",
  party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
};

const initial = () =>
  createCoreDungeonQuest(start.seed, start.questId, start.mode, start.party, coreQuestSources);

describe("pure-TS sha256Hex", () => {
  it("matches node:crypto sha256 across empty, ASCII, UTF-8 Chinese, and multi-block inputs", () => {
    const samples = [
      "",
      "abc",
      "ddbg-core-quest",
      "暗黑地牢桌游 · 核心规则态摘要校验",
      "a".repeat(55),
      "a".repeat(56),
      "a".repeat(64),
      "暗黑地牢".repeat(80),
    ];
    for (const sample of samples) {
      const expected = createHash("sha256").update(sample, "utf8").digest("hex");
      expect(sha256Hex(sample)).toBe(expected);
    }
  });
});

describe("QuestSave v2 compact rule-state projection", () => {
  it("dramatically shrinks save payload, strips static catalogs/UI prose, and round-trips full hydrated state", () => {
    const commands: Command[] = [{ type: "rollDungeonProvisions" }];
    let game = applyCommand(initial(), commands[0]!).state;
    for (let guard = 0; guard < 20 && game.dungeon?.pending; guard++) {
      const pending = game.dungeon.pending;
      const choice: Command = {
        type: "resolveChoice",
        choiceId: pending.id,
        optionId: pending.options[0]!.id,
      };
      commands.push(choice);
      game = applyCommand(game, choice).state;
    }
    const leave: Command = { type: "leaveDungeon" };
    const offered = applyCommand(game, leave);
    const fullCommands = [...commands, leave];

    const v1 = createQuestSave(start, fullCommands, offered.state, coreQuestSources);
    const v2 = createCompactQuestSave(start, fullCommands, offered.state, coreQuestSources);

    const v1Bytes = JSON.stringify(v1).length;
    const v2Bytes = JSON.stringify(v2).length;
    expect(v2.version).toBe(2);
    expect(v2.stateDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(v2.stateDigest).toBe(
      "sha256:" + createHash("sha256").update(canonicalJson(v2.snapshot)).digest("hex"),
    );
    expect(v2Bytes).toBeLessThan(v1Bytes * 0.15);

    const snapshot = v2.snapshot as Record<string, Record<string, unknown>>;
    expect(snapshot.dungeon?.battleCatalog).toBeUndefined();
    expect((snapshot.dungeon?.pending as Record<string, unknown>)?.prompt).toBeUndefined();
    expect(
      ((snapshot.dungeon?.pending as { options?: Record<string, unknown>[] })?.options ?? [])[0]
        ?.label,
    ).toBeUndefined();

    const restored = loadQuestSave(JSON.parse(JSON.stringify(v2)), coreQuestSources);
    expect(restored.game).toEqual(offered.state);
    let cursor = initial();
    const eventLog = fullCommands.flatMap((command) => {
      const next = applyCommand(cursor, command);
      const events = campaignEvents(cursor, next);
      cursor = next.state;
      return events;
    });
    expect(eventLog.length).toBeGreaterThan(offered.events.length);
    for (const loaded of [restored, loadQuestSave(v1, coreQuestSources)]) {
      expect(loaded.events).toEqual(offered.events);
      expect(loaded.eventLog).toEqual(eventLog);
    }
    expect(v2).not.toHaveProperty("eventLog");
  });

  it("keeps rule-state digest invariant under cosmetic UI copy and static catalog metadata edits", () => {
    const base = applyCommand(initial(), { type: "rollDungeonProvisions" }).state;
    const leaveState = applyCommand(
      {
        ...base,
        dungeon: {
          ...base.dungeon!,
          pending: {
            id: "dungeon-exit:1",
            actorId: "hero-0",
            prompt: "原始中文提示文案",
            options: [
              { id: "confirm", label: "原始按钮文案" },
              { id: "cancel", label: "取消" },
            ],
          },
          roomCards: {
            ...base.dungeon!.roomCards!,
            active: {
              roomId: "room-0",
              cardId: "room:p001",
              blockedReason: "旧停点说明文案",
            },
          },
        },
      } as GameState,
      { type: "ping", message: "noop" },
    ).state;

    const reworded: GameState = {
      ...leaveState,
      dungeon: {
        ...leaveState.dungeon!,
        battleCatalog: {
          ...leaveState.dungeon!.battleCatalog!,
          heroStats: [],
        },
        pending: {
          ...leaveState.dungeon!.pending!,
          prompt: "润色后的新版中文提示文案",
          options: [
            { id: "confirm", label: "新版按钮文案" },
            { id: "cancel", label: "返回地牢" },
          ],
        },
        roomCards: {
          ...leaveState.dungeon!.roomCards!,
          active: {
            ...leaveState.dungeon!.roomCards!.active!,
            blockedReason: "新版停点说明文案（不含 R 编号）",
          },
        },
      },
    };

    expect(projectRuleStateCore(reworded)).toEqual(projectRuleStateCore(leaveState));
    expect(computeRuleStateDigest(reworded)).toBe(computeRuleStateDigest(leaveState));
  });

  it("strictly refuses tampered v2 rule state, option IDs, or digest", () => {
    const commands: Command[] = [{ type: "rollDungeonProvisions" }];
    let game = applyCommand(initial(), commands[0]!).state;
    for (let guard = 0; guard < 20 && game.dungeon?.pending; guard++) {
      const pending = game.dungeon.pending;
      const choice: Command = {
        type: "resolveChoice",
        choiceId: pending.id,
        optionId: pending.options[0]!.id,
      };
      commands.push(choice);
      game = applyCommand(game, choice).state;
    }
    const leave: Command = { type: "leaveDungeon" };
    const offered = applyCommand(game, leave);
    const v2 = createCompactQuestSave(start, [...commands, leave], offered.state, coreQuestSources);

    const tamperedGold = JSON.parse(JSON.stringify(v2));
    tamperedGold.snapshot.dungeon.gold += 1;
    expect(() => loadQuestSave(tamperedGold, coreQuestSources)).toThrow(/快照与回放不一致/);

    const tamperedWounds = JSON.parse(JSON.stringify(v2));
    tamperedWounds.snapshot.dungeon.heroes[0].wounds += 1;
    expect(() => loadQuestSave(tamperedWounds, coreQuestSources)).toThrow(/快照与回放不一致/);

    const tamperedOptionId = JSON.parse(JSON.stringify(v2));
    tamperedOptionId.snapshot.dungeon.pending.options[0].id = "forged";
    expect(() => loadQuestSave(tamperedOptionId, coreQuestSources)).toThrow(/快照与回放不一致/);

    const tamperedDigest = JSON.parse(JSON.stringify(v2));
    tamperedDigest.stateDigest = `sha256:${"0".repeat(64)}`;
    expect(() => loadQuestSave(tamperedDigest, coreQuestSources)).toThrow(/快照与回放不一致/);
  });
});

it("可传输的保存输入不携带目录，错误规则态、缺少命令与无效参数不能写入", () => {
  const command: Command = { type: "rollDungeonProvisions" };
  const game = applyCommand(initial(), command).state;
  const input = structuredClone(prepareCompactQuestSave(start, [command], game));
  expect(JSON.stringify(input)).not.toContain("battleCatalog");
  expect(verifyCompactQuestSave(input, coreQuestSources)).toEqual(
    createCompactQuestSave(start, [command], game, coreQuestSources),
  );
  expect(() => verifyCompactQuestSave({ ...input, commands: [] }, coreQuestSources)).toThrow();
  expect(() =>
    verifyCompactQuestSave({ ...input, projectedGame: "{}" }, coreQuestSources),
  ).toThrow();
  const extra = Object.assign({}, command, { unexpected: true });
  expect(() => verifyCompactQuestSave({ ...input, commands: [extra] }, coreQuestSources)).toThrow();
});

it("本战开局副本严格重放完整原档和独立前缀，不能用副本绕过后缀校验", () => {
  const run = naturalQuest(1, "quest:p001");
  const entry = { ...start, party: naturalParty };
  const battle = run.commands.findIndex((c) => c.type === "startBattle") + 1;
  expect(battle).toBeGreaterThan(1);
  const log = run.commands.slice(0, battle + 1);
  expect(log.at(-1)?.type).toBe("drawInitiative");
  const play = (commands: readonly Command[]) =>
    commands.reduce((game, c) => applyCommand(game, c).state, run.initial);
  const atDraw = play(log);
  const input = prepareCompactQuestSave(entry, log, atDraw);
  const original = structuredClone(input);
  const copy = createQuestRecoveryCopy(input, coreQuestSources, "battle");
  const before = loadQuestSave(copy, coreQuestSources);
  expect(before.commands).toEqual(log.slice(0, battle));
  expect(copy.stateDigest).toBe(computeRuleStateDigest(play(before.commands)));
  expect(computeRuleStateDigest(applyCommand(before.game, log.at(-1)!).state)).toBe(
    computeRuleStateDigest(atDraw),
  );
  expect(input).toEqual(original);
  expect(() => createQuestRecoveryCopy(input, coreQuestSources, "beforeQuest")).toThrow(/没有可/);
  expect(() =>
    createQuestRecoveryCopy({ ...input, projectedGame: "{}" }, coreQuestSources, "battle"),
  ).toThrow(/不一致/);
  expect(() =>
    createQuestRecoveryCopy(
      { ...input, commands: [...log, { type: "startBattle" }] },
      coreQuestSources,
      "battle",
    ),
  ).toThrow(/无法回放/);
  expect(() =>
    createQuestRecoveryCopy(
      prepareCompactQuestSave(entry, run.commands, run.state),
      coreQuestSources,
      "battle",
    ),
  ).toThrow(/没有可/);
  // 已迁移档的兼容范围只裁到副本终点，超出原档的范围仍拒绝。
  const old = {
    ...input,
    start: { ...input.start, collectorPlacementRules: { legacyCommandCount: log.length } },
  };
  const historical = createQuestRecoveryCopy(old, coreQuestSources, "battle");
  expect(historical.start.collectorPlacementRules).toEqual({ legacyCommandCount: battle });
  expect(loadQuestSave(historical, coreQuestSources).commands).toEqual(before.commands);
  old.start.collectorPlacementRules.legacyCommandCount++;
  expect(() => createQuestRecoveryCopy(old, coreQuestSources, "battle")).toThrow(/范围超出日志/);
});
