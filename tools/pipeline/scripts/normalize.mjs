import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../../../", import.meta.url);
const result = spawnSync(
  process.execPath,
  [
    fileURLToPath(new URL("node_modules/vitest/vitest.mjs", root)),
    "run",
    "packages/data/tests/shared/normalize.build.test.ts",
    "packages/data/tests/weald/monsters/monsters.build.test.ts",
    "packages/data/tests/weald/monsters/higher-monsters.build.test.ts",
    "packages/data/tests/weald/bosses/hag/hag-higher.test.ts",
    "packages/data/tests/weald/bosses/pounder/pounder-higher.test.ts",
    "packages/data/tests/weald/bosses/shrieker/shrieker-higher.test.ts",
    "packages/data/tests/weald/curios/curio.build.test.ts",
    "packages/data/tests/weald/quests/quest-cards.build.test.ts",
    "packages/data/tests/weald/quests/higher-quests.build.test.ts",
    "packages/data/tests/weald/rooms/room.build.test.ts",
    "packages/data/tests/weald/rooms/stygian-rooms.build.test.ts",
    "packages/data/tests/cove/curios/curio.build.test.ts",
    "packages/data/tests/cove/monsters/monsters.build.test.ts",
    "packages/data/tests/cove/rooms/room.build.test.ts",
    "packages/data/tests/cove/tiles/room-tile.build.test.ts",
    "packages/data/tests/cove/tiles/room-tile-geometry.build.test.ts",
    "packages/data/tests/cove/rooms/stygian-rooms.build.test.ts",
    "packages/data/tests/cove/quests/quest-cards.build.test.ts",
    "packages/data/tests/cove/quests/quest-cards-higher.build.test.ts",
    "packages/data/tests/cove/bosses/cove-boss-catalog.build.test.ts",
  ],
  {
    cwd: fileURLToPath(root),
    env: { ...process.env, WRITE_NORMALIZED: "1" },
    stdio: "inherit",
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
