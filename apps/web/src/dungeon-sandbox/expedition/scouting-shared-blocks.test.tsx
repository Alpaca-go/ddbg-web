import { questDistributionById } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { createDungeonSandbox, type DungeonState } from "@ddbg/engine";
import { questMapP001 as layout } from "../../../../../packages/data/tests/helpers/quest-map-p001";
import { demBonesQuest } from "../../../../../packages/data/src/core/quests/p004-dem-bones";
import { purifyTheFountainsQuest } from "../../../../../packages/data/src/core/quests/p010-purify-the-fountains";
import {
  roomDeckSummary,
  ScoutingRoomEntryActions,
  ScoutingRoomResolutionNotice,
} from "./scouting-shared-blocks";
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
  ).toContain("Trap 已分配");
});
it("房间显示当前地点和实际余牌", () => {
  expect(roomDeckSummary("warrens", [])).toBe("Warrens · 普通牌堆余 0 张");
  expect(roomDeckSummary("darkestDungeon", [])).toBe("最暗地牢 · 普通牌堆余 0 张");
  expect(roomDeckSummary("cove", null)).toBe("海湾 · 普通牌堆尚未洗牌");
  expect(roomDeckSummary("weald", ["a", "b"])).toBe("荒野 · 普通牌堆余 2 张");
});
