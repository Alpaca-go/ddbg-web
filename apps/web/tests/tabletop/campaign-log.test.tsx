import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QUEST_EVENT_LOG_LIMIT, type GameEvent } from "@ddbg/engine";
import { CampaignLog } from "../../src/tabletop/sections/campaign-log";

it.each([199, 200, 201])("第 %i 条记录的初次显示不触发历史回放，说明实际检索范围", (count) => {
  const load = vi.fn();
  const recent = Array.from({ length: count }, (_, i): GameEvent => ({
    type: "dungeonUpdated",
    message: "记录编号" + (i + 1),
  })).slice(-QUEST_EVENT_LOG_LIMIT);
  const html = renderToStaticMarkup(
    <CampaignLog
      events={recent}
      describe={undefined}
      onClose={vi.fn()}
      limit={QUEST_EVENT_LOG_LIMIT}
      load={load}
    />,
  );
  expect(html).toContain("搜索最近 200 条");
  expect(html).toContain(Math.min(count, 200) + " 条记录");
  expect(html.includes("加载整局记录")).toBe(count >= 200);
  expect(html).toContain("记录编号" + count);
  expect(html).toContain("查看更早记录（还有 " + (recent.length - 100) + " 条）");
  expect(load).not.toHaveBeenCalled();
});
