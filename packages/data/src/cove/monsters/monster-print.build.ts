import { resolveGlyphEffect } from "../../shared/dictionary/glyph-map";
import type { CoveMonsterAttack } from "./monster-rules";
import type { coveMonsterProfileSchema } from "../../shared/monsters/cove-compatibility";
import type { z } from "zod";

type CoveProfile = z.infer<typeof coveMonsterProfileSchema>;

function semanticKeyOfGlyph(iconId: string | undefined): string | null {
  if (!iconId) return null;
  const resolved = resolveGlyphEffect(iconId);
  return resolved.kind === "semantic" ? resolved.effect.key : null;
}

function coveEffectSignatures(
  lines: readonly (readonly (
    | { readonly type: "text"; readonly text: string }
    | {
        readonly type: "icon";
        readonly icon: { readonly iconId?: string };
      }
  )[])[],
) {
  return lines.map((line) =>
    line
      .map((segment) => {
        if (segment.type === "text") return segment.text;
        const key = semanticKeyOfGlyph(segment.icon.iconId);
        return `{${key ?? `unverified:${segment.icon.iconId ?? "missing"}`}}`;
      })
      .join("")
      .replace(/\s+/g, ""),
  );
}

type PrintedIcon = { readonly iconId?: string };
type PrintedAttack = {
  readonly name?: string;
  readonly target?: string | null;
  readonly printed_labels: readonly { readonly label: string; readonly value: number | null }[];
  readonly unlabeled_numbers: readonly {
    readonly numeric: number | null;
    readonly anchor:
      | { readonly type: "printed_label"; readonly label: string }
      | {
          readonly type: "beside_icon";
          readonly left_icon: PrintedIcon | null;
          readonly inside_icon: PrintedIcon | null;
        };
  }[];
  readonly effect_lines: Parameters<typeof coveEffectSignatures>[0];
};

/** 对照经表 B → 表 A 归类的印刷字段。 */
export function matchesCoveAttackPrint(skill: PrintedAttack, entry: CoveMonsterAttack): boolean {
  const number = (label: string) =>
    skill.unlabeled_numbers.find(
      (item) => item.anchor.type === "printed_label" && item.anchor.label === label,
    )?.numeric;
  const ranges = skill.unlabeled_numbers.filter(
    (item) =>
      item.anchor.type === "beside_icon" &&
      semanticKeyOfGlyph(item.anchor.left_icon?.iconId) === "range" &&
      item.anchor.inside_icon === null,
  );
  const signatures = entry.effectSignatures ? coveEffectSignatures(skill.effect_lines) : undefined;
  const signatureOk =
    signatures === undefined
      ? skill.effect_lines.length === 0
      : JSON.stringify(signatures) === JSON.stringify(entry.effectSignatures);
  const hasCombat =
    entry.crit !== undefined &&
    entry.criticalDamage !== undefined &&
    entry.acc !== undefined &&
    entry.damage !== undefined;
  if (hasCombat) {
    return (
      skill.name === entry.name &&
      (skill.target?.replace(/\s+/g, "") ?? "") === entry.target.replace(/\s+/g, "") &&
      skill.printed_labels.find((label) => label.label === "Crit")?.value === entry.crit &&
      skill.printed_labels.find((label) => label.label === "Acc")?.value === entry.acc &&
      number("Crit") === entry.criticalDamage &&
      number("Acc") === entry.damage &&
      (entry.range === undefined || (ranges.length === 1 && ranges[0]?.numeric === entry.range)) &&
      signatureOk
    );
  }
  return (
    skill.name === entry.name &&
    (skill.target?.replace(/\s+/g, "") ?? "") === entry.target.replace(/\s+/g, "") &&
    (entry.range === undefined || (ranges.length <= 1 && ranges[0]?.numeric === entry.range)) &&
    signatureOk
  );
}

function sameSemanticKeySet(
  icons: readonly PrintedIcon[],
  expectedKinds: readonly string[],
  hasShuffle: boolean | undefined,
): boolean {
  const actual = icons.map((icon) => semanticKeyOfGlyph(icon.iconId));
  if (actual.some((key) => key === null)) return false;
  const expected = [...expectedKinds, ...(hasShuffle ? ["shuffle"] : [])];
  if (actual.length !== expected.length) return false;
  return JSON.stringify([...(actual as string[])].sort()) === JSON.stringify([...expected].sort());
}

export function matchesCoveDefencePrint(
  card: {
    readonly resistances: readonly PrintedIcon[];
    readonly immunities: readonly PrintedIcon[];
  },
  profile: CoveProfile,
): boolean {
  return (
    sameSemanticKeySet(card.resistances, profile.resistances, profile.shuffleResist) &&
    sameSemanticKeySet(card.immunities, profile.immunities, profile.shuffleImmune)
  );
}
