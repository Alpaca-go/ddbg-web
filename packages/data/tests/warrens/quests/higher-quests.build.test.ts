import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { warrensHigherQuestsSchema } from "../../../src/warrens/quests/higher-quests";
import { buildWarrensHigherQuests } from "../../../src/warrens/quests/higher-quests.build";
import {
  loadNormalizedWarrensHigherQuests,
  writeNormalizedWarrensHigherQuests,
} from "../../../src/warrens/write";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensHigherQuests();

const raw = rawFileSchema.parse(read("extract/extension/warrens/raw/quest.json"));
const built = loadNormalizedWarrensHigherQuests();

describe("Warrens II／III 任务印刷目录", () => {
  it("重建结果与提交的 higher_quests.json 一致", () => {
    expect(
      warrensHigherQuestsSchema.parse(read("normalized/extension/warrens/higher_quests.json")),
    ).toEqual(built);
    expect(buildWarrensHigherQuests(raw)).toEqual(built);
  });

  it("II 级五张任务与 Deep in the Warrens 可出征", () => {
    expect(built.cards.filter((c) => c.runtimeReady).map((c) => c.id)).toEqual([
      "quest:warrens:p006",
      "quest:warrens:p007",
      "quest:warrens:p008",
      "quest:warrens:p009",
      "quest:warrens:p010",
      "quest:warrens:p011",
      "quest:warrens:p012",
      "quest:warrens:p013",
      "quest:warrens:p014",
      "quest:warrens:p015",
    ]);
    const mapping = built.cards.find((c) => c.id === "quest:warrens:p009")!;
    expect(mapping).toMatchObject({
      rulesVerified: true,
      pendingConfirmation: [],
      specialRuleLines: [],
      xp: { subject: "roomsCleared", per: 2 },
    });
    const carrion = built.cards.find((c) => c.id === "quest:warrens:p007")!;
    expect(carrion.distribution.counts).toEqual([
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 2 },
      { kind: "trap", count: 2 },
    ]);
    expect(carrion.xp).toEqual({ subject: "objectiveCleared", per: 1, cap: 3 });
    const ringleaders = built.cards.find((c) => c.id === "quest:warrens:p006")!;
    expect(ringleaders.specialRuleLines.join(" ")).toContain("Swine Skiver");
    expect(ringleaders.xp).toEqual({ subject: "swineSkiverSlain", per: 1, cap: 3 });
    expect(built.cards.filter((c) => !c.rulesVerified)).toHaveLength(0);
  });

  it("页码 p006–p015 与 ID 对齐", () => {
    const pages = built.cards.map((c) => c.source.page).sort((a, b) => a - b);
    expect(pages).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });
});
