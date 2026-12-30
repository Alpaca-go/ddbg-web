import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import core from "../../../../packages/data/normalized/corebox/stygian_rooms.json";
import weald from "../../../../packages/data/normalized/extension/weald/stygian_rooms.json";
import cove from "../../../../packages/data/normalized/extension/cove/stygian_rooms.json";
import warrens from "../../../../packages/data/normalized/extension/warrens/stygian_rooms.json";
import { RoomCardFace } from "../../src/card-art/room-card-face";
import {
  explorationArtMapMeta,
  lookupRoomCardArt,
} from "../../src/card-art/resolve-exploration-art";
import { lookupRoomRule } from "../../src/shared/card-rule-catalog";

it("四包 Stygian 替换房按核准的印刷页显示 44 张不同卡面和对应规则", () => {
  const rooms = [...core.cards, ...weald.cards, ...cove.cards, ...warrens.cards];
  expect(rooms).toHaveLength(44);
  expect(explorationArtMapMeta().stygianRoomCount).toBe(rooms.length);
  const urls = new Set<string>();
  for (const room of rooms) {
    const entry = lookupRoomCardArt(room.id);
    expect(entry).toMatchObject({
      category: "stygian_room",
      name: room.name,
      page: room.source.page,
      primaryPdf: room.source.front.split("/").at(-1),
    });
    expect(entry!.pngRel.endsWith(`_p${String(room.source.page).padStart(3, "0")}.png`)).toBe(true);
    expect(lookupRoomRule(room.id)).toMatchObject({ name: room.name, isStygian: true });
    const face = renderToStaticMarkup(<RoomCardFace roomCardId={room.id} />);
    expect(face).toContain(entry!.pngRel);
    expect(face).not.toContain("无本地卡图");
    urls.add(entry!.pngRel);
  }
  expect(urls.size).toBe(44);
});

it("旧页码查图兼容核心与荒野，未知页不向缓存拼接不存在的路径", () => {
  expect(lookupRoomCardArt("stygian_room:p010")?.id).toBe(core.cards[9]!.id);
  expect(lookupRoomCardArt("stygian_room:weald:p007")?.id).toBe(weald.cards[6]!.id);
  expect(lookupRoomCardArt("stygian_room:weald:p010")).toBeUndefined();
  expect(lookupRoomCardArt("stygian_room:p099")).toBeUndefined();
  expect(renderToStaticMarkup(<RoomCardFace roomCardId="unresolved" label="守卫房间" />)).toContain(
    "无本地卡图",
  );
});
