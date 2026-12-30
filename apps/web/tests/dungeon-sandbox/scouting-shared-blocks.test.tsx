import { questDistributionById } from "../../../../packages/data/src/shared/quests/basic-quests";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  applyCommand,
  createDungeonSandbox,
  type DungeonState,
  type GameState,
} from "@ddbg/engine";
import { expandRoomDistributionForEmbark } from "../../../../packages/engine/src/shared/core/room-distribution-expand";
import { roomDistributionSchema } from "../../../../packages/data/src/shared/quests/dungeon-layout";
import { provisionStress, provisionWarning } from "../../src/shared/provision-feedback";
import { dungeonThreatHint } from "../../src/dungeon-sandbox/expedition/threat-brief";
import { questMapP001 as layout } from "../../../../packages/data/tests/helpers/quest-map-p001";
import { demBonesQuest } from "../../../../packages/data/src/core/quests/p004-dem-bones";
import { purifyTheFountainsQuest } from "../../../../packages/data/src/core/quests/p010-purify-the-fountains";
import {
  roomDeckSummary,
  ScoutingNavigationButtons,
  ScoutingProvisionFieldset,
  ScoutingRoomEntryActions,
  ScoutingRoomResolutionNotice,
} from "../../src/dungeon-sandbox/expedition/scouting-shared-blocks";
const distribution = questDistributionById("quest:p001");

const initial = createDungeonSandbox(1, layout, distribution, "standard", "S").dungeon!;
const room = { id: initial.position, kind: "objective", revealed: true } as const;
const resolution = { roomId: room.id, dungeonLevel: 1, resolvedHeroIds: [], completed: false };

it.each([demBonesQuest, purifyTheFountainsQuest])("$name 守卫战后只显示本任务目标操作", (quest) => {
  const d: DungeonState = {
    ...initial,
    phase: "awaitingRoom",
    questDistribution: quest.distribution,
    roomResolution: { ...resolution, kind: "objective", actionsRemaining: 1 },
  };
  const notice = renderToStaticMarkup(<ScoutingRoomResolutionNotice d={d} />);
  expect(notice).toContain(quest.objectiveRecoveryStepLabel);
  expect(notice).toContain("还需 1 次行动");
  expect(notice).not.toMatch(/Trap|伤口|压力/);
  const actions = (state: DungeonState) =>
    renderToStaticMarkup(
      <ScoutingRoomEntryActions
        d={state}
        currentRoom={room}
        pendingChoice={null}
        dispatch={() => {}}
      />,
    );
  expect(actions(d)).toContain(quest.objectiveRecoveryStepLabel);
  expect(actions(d)).not.toContain("抽房间牌");
  expect(
    actions({
      ...d,
      roomResolution: { ...d.roomResolution!, completed: true, actionsRemaining: 0 },
    }),
  ).toBe("");
});
it("旧档未标注类型的结算仍显示陷阱", () => {
  expect(
    renderToStaticMarkup(
      <ScoutingRoomResolutionNotice d={{ ...initial, roomResolution: resolution }} />,
    ),
  ).toContain("陷阱待分配");
});
it("房间显示当前地点和实际余牌", () => {
  expect(roomDeckSummary("warrens", [])).toBe("兽窟 · 普通牌堆余 0 张");
  expect(roomDeckSummary("darkestDungeon", [])).toBe("最暗地牢 · 普通牌堆余 0 张");
  expect(roomDeckSummary("cove", null)).toBe("海湾 · 普通牌堆尚未洗牌");
  expect(roomDeckSummary("weald", ["a", "b"])).toBe("荒野 · 普通牌堆余 2 张");
});

it("威胁只提示本地点已生效的被动，补给压力限定在对应骰面", () => {
  const active: DungeonState = {
    ...initial,
    contentPacks: ["core", "weald", "cove"],
    activeBossThreatScriptId: "boss:weald:hag:2",
    bossExpeditionRegion: "weald",
  };
  expect(dungeonThreatHint(initial)).toBeUndefined();
  expect(dungeonThreatHint(active)).toContain("药水、食物");
  expect(provisionStress(active, "food")).toContain("基础压力 +1");
  expect(provisionStress(active, "bandage")).toBeUndefined();
  const other: DungeonState = { ...active, bossExpeditionRegion: "cove" };
  expect(dungeonThreatHint(other)).toContain("地牢效果不生效");
  expect(provisionStress(other, "food")).toBeUndefined();
  expect(dungeonThreatHint({ ...other, activeBossThreatScriptId: "boss:cove:siren:2" })).toContain(
    "空白探索骰",
  );
  const stopped = { ...active, bossCombatThreatCeased: "boss:weald:hag:2" as const };
  expect(dungeonThreatHint(stopped)).toBeUndefined();
  expect(provisionStress(stopped, "potion")).toBeUndefined();
});

it("补给主效果无效时提醒，使用引擎采用的状态来源，不猜测未知生命", () => {
  expect(provisionWarning({ wounds: 0 }, "heal", 3)).toBe("生命已满");
  expect(provisionWarning({ stress: 0 }, "reduceStress", 3)).toBe("压力为零");
  expect(provisionWarning({}, "heal", 3)).toBeUndefined();
  expect(provisionWarning({ bleed: [{}] }, "clearBleed", 3)).toBeUndefined();
  expect(provisionWarning({ bleed: [{}], statusStacks: [] }, "clearBleed", 3)).toBe("没有流血");
  expect(
    provisionWarning({ statusStacks: [{ kind: "blight" }] }, "clearBlight", 3),
  ).toBeUndefined();
  expect(provisionWarning(undefined, "raiseLight", 5)).toBe("光照已满");
});

function provisionRoom(quest: "quest:p011" | "quest:p012"): GameState {
  const { distribution } = expandRoomDistributionForEmbark(
    roomDistributionSchema.parse(questDistributionById(quest)),
    42,
    0,
  );
  const game = createDungeonSandbox(
    42,
    layout,
    distribution,
    "standard",
    "G",
    [0, 1, 2, 3].map((i) => ({ id: "hero-" + i, stress: 0 })),
    [],
    {
      dungeonLevel: 3,
      light: 5,
      provisions: [
        { id: "a", face: "torch" },
        { id: "b", face: "torch" },
        { id: "c", face: "tool" },
        { id: "d", face: "food" },
      ],
    },
  );
  const d = game.dungeon!;
  const camp = quest === "quest:p012";
  return {
    ...game,
    dungeon: {
      ...d,
      phase: "ready",
      rooms: d.rooms.map((r) =>
        r.id === d.position
          ? { ...r, revealed: true, kind: camp ? "empty" : "dark", cleared: camp }
          : r,
      ),
    },
  };
}

it("同面补给设营只显示一个入口，同一空房再次设营显示新的余量", () => {
  const ui = (game: GameState) =>
    renderToStaticMarkup(
      <ScoutingNavigationButtons
        game={game}
        questId="quest:p012"
        pendingChoice={null}
        dispatch={() => {}}
      />,
    );
  const base = provisionRoom("quest:p012");
  const first = ui(base);
  expect(first.match(/火把设营/g)).toHaveLength(1);
  expect(first).toContain("火把设营 · 余 1 份");
  expect(first).toContain("工具设营 · 余 0 份");
  expect(first).not.toContain("食物设营");
  const after = applyCommand(base, { type: "setupForwardCamp", provisionId: "a" }).state;
  expect(ui(after)).toContain("火把设营 · 余 0 份");
  expect(ui(after)).toContain("已设营 1 次");
});

it("任务暗房光照已满时可用火把点亮，已清理后不再提示任务效果", () => {
  const ui = (game: GameState) =>
    renderToStaticMarkup(
      <ScoutingProvisionFieldset
        d={game.dungeon!}
        provisionTarget="hero-0"
        setProvisionTarget={() => {}}
        dispatch={() => {}}
      />,
    );
  const base = provisionRoom("quest:p011");
  expect(ui(base)).toContain("点亮暗房 · 光照已满");
  const after = applyCommand(base, {
    type: "useProvision",
    provisionId: "a",
    targetId: "hero-0",
    effect: "raiseLight",
  }).state;
  expect(after.dungeon?.explorationSetup?.light).toBe(5);
  expect(after.dungeon?.explorationSetup?.provisions).toHaveLength(3);
  expect(ui(after)).not.toContain("点亮暗房");
});
