import "./web-catalogs";
import { it, expect } from "vitest";
import { basicQuests } from "../../../../packages/data/src/shared/quests/basic-quests";
import { roomMix } from "../../src/dungeon-sandbox/quest-setup/quest-card-field";
import { roomKindLabels } from "../../src/dungeon-sandbox/labels";
import { healLabel, provisionWarning } from "../../src/shared/provision-feedback";
import { lookupTrinketHalfRule } from "../../src/shared/card-rule-catalog";

it("任务简报逐项列出房间和未展开的随机数量", () => {
  for (const q of basicQuests) {
    const label = roomMix(q.id);
    expect(label).not.toMatch(/undefined|object Object/);
    for (const { kind, count } of q.distribution.counts)
      expect(label).toContain(roomKindLabels[kind] + " ×" + count);
    if (q.distribution.randomizeNonObjective)
      expect(label).toContain("随机非目标房 ×" + q.distribution.randomizeNonObjective);
  }
});
it("已有伤口也要预警被 Infirm 完全抵消的食物", () => {
  const hero = { wounds: 12, level: 2, quirkIds: ["quirk:p022"] };
  expect(healLabel(hero)).toContain("治疗 0");
  expect(provisionWarning(hero, "heal", 5)).toContain("减疗");
  expect(provisionWarning({ ...hero, quirkIds: [] }, "heal", 5)).toBeUndefined();
});
it("两种王冠正倒面使用各自一致的光照门槛", () => {
  for (const face of ["upright", "inverted"] as const) {
    expect(JSON.stringify(lookupTrinketHalfRule("trinket:p028", face)?.effectLines)).toContain(
      "光照 ≤ 3",
    );
    expect(JSON.stringify(lookupTrinketHalfRule("trinket:p035", face)?.effectLines)).toContain(
      "光照 ≥ 3",
    );
  }
});
