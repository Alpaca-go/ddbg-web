import { printIcon, printLine, printSourceIcon } from "../../../src/shared/print-icons";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import geometry from "../../../normalized/corebox/room_tile_geometry.json";
import rooms from "../../../normalized/corebox/room.json";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  approvedTeleporters as tile,
  teleportersSchema,
  assertTeleportersEffectSource,
} from "../../../src/core/tiles/darkest-06-teleporters-room-tile.build";
import { buildRoomTileGeometry } from "../../../src/core/tiles/room-tile.build";
import { selectRoomTile } from "../../../src/core/tiles/room-tile-selection";

const raw = (name: string) =>
  rawFileSchema.parse(
    JSON.parse(
      readFileSync(new URL(`../../../extract/corebox/raw/${name}.json`, import.meta.url), "utf8"),
    ),
  );

it("R-159：BACK p11独立面、四组实体连接与四个橙星可确定性生成", () => {
  const source = raw("dungeon_tile");
  const before = structuredClone(source);
  expect(buildRoomTileGeometry(source)).toEqual(geometry);
  expect(source).toEqual(before);
  expect(tile.source).toEqual({ file: "DD_COREBOX_TILES_BACK.pdf", page: 11, face: "back" });
  expect(tile.areas.map((a) => a.capacity)).toEqual([3, 2, 3, 2, 2, 3, 2, 3]);
  expect(tile.areas.every((a) => a.elevation === "normal")).toBe(true);
  expect(tile.edges.map((e) => [e.from + "-" + e.to, e.cornerOnly, e.blocked])).toEqual([
    ["A-D", false, false],
    ["B-C", false, false],
    ["E-H", false, false],
    ["F-G", false, false],
  ]);
  expect(tile.deployment.heroes).toEqual({
    aggressive: "G",
    defensive: "D",
    ranged: "B",
    support: "E",
  });
  expect(tile.deployment.monsters).toEqual({
    aggressive: "A",
    defensive: "F",
    ranged: "H",
    support: "C",
  });
  expect(tile.deployment.lootAreas).toEqual(["C", "F"]);
  expect(tile.specialRegions.map((r) => r.areaId)).toEqual(["A", "C", "F", "H"]);
  expect(
    tile.specialRegions.every(
      (r) =>
        r.printedText.includes("Characters can move and attack") &&
        r.printedText.includes(printLine("{print:stress@305} +1.")),
    ),
  ).toBe(true);
});

it("R-159：完整运行时开放参战；容量、部署、边和来源漂移拒绝", () => {
  expect(tile.usable).toBe(true);
  expect(tile.specialRegions.every((r) => r.runtimeReady)).toBe(true);
  expect(tile.specialRegions[0]).toMatchObject({
    areaId: "A",
    effect: "teleporters",
    status: "confirmed",
    runtimeReady: true,
  });
  expect(
    selectRoomTile(
      rooms.cards.find((c) => c.id === "room:darkest:06"),
      geometry,
    ),
  ).toMatchObject({ status: "matched" });
  for (const patch of [
    { usable: false },
    { specialRegions: tile.specialRegions.map((r) => ({ ...r, runtimeReady: false })) },
    { areas: tile.areas.map((a) => (a.id === "E" ? { ...a, capacity: 4 } : a)) },
    { edges: tile.edges.slice(1) },
    {
      deployment: {
        ...tile.deployment,
        monsters: { ...tile.deployment.monsters, aggressive: "F", support: "D" },
      },
    },
    { deployment: { ...tile.deployment, lootAreas: ["C"] } },
    { specialRegions: tile.specialRegions.slice(1) },
    { source: { ...tile.source, face: "front" } },
    { deployment: { ...tile.deployment, heroes: { ...tile.deployment.heroes, support: "A" } } },
  ])
    expect(teleportersSchema.safeParse({ ...tile, ...patch }).success).toBe(false);
});

it("Room p19来源、星标、卡文漂移拒绝", () => {
  const source = raw("room");
  expect(() => assertTeleportersEffectSource(source)).not.toThrow();
  for (const kind of [
    "page",
    "file",
    "text",
    "star",
    "secondStar",
    "stress",
    "identity",
  ] as const) {
    const changed = structuredClone(source);
    const card = changed.cards.find((c) => c.id === "room:p019")!;
    const face = card.faces.front;
    if (kind === "page") face.page = 16;
    if (kind === "file") face.file = "wrong.pdf";
    if (kind === "text") face.lines.at(-1)!.text += " changed";
    if (kind === "star")
      face.icons = face.icons.filter(
        (i) => i.iconId !== printSourceIcon("corebox/raw/room.json:room:p019:front:27"),
      );
    if (kind === "secondStar")
      face.icons = face.icons.filter(
        (i) => i.iconId !== printSourceIcon("corebox/raw/room.json:room:p019:front:28"),
      );
    if (kind === "stress")
      face.icons = face.icons.filter((i) => i.iconId !== printIcon("stress", 305));
    if (kind === "identity") card.id = "room:p016";
    expect(() => assertTeleportersEffectSource(changed)).toThrow();
  }
});

it("Tile p11来源、编号、部署或星标缺失时拒绝生成", () => {
  for (const kind of ["page", "file", "number", "star", "deployment"] as const) {
    const changed = raw("dungeon_tile");
    const face = changed.cards.find((c) => c.id === "dungeon_tile:p011")!.faces.back!;
    if (kind === "page") face.page = 9;
    if (kind === "file") face.file = "wrong.pdf";
    if (kind === "number") face.spans = face.spans.filter((s) => s.t !== "6");
    if (kind === "star")
      face.icons = face.icons.filter(
        (i) => i.iconId !== printSourceIcon("corebox/raw/room.json:room:p002:front:22"),
      );
    if (kind === "deployment")
      face.icons = face.icons.filter(
        (i) =>
          i.iconId !== printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:25"),
      );
    expect(() => buildRoomTileGeometry(changed)).toThrow();
  }
});
