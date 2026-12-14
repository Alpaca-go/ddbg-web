import { describe, expect, it } from "vitest";
import {
  lookupDiseaseRule,
  lookupQuestRule,
  lookupQuirkRule,
  lookupResolveCardRule,
  lookupRoomRule,
  lookupTrinketHalfRule,
} from "./card-rule-catalog";

describe("card-rule-catalog 全四包卡面规则检索", () => {
  it("解析怪癖、疾病、意志卡与饰品正反半面语义效果", () => {
    const quirk = lookupQuirkRule("quirk:p001");
    expect(quirk).toMatchObject({ name: "Clotter", polarity: "positive" });
    expect(quirk!.effectLines.length).toBeGreaterThan(0);

    const disease = lookupDiseaseRule("disease:p001");
    expect(disease).toMatchObject({ name: "Black Plague" });
    expect(disease!.effectLines.length).toBeGreaterThan(0);

    const resolve = lookupResolveCardRule("virtue_affliction:p001");
    expect(resolve).toMatchObject({ name: "Stalwart", role: "virtue" });
    expect(resolve!.effectLines.length).toBeGreaterThan(0);

    const upright = lookupTrinketHalfRule("trinket:p001", "upright");
    const inverted = lookupTrinketHalfRule("trinket:p001", "inverted");
    expect(upright).toMatchObject({ name: "Accuracy Stone", level: 1, face: "upright" });
    expect(inverted).toMatchObject({ name: "Accuracy Stone", level: 1, face: "inverted" });
    expect(JSON.stringify(upright!.effectLines)).toContain("Acc+1");
    expect(JSON.stringify(inverted!.effectLines)).toContain("Acc-1");
  });

  it("解析四包普通与 Stygian 房间，自动过滤小地图占位行并保留语义规则句", () => {
    const ruins = lookupRoomRule("room:ruins:01");
    expect(ruins).toMatchObject({ name: "Ritual Chamber", location: "ruins", isStygian: false });
    expect(ruins!.ruleLines.some((l) => l.includes("Cornered"))).toBe(true);
    expect(ruins!.ruleLines.some((l) => l === "{occupancy_pips}")).toBe(false);

    const wealdStygian = lookupRoomRule("stygian_room:weald:01");
    expect(wealdStygian).toMatchObject({ name: "Fungal Spores", isStygian: true });
    expect(wealdStygian!.ruleLines.join(" ")).toContain("{blight} 3t");

    const warrens = lookupRoomRule("room:warrens:05");
    expect(warrens).toMatchObject({ name: "Dumped Shinies", location: "warrens" });
    expect(warrens!.summaryZh).toContain("Putrid Sewerage");
    expect(warrens!.ruleLines.join(" ")).toContain("{gold}");
  });

  it("解析核心与扩展任务卡的休息点、房间构成与特殊规则", () => {
    const core = lookupQuestRule("quest:p001");
    expect(core).toMatchObject({ name: "Scout Ahead", level: 1, restPoints: 8 });
    expect(core!.distribution.length).toBeGreaterThan(0);
    expect(core!.xpLine).toContain("Rooms cleared");

    const warrensHigher = lookupQuestRule("quest:warrens:p015");
    expect(warrensHigher).toMatchObject({ name: "Drums of Doom", level: 3, restPoints: 8 });
    expect(warrensHigher!.specialRuleLines.join(" ")).toContain("{guard} 4t");
    expect(warrensHigher!.specialRuleLines.join(" ")).toContain("{buff} 2t");
  });
});
