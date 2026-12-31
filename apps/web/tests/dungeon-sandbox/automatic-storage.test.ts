import { expect, it } from "vitest";
import {
  compactDraft,
  compactStoredDrafts,
  localSaveUsage,
  newDraftKey,
  removeDraft,
  draftKey,
  recoveries,
  rotateAutomatic,
  writeDraft,
  writeRecoveryDraft,
} from "../../src/dungeon-sandbox/save/automatic-storage";
import {
  guardLocalSave,
  writeLocalQuestSave,
  questSaveKey,
} from "../../src/dungeon-sandbox/save/quest-save-storage";
import { latestRecovery, readRows, slotTarget } from "../../src/dungeon-sandbox/save/slot-record";
import { localSaveChange, saveStatus } from "../../src/dungeon-sandbox/save/save-mark";

function memory() {
  const map = new Map<string, string>();
  return {
    map,
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    clear: () => map.clear(),
    removeItem: (key: string) => map.delete(key),
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, raw: string) => {
      map.set(key, raw);
    },
  };
}
const slot = (n: number) => JSON.stringify({ title: "步骤 " + n, save: { commands: [n] } });

it("只在快捷档或手动档的实际版本变化时失效，顶栏退回本页可读的恢复点", async () => {
  const storage = memory();
  for (const target of ["quick", 1] as const) {
    const key = target === "quick" ? questSaveKey : questSaveKey + ".slot.1";
    const raw = await writeLocalQuestSave(slot(3), storage, key);
    const mark = { target, action: "save", step: 3, origin: { key, raw } } as const;
    expect(localSaveChange(mark, storage)).toBeUndefined();
    storage.setItem(key, slot(4));
    const change = localSaveChange(mark, storage);
    expect(change).toContain("其他页面更新");
    expect(saveStatus({ ...mark, change }, 3, 1)).toBe("自动备份 · 第 1 步 · 当前 3 步");
    storage.removeItem(key);
    expect(localSaveChange(mark, storage)).toContain("移除");
  }
});

it("旧来源与新恢复点分开，草稿追平后优先显示实际保留的节点", () => {
  const original = { step: 0, target: "auto", action: "load" } as const;
  expect(saveStatus(original, 0, 0)).toBe("已读取自动备份 · 第 0 步");
  expect(saveStatus(original, 1, 0)).toBe("自动备份 · 第 0 步 · 当前 1 步");
  expect(saveStatus({ ...original, target: "draft" }, 1, null, 0)).toBe(
    "恢复草稿 · 第 0 步 · 当前 1 步",
  );
  expect(saveStatus(original, 18, 18)).toBe("自动备份 · 第 18 步");
  expect(saveStatus(original, 18, 18, 18)).toBe("自动备份 · 第 18 步");
  expect(saveStatus(original, 20, 18, 19)).toBe("恢复草稿 · 第 19 步 · 当前 20 步");
  expect(saveStatus(original, 20, 20, 19)).toBe("自动备份 · 第 20 步");
  expect(saveStatus({ ...original, target: "draft" }, 18, 18)).toBe("自动备份 · 第 18 步");
  const manual = { step: 18, target: 2, action: "save" } as const;
  expect(saveStatus(manual, 18, 18)).toBe("已保存到存档位 2 · 第 18 步");
  expect(saveStatus(manual, 19, 18)).toContain("未保存操作");
  expect(saveStatus(manual, 19, 19)).toBe("自动备份 · 第 19 步");
  expect(saveStatus({ ...manual, target: "file" }, 18, 18)).toContain("已发起存档文件下载");
});

it("活跃页面与共享节点使用同一份压缩记录，轮换后只显示原时间的草稿", async () => {
  const storage = memory();
  const key = newDraftKey();
  await rotateAutomatic(
    storage,
    slot(6),
    () => {},
    10,
    undefined,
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
  writeDraft(store, draftKey, slot(5), 14);
  const rows = await readRows(true, store);
  expect(rows.map((r) => r.title)).toEqual(["步骤 5", "步骤 4", "步骤 3", "步骤 2"]);
  expect(rows.map((r, i) => slotTarget(r, i + 1, true))).toEqual(["draft", "auto", "auto", "auto"]);
  expect(store.getItem(questSaveKey)).toBe("原快捷");
  expect((await readRows(false, store))[0]?.title).toBe("步骤 0");
  expect(store.map.size).toBe(6);
});

it("另一页更早的节点最后完成校验，只保留为该页的草稿，不挤掉最近三份备份", async () => {
  const store = memory();
  for (const n of [21, 22, 23]) await rotateAutomatic(store, slot(n), () => {}, n);
  const own = newDraftKey();
  const rotated = await rotateAutomatic(
    store,
    slot(15),
    () => {},
    15,
    (raw) => {
      writeDraft(store, own, raw, 15);
    },
  );
  expect(rotated).toBe(false);
  const rows = await readRows(true, store);
  expect(rows.map((row) => row.title)).toEqual(["步骤 23", "步骤 22", "步骤 21", "步骤 15"]);
  expect(rows[3]?.key).toBe(own);
  expect((await latestRecovery(store))?.title).toBe("步骤 23");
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

it("复制同一局、不同战役及旧版草稿可并存，迟到的备份不抢占继续入口", async () => {
  const store = memory();
  const a = newDraftKey(),
    b = newDraftKey();
  expect(a).not.toBe(b);
  writeDraft(store, draftKey, slot(2), 1);
  writeDraft(store, a, slot(14), 10);
  writeDraft(store, b, slot(15), 11);
  await rotateAutomatic(store, slot(10), () => {}, 5);
  expect((await latestRecovery(store))?.title).toBe("步骤 15");
  const rows = await readRows(true, store);
  expect(rows.map((r) => r.title)).toEqual(["步骤 15", "步骤 14", "步骤 10", "步骤 2"]);
  expect(rows.map((r) => slotTarget(r, 1, true))).toEqual(["draft", "draft", "auto", "draft"]);
  writeDraft(store, b, slot(16), 12);
  expect(() => removeDraft(store, b, rows[0]!.raw)).toThrow("草稿已变化");
  expect(() => removeDraft(store, rows[2]!.key, rows[2]!.raw)).toThrow();
  removeDraft(store, a, rows[1]!.raw);
  expect((await readRows(true, store)).map((r) => r.title)).toEqual([
    "步骤 16",
    "步骤 10",
    "步骤 2",
  ]);
});

it("压缩不会复活已收起的草稿、覆盖后续进度或改变时间与读回内容", async () => {
  const store = memory();
  const key = newDraftKey();
  const long = JSON.stringify({
    title: "夜行",
    save: { start: { seed: 23 }, commands: Array(2000).fill("继续") },
  });
  const write = () => writeDraft(store, key, long, 14);
  const raw = write();
  const loaded = { target: "draft", action: "load", step: 2000, origin: { key, raw } } as const;
  const stale = compactDraft(store, key, raw);
  writeDraft(store, key, slot(20), 20);
  await stale;
  expect((await latestRecovery(store))?.title).toBe("步骤 20");
  const pending = compactDraft(store, key, write());
  store.removeItem(key);
  await pending;
  expect(await latestRecovery(store)).toBeUndefined();
  expect(localSaveChange(loaded, store)).toContain("移除");
  await compactDraft(store, key, write());
  expect(localSaveChange(loaded, store)).toBeUndefined();
  expect(store.getItem(key)).toMatch(/^14\|ddbg-gzip-v1:/);
  expect(await latestRecovery(store)).toMatchObject({
    title: "夜行",
    progress: "种子 23 · 第 2000 步",
    save: JSON.stringify(JSON.parse(long).save),
  });
});

const longDraft = (branch: string) =>
  JSON.stringify({
    title: branch,
    save: { start: { seed: 27 }, commands: Array(3001).fill(branch.repeat(10)) },
  });

it("退出前同步保留原文，下次空闲时补压缩。相同步数的分支、时间和保护副本均保留", async () => {
  const store = memory();
  const a = newDraftKey(),
    b = newDraftKey(),
    retained = newDraftKey();
  const node = writeDraft(store, questSaveKey + ".auto.1", longDraft("节点"), 8);
  store.setItem(retained, node);
  const short = writeDraft(store, draftKey, slot(5), 9);
  for (const [key, name, time] of [
    [a, "进攻", 10],
    [b, "后退", 11],
  ] as const) {
    const json = longDraft(name);
    expect(writeRecoveryDraft(store, key, json, time, () => true, false)).toBe(true);
    expect(store.getItem(key)).toBe(time + "|" + json);
  }
  await compactStoredDrafts(store, () => store.getItem(b)!.startsWith("11|{"));
  expect(store.getItem(b)).toMatch(/^11\|ddbg-gzip-v1:/);
  expect(store.getItem(a)).toMatch(/^10\|\{/);
  await compactStoredDrafts(store, () => true);
  expect(store.getItem(a)).toMatch(/^10\|ddbg-gzip-v1:/);
  expect(store.getItem(retained)).toBe(node);
  expect(store.getItem(draftKey)).toBe(short);
  const rows = await readRows(true, store);
  expect(rows.map((r) => r.title)).toEqual(["后退", "进攻", "步骤 5", "节点"]);
  expect(rows[0]!.save).toEqual(JSON.stringify(JSON.parse(longDraft("后退")).save));
});

it("原文超额时压缩重试，进度变化、主动删除或跨页替换均取消迟到的写入", async () => {
  const store = memory();
  const key = newDraftKey();
  const original = store.setItem;
  store.setItem = (k, text) => {
    if (text.length > 10000) throw new DOMException("quota", "QuotaExceededError");
    original(k, text);
  };
  let current = true;
  const write = () => writeRecoveryDraft(store, key, longDraft("长档"), 20, () => current, true);
  expect(await write()).toBe(true);
  expect(store.getItem(key)).toMatch(/^20\|ddbg-gzip-v1:/);
  expect((await latestRecovery(store))?.title).toBe("长档");
  const old = writeDraft(store, key, slot(5), 5);
  const switched = write();
  current = false;
  expect(await switched).toBe(false);
  expect(store.getItem(key)).toBe(old);
  current = true;
  const deleted = write();
  removeDraft(store, key, old);
  expect(await deleted).toBe(false);
  expect(store.getItem(key)).toBeNull();
  const changed = write();
  const newer = writeDraft(store, key, slot(21), 21);
  expect(await changed).toBe(false);
  expect(store.getItem(key)).toBe(newer);
  store.setItem = () => {
    throw new DOMException("quota", "QuotaExceededError");
  };
  await expect(write()).rejects.toThrow("quota");
  expect(store.getItem(key)).toBe(newer);
});
