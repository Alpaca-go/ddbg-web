import { canonicalSemanticKey } from "../../shared/dictionary/icon-effects";
import type { NormalizedTrinketCard } from "../../shared/schema";

/** 完整印刷双面语义绑定；所有图标统一按表 A 规范语义 key 核对，不再硬编码印刷哈希。 */
export const CORE_TRINKET_BINDINGS = {
  "trinket:p001": {
    name: "Accuracy Stone",
    level: 1,
    faces: () => ['[["Acc+1"]]', '[["Acc-1"]]'] as const,
  },
  "trinket:p002": {
    name: "Archer’s Ring",
    level: 1,
    faces: () => ['[["Acc+2 when in ","{stance_ranged}"]]', '[["Acc-1"]]'] as const,
  },
  "trinket:p003": {
    name: "Bleed Charm",
    level: 1,
    faces: () =>
      [
        '[["When you hit with a Skill"],["inflict an additional 2 ","{bleed}"," 2t"]]',
        '[["-1t to a Condition you are causing"]]',
      ] as const,
  },
  "trinket:p004": {
    name: "Blight Charm",
    level: 1,
    faces: () =>
      [
        '[["When you hit with a Skill"],["inflict an additional 2 ","{blight}"," 2t"]]',
        '[["-1t to a Condition you are causing"]]',
      ] as const,
  },
  "trinket:p005": {
    name: "Caution Cloak",
    level: 1,
    faces: () => ['[["Scout without suffering any"]]', '[["{light}"," -1"]]'] as const,
  },
  "trinket:p006": {
    name: "Critical Stone",
    level: 1,
    faces: () => ['[["Crit+2"]]', '[["Acc-2"]]'] as const,
  },
  "trinket:p007": {
    name: "Damage Stone",
    level: 1,
    faces: () =>
      ['[["{damage}"," +3"]]', '[["When you take Damage:"],["suffer 2 ","{wound}"]]'] as const,
  },
  "trinket:p008": {
    name: "Debuff Charm",
    level: 1,
    faces: () =>
      [
        '[["When you hit with a Skill"],["inflict an additional ","{debuff}"," 2t"]]',
        '[["-1t to a Condition you are causing"]]',
      ] as const,
  },
  "trinket:p009": {
    name: "Sage’s Book",
    level: 1,
    faces: () => ['[["Acc+2 when in ","{stance_support}"]]', '[["Acc-1"]]'] as const,
  },
  "trinket:p010": {
    name: "Speed Stone",
    level: 1,
    faces: () =>
      [
        '[["+ ","{speed}"," or ","{dodge}"," +1"]]',
        '[["- ","{speed}"," or ","{dodge}"," -1"]]',
      ] as const,
  },
  "trinket:p011": {
    name: "Stun Charm",
    level: 1,
    faces: () =>
      [
        '[["When you hit with a skill"],["inflict an additional ","{stun}"," 1t"]]',
        '[["-1t to a Condition you are causing"]]',
      ] as const,
  },
  "trinket:p012": {
    name: "Survival Guide",
    level: 1,
    faces: () =>
      [
        '[["When exploring:"],["ignore a ","{trap}"," or ","{hunger}"]]',
        '[["When exploring, turn"],["an Exploration Die that"],["is not a ","{trap}"," , to ","{trap}"]]',
      ] as const,
  },
  "trinket:p013": {
    name: "Warrior’s Bracer",
    level: 1,
    faces: () => ['[["Acc+2 Acc when in"]]', '[["Acc-1"]]'] as const,
    frontStance: () => ({ key: "stance_aggressive" }) as const,
  },
  "trinket:p014": {
    name: "Warrior’s Cap",
    level: 1,
    faces: () => ['[["Acc+2 when in ","{stance_defensive}"]]', '[["Acc-1"]]'] as const,
  },
  "trinket:p015": {
    name: "Bloodthirst Ring",
    level: 2,
    faces: () =>
      [
        '[["Consume one ","{food}"," and ","{heal}"," 10 ","{heal}"]]',
        '[["When hit: Suffer 3 ","{bleed}"," 2t"]]',
      ] as const,
  },
  "trinket:p016": {
    name: "Book of Constitution",
    level: 2,
    faces: () =>
      [
        '[["When you suffer a ","{disease}"],["discard it immediately"]]',
        '[["- ","{speed}"," ","{speed}"]]',
      ] as const,
  },
  "trinket:p017": {
    name: "Book of Holiness",
    level: 2,
    faces: () => ['[["{stress}"," -3"]]', '[["Turn a hit against you into a Crit."]]'] as const,
  },
  "trinket:p018": {
    name: "Book of Relaxation",
    level: 2,
    faces: () => ['[["{stress}"," -2"]]', '[["{dodge}"," -2"]]'] as const,
  },
  "trinket:p019": {
    name: "Camouflage Cloak",
    level: 2,
    faces: () =>
      [
        '[["{dodge}"," +2 if ","{light}"," is 3"],["{compare_gte}"," <"]]',
        '[["When hit: Suffer ","{stun}"," 1t"]]',
      ] as const,
  },
  "trinket:p020": {
    name: "Chirurgeon’s Charm",
    level: 2,
    faces: () =>
      [
        '[["When healing: heal ","{heal}"," +2 ","{heal}"]]',
        '[["When healed: recieve ","{heal}"," -4 ","{heal}"]]',
      ] as const,
  },
  "trinket:p021": {
    name: "Dark Bracer",
    level: 2,
    faces: () =>
      [
        '[["Crit+2 if ","{light}"," ","{compare_lte}"," < 3"]]',
        '[["{compare_gte}"," <"],["When a Skill Hits the Target:"],["if ","{light}"," 3 Deal no ","{damage}"," ."]]',
      ] as const,
  },
  "trinket:p022": {
    name: "Protective Padlock",
    level: 2,
    faces: () =>
      [
        '[["When hit: Suffer half the"],["{damage}"," X rounded up"]]',
        '[["- ","{speed}"]]',
      ] as const,
  },
  "trinket:p023": {
    name: "Bloodcourse Medallion",
    level: 2,
    faces: () =>
      [
        '[["When healed, receive ","{heal}"," ","{heal}"," 4"]]',
        '[["When hit: Suffer 1 ","{bleed}"," 3t"]]',
      ] as const,
  },
  "trinket:p024": {
    name: "Camper’s Helmet",
    level: 2,
    faces: () =>
      ['[["When Camping, roll 2 ","{provisions}"]]', '[["{stress}"," +1 when Scouting"]]'] as const,
  },
  "trinket:p025": {
    name: "Fortunate Armlet",
    level: 2,
    faces: () => ['[["Acc+1 and Crit+1"]]', '[["{stress}"," +1"]]'] as const,
  },
  "trinket:p026": {
    name: "Solar Bracer",
    level: 2,
    faces: () =>
      [
        '[["Crit+2 if ","{light}"," 3"],["{compare_lte}"," <"]]',
        '[["When a Skill Hits the Target:"],["if ","{light}"," ","{compare_gte}"," < 3 Deal no ","{damage}"," ."]]',
      ] as const,
  },
  "trinket:p027": {
    name: "Berserk Charm",
    level: 3,
    faces: () => ['[["Gain +1 Action"]]', '[["{stress}"," +1"]]'] as const,
  },
  "trinket:p028": {
    name: "Dark Crown",
    level: 3,
    faces: () =>
      [
        '[["{stress}"," -9 if ","{light}"," ","{compare_lte}"," < 3"]]',
        '[["When the result is determined,"],["-2 Virtue Chance if ","{light}"," ","{compare_gte}"," < 3"]]',
      ] as const,
  },
  "trinket:p029": {
    name: "Fasting Seal",
    level: 3,
    faces: () => ['[["{dodge}"," +5"]]', '[["Consume a ","{food}"," gaining no effect"]]'] as const,
  },
  "trinket:p030": {
    name: "Recovery Charm",
    level: 3,
    faces: () => ['[["{heal}"," ","{heal}"," 9"]]', '[["{stress}"," +2"]]'] as const,
  },
  "trinket:p031": {
    name: "Sniper’s Ring",
    level: 3,
    faces: () =>
      [
        '[["Crit+4 if in ","{stance_ranged}"]]',
        '[["Acc-2 if not in ","{stance_ranged}"]]',
      ] as const,
  },
  "trinket:p032": {
    name: "Warrior’s Ring",
    level: 3,
    faces: () =>
      [
        '[["Crit+4 if in ","{stance_aggressive}"]]',
        '[["Acc-2 if not in ","{stance_aggressive}"]]',
      ] as const,
  },
  "trinket:p033": {
    name: "Defender’s Ring",
    level: 3,
    faces: () =>
      [
        '[["Crit+4 if in ","{stance_defensive}"]]',
        '[["Acc-2 if not in ","{stance_defensive}"]]',
      ] as const,
  },
  "trinket:p034": {
    name: "Scholar’s Ring",
    level: 3,
    faces: () =>
      [
        '[["Crit+4 if in ","{stance_support}"]]',
        '[["Acc-2 if not in ","{stance_support}"]]',
      ] as const,
  },
  "trinket:p035": {
    name: "Solar Crown",
    level: 3,
    faces: () =>
      [
        '[["{stress}"," -3 if 3"],["{compare_lte}"," < ","{light}"]]',
        '[["{compare_gte}"," < ","{light}"],["When the result is determined,"],["-2 Virtue Chance if 3"]]',
      ] as const,
  },
  "trinket:p036": {
    name: "Book of Sanity",
    level: 3,
    faces: () => ['[["{stress}"," -4"]]', '[["Suffer ","{damage}"," 6"]]'] as const,
  },
  "trinket:p037": {
    name: "Candle of Life",
    level: 3,
    faces: () =>
      [
        '[["You and every Hero in"],["the same Area ","{heal}"," ","{heal}"," 6"]]',
        '[["{light}"," -2"]]',
      ] as const,
  },
  "trinket:p038": {
    name: "Cleansing Crystal",
    level: 3,
    faces: () =>
      [
        '[["Remove all ","{bleed}"," , ","{blight}"," , ","{debuff}"," , ","{stun}"," , ","{mark}"],["from all Heroes"]]',
        '[["Gain a ","{negative_quirk}"]]',
      ] as const,
  },
} as const;
export type CoreTrinketId = keyof typeof CORE_TRINKET_BINDINGS;
export const CORE_TRINKET_IDS = Object.keys(CORE_TRINKET_BINDINGS) as CoreTrinketId[];

export function hasReviewedCoreTrinketIdentity(
  card: NormalizedTrinketCard | undefined,
  id: CoreTrinketId,
): boolean {
  const binding = CORE_TRINKET_BINDINGS[id];
  return (
    !!card &&
    card.id === id &&
    !!binding &&
    card.name === binding.name &&
    card.level === binding.level &&
    !card.verification.unverified
  );
}

const confirmed = (naming: string) => naming === "confirmed" || naming === "confirmed_rulebook";

/** 按表 A 规范语义校验饰品双面核准内容。 */
export function matchesCoreTrinketPrint(card: NormalizedTrinketCard, id: CoreTrinketId): boolean {
  const binding = CORE_TRINKET_BINDINGS[id];
  const faces = binding.faces();
  return (
    card.id === id &&
    !card.verification.unverified &&
    card.name === binding.name &&
    card.level === binding.level &&
    [card.upright_half, card.inverted_half].every(
      (half, index) =>
        half.name === card.name &&
        half.level === card.level &&
        half.printed_rotation === (index ? 180 : 0) &&
        half.effect_lines.every((line) =>
          line.every((segment) => segment.type === "text" || confirmed(segment.icon.naming)),
        ) &&
        JSON.stringify(
          half.effect_lines.map((line) =>
            line.map((segment) =>
              segment.type === "text"
                ? segment.text
                : `{${segment.icon.key ? canonicalSemanticKey(segment.icon.key) : "unverified"}}`,
            ),
          ),
        ) === faces[index],
    )
  );
}

/** p025 反面压力图标的核准状态须与整面签名同时匹配。 */
export function matchesFortunateArmletPrint(card: NormalizedTrinketCard): boolean {
  const glyph = card.inverted_half.effect_lines[0]?.[0];
  return (
    matchesCoreTrinketPrint(card, "trinket:p025") &&
    glyph?.type === "icon" &&
    glyph.icon.status === "confirmed"
  );
}

/** p013 的姿态图标没有进入印刷效果行，需单独核对正面姿态语义。 */
export function matchesBracerFrontStance(card: NormalizedTrinketCard): boolean {
  const { key } = CORE_TRINKET_BINDINGS["trinket:p013"].frontStance();
  const stanceIcons = card.front_icons.filter(
    (icon) => icon.key && canonicalSemanticKey(icon.key).startsWith("stance_"),
  );
  return (
    stanceIcons.length === 1 &&
    stanceIcons.some(
      (icon) =>
        icon.key !== null && canonicalSemanticKey(icon.key) === key && confirmed(icon.naming),
    )
  );
}
