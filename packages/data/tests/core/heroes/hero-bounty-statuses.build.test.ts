import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../src/core/write";
import { applyHeroBountyStatuses } from "../../../src/core/heroes/annotations";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";

const file = loadNormalizedCorebox().hero_skill,
  cards = file.cards;
const mark = cards.find((c) => c.id === "hero_skill:core:h03:p046")!;
const caltrops = cards.find((c) => c.id === "hero_skill:core:h03:p061")!;
const effects = (card: typeof mark) =>
  card.rules?.statuses!.map(({ scope, kind, duration, ...rest }) => [
    scope,
    kind,
    duration,
    "amount" in rest ? rest.amount : null,
  ]);
it("三张高等级卡逐卡核图，来源漂移不放行", () => {
  const bounty = cards.find((c) => c.id === "hero_skill:core:h03:p044")!;
  expect(bounty.printed_labels).toContainEqual({ label: "Acc", raw: "Acc 1O", value: 10 });
  expect(bounty.unlabeled_numbers).toContainEqual({
    text: "8",
    numeric: 8,
    anchor: { type: "printed_label", label: "Acc" },
  });
  expect(effects(cards.find((c) => c.id === "hero_skill:core:h03:p048")!)).toEqual([
    ["target", "mark", 3, null],
    ["target", "debuff", 3, null],
    ["self", "buff", 3, null],
  ]);
  expect(effects(cards.find((c) => c.id === "hero_skill:core:h03:p063")!)).toEqual([
    ["target", "bleed", 3, 3],
    ["target", "debuff", 3, null],
  ]);
  const bad = structuredClone(cards);
  bad.find((c) => c.id === bounty.id)!.printed_labels.find((l) => l.label === "Acc")!.value = 11;
  expect(() => applyHeroBountyStatuses(bad)).toThrow(/Collect Bounty II/);
});
it("两卡完整状态黄金值；Mark射程0–2、Caltrops伤害数字不混入Bleed", () => {
  expect(effects(mark)).toEqual([
    ["target", "mark", 3, null],
    ["target", "debuff", 2, null],
    ["self", "buff", 2, null],
  ]);
  expect(effects(caltrops)).toEqual([
    ["target", "bleed", 3, 2],
    ["target", "debuff", 1, null],
  ]);
  expect(mark.rules?.range).toEqual({ min: 0, max: 2, source: "print_front" });
  expect(caltrops.printed_labels.map((l) => [l.label, l.value])).toEqual([
    ["Crit", 1],
    ["Acc", 9],
  ]);
});
it("仅目标效果段修正语义，图标ID/原清单/未命名数字/全局词典保持原样", () => {
  const dictionary = iconDictionarySchema.parse(
    JSON.parse(
      readFileSync(
        new URL("../../../dictionary/icon-dictionary-v1.8.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  const buff329 = dictionary.icons.find((i) => i.rank === 329 && i.key === "buff")!.iconId;
  const buff86 = dictionary.icons.find((i) => i.rank === 86 && i.key === "buff")!.iconId;
  expect(dictionary.icons.find((i) => i.iconId === buff329)!.key).toBe("buff");
  for (const c of [mark, caltrops]) {
    expect(c.front_icons.find((i) => i.iconId === buff329)!.key).toBe("buff");
    expect(
      c.effect_lines[0]!.find((s) => s.type === "icon" && s.icon.iconId === buff329),
    ).toMatchObject({ type: "icon", icon: { key: "debuff", iconId: buff329 } });
    expect(
      c.unlabeled_numbers.filter((n) => /t$/.test(n.text)).every((n) => n.numeric === null),
    ).toBe(true);
  }
  expect(
    mark.effect_lines[1]!.find((s) => s.type === "icon" && s.icon.iconId === buff86),
  ).toMatchObject({ type: "icon", icon: { key: "buff" } });
});
it("生成可重复且不突变、不触碰其余五张I技能或其他卡", () => {
  const before = structuredClone(cards),
    again = applyHeroBountyStatuses(cards);
  expect(again).toEqual(cards);
  expect(cards).toEqual(before);
  for (const [i, c] of cards.entries())
    if (
      ![
        mark.id,
        caltrops.id,
        "hero_skill:core:h03:p044",
        "hero_skill:core:h03:p048",
        "hero_skill:core:h03:p063",
      ].includes(c.id)
    )
      expect(again[i]).toBe(c);
  expect(file).toEqual(
    JSON.parse(
      readFileSync(new URL("../../../normalized/corebox/hero_skill.json", import.meta.url), "utf8"),
    ),
  );
});
it("限定身份、印刷数值、整行、图标与射程漂移原子拒绝，缺卡/重复卡也不接受", () => {
  for (const id of [mark.id, caltrops.id])
    for (const mutate of [
      (c: typeof mark) => {
        c.name = "Wrong";
      },
      (c: typeof mark) => {
        c.hero = "VESTAL";
      },
      (c: typeof mark) => {
        c.level = 2;
      },
      (c: typeof mark) => {
        c.pages = [99];
      },
      (c: typeof mark) => {
        if ("back_level" in c) c.back_level = 2;
      },
      (c: typeof mark) => {
        c.printed_labels[0]!.value = 8;
      },
      (c: typeof mark) => {
        c.effect_lines[0]!.push({ type: "text", text: "extra" });
      },
      (c: typeof mark) => {
        const s = c.effect_lines[0]!.find(
          (seg) => seg.type === "icon" && seg.icon.key === "debuff",
        )!;
        if (s.type === "icon") s.icon.iconId = "0".repeat(10);
      },
      (c: typeof mark) => {
        const s = c.effect_lines[0]!.find((s) => s.type === "icon")!;
        if (s.type === "icon") s.icon.naming = "unverified";
      },
    ]) {
      const changed = structuredClone(cards);
      mutate(changed.find((c) => c.id === id)!);
      expect(() => applyHeroBountyStatuses(changed)).toThrow(/限定减益图标|赏金猎人/);
    }
  expect(() => applyHeroBountyStatuses(cards.filter((c) => c.id !== mark.id))).toThrow(/唯一/);
  expect(() => applyHeroBountyStatuses([...cards, mark])).toThrow(/唯一/);
  const changed = structuredClone(cards),
    range = changed.find((c) => c.id === mark.id)!.unlabeled_numbers.find((n) => n.text === "0-2")!;
  range.text = "0-3";
  expect(() => applyHeroBountyStatuses(changed)).toThrow(/射程/);
});
