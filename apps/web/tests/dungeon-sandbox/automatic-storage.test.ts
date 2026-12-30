import { expect, it } from "vitest";
import {
  draftKey,
  localSaveUsage,
  recoveries,
  rotateAutomatic,
  writeDraft,
} from "../../src/dungeon-sandbox/save/automatic-storage";
import {
  guardLocalSave,
  writeLocalQuestSave,
  questSaveKey,
} from "../../src/dungeon-sandbox/save/quest-save-storage";
import { saveStatus } from "../../src/dungeon-sandbox/save/save-mark";
import { readRows, slotTarget } from "../../src/dungeon-sandbox/save/slot-record";

function memory() {
  const map = new Map<string, string>();
  return {
    map,
    get length() {
      return map.size;
    },
    key: (n: number) => Array.from(map.keys())[n] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, raw: string) => {
      map.set(key, raw);
    },
  };
}
const slot = (n: number) => JSON.stringify({ title: "步骤 " + n, save: { commands: [n] } });

it("活跃页面与共享节点使用同一份压缩记录，轮换后只显示原时间的草稿", async () => {
  const storage = memory();
  const key = draftKey + ".local";
  await rotateAutomatic(
    storage,
    slot(6),
    () => {},
    10,
    (record) => storage.setItem(key, record.raw),
  );
  expect(recoveries(storage)).toHaveLength(1);
  expect(recoveries(storage)[0]?.key).not.toBe(key);
  for (const n of [11, 12, 13]) await rotateAutomatic(storage, slot(n), () => {}, n);
  const rows = await readRows(true, storage);
  expect(rows.map((r) => r.title)).toEqual(["步骤 13", "步骤 12", "步骤 11", "步骤 6"]);
  expect(rows[3]?.key).toBe(key);
  expect(saveStatus(null, 6, null, 6)).toBe("恢复草稿 · 第 6 步");
  expect(saveStatus({ step: 6, target: "auto", action: "load" }, 7, null, 6)).toContain(
    "当前 7 步",
  );
});

it("仅统计本项目本机存档的 UTF-8 用量，手动存档名独立于规则数据", async () => {
  const s = memory();
  const key = questSaveKey + ".slot.1";
  const raw = JSON.stringify({ name: "  夜行  ", title: "开局", save: { commands: [] } });
  s.setItem("other-site", "中文");
  s.setItem(key, raw);
  expect(localSaveUsage(s)).toBe(new TextEncoder().encode(key + raw).length);
  expect((await readRows(false, s))[0]).toMatchObject({ name: "夜行", save: '{"commands":[]}' });
});

it("四次同一毫秒的备份保留最近三份，读回顺序与手动、快捷、恢复草稿互相独立", async () => {
  const store = memory();
  store.setItem(questSaveKey, "原快捷");
  store.setItem(questSaveKey + ".slot.1", slot(0));
  for (let n = 1; n <= 4; n++) await rotateAutomatic(store, slot(n), () => {}, 10);
  writeDraft(store, slot(5), 14);
  const rows = await readRows(true, store);
  expect(rows.map((r) => r.title)).toEqual(["步骤 5", "步骤 4", "步骤 3", "步骤 2"]);
  expect(rows.map((r, i) => slotTarget(r, i + 1, true))).toEqual(["draft", "auto", "auto", "auto"]);
  expect(store.getItem(questSaveKey)).toBe("原快捷");
  expect((await readRows(false, store))[0]?.title).toBe("步骤 0");
  expect(store.map.size).toBe(6);
});

it("压缩后战役已切换或空间不足，原三份备份均可读", async () => {
  const store = memory();
  for (let n = 1; n <= 3; n++) await rotateAutomatic(store, slot(n), () => {}, n);
  const before = recoveries(store);
  const pending = rotateAutomatic(
    store,
    slot(4),
    () => {
      throw new Error("战役已切换");
    },
    4,
  );
  await expect(pending).rejects.toThrow("切换");
  await expect(
    rotateAutomatic(
      {
        ...store,
        setItem() {
          throw new DOMException("quota", "QuotaExceededError");
        },
      },
      slot(5),
      () => {},
      5,
    ),
  ).rejects.toThrow("quota");
  expect(recoveries(store)).toEqual(before);
});

it("失效压缩档不影响其他备份，摘要含非法字段只回退到旧标题", async () => {
  const store = memory();
  await rotateAutomatic(store, slot(12), () => {}, 8);
  store.setItem(questSaveKey + ".auto.2", "7|ddbg-gzip-v1:broken");
  store.setItem(
    draftKey,
    "10|" + JSON.stringify({ ...JSON.parse(slot(13)), summary: { quest: {} } }),
  );
  const [draft, auto, broken] = await readRows(true, store);
  expect(draft?.summary).toBeUndefined();
  expect(draft?.title).toBe("步骤 13");
  expect(auto?.save).toBe(JSON.stringify({ commands: [12] }));
  expect(broken).toMatchObject({ corrupt: true });
});

it("其他标签页在压缩完成前保存或清除进度，原先的异步写入不会覆盖现值", async () => {
  const store = memory();
  const key = questSaveKey + ".slot.1";
  store.setItem(key, slot(6));
  const pending = writeLocalQuestSave(slot(7), store, key, guardLocalSave(store, key));
  store.setItem(key, slot(9));
  await expect(pending).rejects.toThrow("此存档位已变化");
  expect(store.getItem(key)).toBe(slot(9));
  store.setItem(questSaveKey, slot(10));
  const old = guardLocalSave(store, questSaveKey);
  store.map.delete(questSaveKey);
  await expect(writeLocalQuestSave(slot(11), store, questSaveKey, old)).rejects.toThrow(
    "快捷档已变化",
  );
  expect(store.getItem(questSaveKey)).toBeNull();
});
