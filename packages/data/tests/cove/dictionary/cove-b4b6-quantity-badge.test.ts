import additions from "../../../dictionary/print-icon-additions.json";
import semantics from "../../../dictionary/icon-semantics-v1.json";
import { printIcon, printSourceIcon } from "../../../src/shared/print-icons";
import { distributionSource, footerDistributionLines } from "../../../src/cove/quests/quest-cards.parse";
import { describe, expect, it } from "vitest";

const B4 = "afe6664db9";
const B6 = "e473d2b695";
const MERGE_TARGET = printIcon("decor", 262);

function addition(iconId: string) {
  return additions.find((row) => row.iconId === iconId);
}

describe("Cove B4/B6 灰色数量角标并入 a2e7f1dd7b（Kyries 2026-12-03）", () => {
  it.each([
    [B4, 1094, "B4"],
    [B6, 1095, "B6"],
  ] as const)("%s（%s）保留指纹、decor key、merged_into 目标", (iconId, rank, label) => {
    const row = addition(iconId);
    expect(row, label).toBeDefined();
    expect(row!.iconId).toBe(iconId);
    expect(row!.rank).toBe(rank);
    expect(row!.status).toBe("decor");
    expect(row!.key).toBe("decor");
    expect(row!.kind).toBe("decor");
    expect(row!.notes).toContain("Kyries 2026-12-03");
    expect(row!.notes).toContain("不是分布 kind");
    expect(row!.notes).toContain(`merged_into=${MERGE_TARGET}`);
    expect(printIcon("decor", rank)).toBe(iconId);
  });

  it("icon-semantics decor 别名含 B4/B6，无独立 quantity 类 key", () => {
    const decor = semantics.keys.find((entry) => entry.key === "decor");
    expect(decor?.aliases).toEqual(expect.arrayContaining([B4, B6, MERGE_TARGET]));
    expect(semantics.keys.some((entry) => entry.key === B4 || entry.key === B6)).toBe(false);
  });

  it("任务底栏来源说明不把 B4/B6 记入待确认 hash", () => {
    const dark = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:7");
    const p10Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${B6}} 3`]);
    const p13Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${B4}} 1`]);
    expect(distributionSource(10, p10Footer)).not.toContain(B6);
    expect(distributionSource(13, p13Footer)).not.toContain(B4);
  });
});