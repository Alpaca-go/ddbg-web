import { it, expect } from "vitest";
import { readQuestFile, gzipQuestText } from "../../src/dungeon-sandbox/save/quest-save-storage";

it("gzip 文件只封装原 JSON，普通存档与压缩档逐字往返，截断文件拒绝", async () => {
  const text = JSON.stringify({
    version: 2,
    commands: Array(3000).fill({
      type: "drawInitiative",
      allTrinkets: true,
      inventoryOverflow: true,
    }),
    snapshot: { name: "× 英雄 🐦" },
  });
  const data = await gzipQuestText(text);
  expect(data.byteLength).toBeLessThan(text.length / 20);
  expect(await readQuestFile(new File([data], "a.JSON.GZ"))).toBe(text);
  expect(await readQuestFile(new File([text], "a.json"))).toBe(text);
  await expect(readQuestFile(new File([data.slice(0, -4)], "a.json.gz"))).rejects.toThrow(
    "压缩存档",
  );
  await expect(readQuestFile(new File(["{}"], "a.json.gz"))).rejects.toThrow("压缩存档");
});
