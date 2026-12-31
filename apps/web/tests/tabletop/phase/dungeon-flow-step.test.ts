import { describe, expect, it } from "vitest";
import type { GameState } from "@ddbg/engine";
import { dungeonFlowStep } from "../../../src/tabletop/phase/dungeon-flow-step";
import { resolveFlowPhase } from "../../../src/tabletop/phase/flow-phase";

function gameWithDungeon(
  dungeon: Record<string, unknown>,
  extra: Partial<GameState> = {},
): GameState {
  return {
    seed: 1,
    dungeon: { rooms: [], position: "S", ...dungeon } as unknown as GameState["dungeon"],
    ...extra,
  } as GameState;
}

describe("resolveFlowPhase", () => {
  it("正式开局前为建队", () => {
    expect(
      resolveFlowPhase({ questSetupActive: true, game: gameWithDungeon({ phase: "ready" }) }),
    ).toBe("questSetup");
  });

  it("开局补给阶段为出征准备", () => {
    const game = gameWithDungeon({ phase: "awaitingProvisions", startingProvisionChoices: [] });
    expect(resolveFlowPhase({ game })).toBe("expeditionPrep");
    expect(dungeonFlowStep(game)).toContain("开局补给");
  });

  it("导航就绪为地牢探索", () => {
    const game = gameWithDungeon({ phase: "ready" });
    expect(resolveFlowPhase({ game })).toBe("dungeonExploration");
  });

  it("phase exited 对应回村结算", () => {
    const game = gameWithDungeon({ phase: "exited", position: "D" });
    expect(resolveFlowPhase({ game })).toBe("questReturn");
    expect(dungeonFlowStep(game)).toContain("离开地牢");
  });

  it("村庄子状态为村庄", () => {
    const game = gameWithDungeon({
      phase: "ready",
      hamlet: {
        phase: "heroActions",
        day: 1,
        preparationDays: 3,
        deck: [],
        permanentlyRemoved: [],
      },
    });
    expect(resolveFlowPhase({ game })).toBe("hamlet");
    expect(dungeonFlowStep(game)).toContain("村庄");
  });

  it("战斗中为战斗", () => {
    const game = {
      ...gameWithDungeon({ phase: "ready" }),
      battle: { cursor: 0, entities: [], shuffleIntents: [] },
    } as unknown as GameState;
    expect(resolveFlowPhase({ game })).toBe("battle");
  });
});

describe("dungeonFlowStep", () => {
  it("只在仍需选择丢弃物资时提示超限，之后显示实际回村步骤", () => {
    const returned = gameWithDungeon(
      { phase: "exited", hamletReturn: { phase: "provisions" } },
      { inventoryOverflowDecision: 4 },
    );
    expect(dungeonFlowStep(returned)).toContain("兑换剩余补给");
    const pending = gameWithDungeon(
      { phase: "awaitingProvisions" },
      {
        inventoryOverflowDecision: 4,
        inventoryOverflowHold: {
          location: "dungeon",
          choice: { id: "inventory-overflow:3", prompt: "选择丢弃", options: [] },
          resume: { type: "result" },
          battlePending: null,
          dungeonPending: null,
        },
      },
    );
    expect(dungeonFlowStep(pending)).toContain("库存超限");
  });

  it("走廊探索停点文案", () => {
    const game = gameWithDungeon({
      phase: "awaitingHazards",
      position: "S",
      visited: ["S"],
      exploration: { from: "S", to: "D", dicePerHero: 2, rolls: [] },
    });
    expect(dungeonFlowStep(game)).toContain("结算探索骰，队伍尚未移动");
  });

  it("awaitingRoom 与 trap 房间", () => {
    const game = gameWithDungeon({
      phase: "awaitingRoom",
      position: "D",
      rooms: [{ id: "D", kind: "trap", revealed: true, cleared: false }],
    });
    expect(dungeonFlowStep(game)).toContain("结算陷阱房");
  });

  it("奇物房根据守卫骰、已翻板块和已部署的实际进度提示下一步", () => {
    const at = { phase: "awaitingRoom", position: "G", rooms: [{ id: "G", kind: "curio" }] };
    const guarded = { ...at, curioRoom: { roomId: "G", stage: "guarded" } };
    const revealed = { ...guarded, roomCards: { active: { tileId: "visible" }, cards: [] } };
    expect(dungeonFlowStep(gameWithDungeon(at))).toContain("投掷奇物房守卫骰");
    expect(dungeonFlowStep(gameWithDungeon(guarded))).toContain("抽房间牌");
    expect(dungeonFlowStep(gameWithDungeon(revealed))).toContain("抽取怪物");
    expect(
      dungeonFlowStep(gameWithDungeon({ ...revealed, monsterPool: { active: {} } })),
    ).toContain("进入房间战斗");
  });

  it("单张任务不预告并不存在的弃置", () => {
    const line = dungeonFlowStep(
      gameWithDungeon({ pending: { id: "hamlet-next-quest:1", options: [{}] } }),
    );
    expect(line).toContain("确认后出征");
    expect(line).not.toContain("弃置");
  });
  it("回村标记保留时提示当天实际行动", () => {
    expect(
      dungeonFlowStep(
        gameWithDungeon({
          hamletReturn: { phase: "complete" },
          hamlet: { day: 2, phase: "awaitingCaretaker" },
        }),
      ),
    ).toContain("村庄第 2 天 · 开始看守人");
  });
});
