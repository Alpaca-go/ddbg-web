import { printSourceIcon } from "../../shared/print-icons";
import type { CoveMonsterAttack } from "./monster-rulings";
import type { coveMonsterProfileSchema } from "../../shared/monsters/cove-compatibility";
import type { z } from "zod";

const rangeIconId = printSourceIcon(
  "extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:14",
);

type CoveProfile = z.infer<typeof coveMonsterProfileSchema>;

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
      .map((segment) =>
        segment.type === "text" ? segment.text : `{${segment.icon.iconId ?? "missing"}}`,
      )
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

/** R-COVE-230：对照已核准的印刷字段。 */
export function matchesCoveAttackPrint(skill: PrintedAttack, entry: CoveMonsterAttack): boolean {
  const number = (label: string) =>
    skill.unlabeled_numbers.find(
      (item) => item.anchor.type === "printed_label" && item.anchor.label === label,
    )?.numeric;
  const ranges = skill.unlabeled_numbers.filter(
    (item) =>
      item.anchor.type === "beside_icon" &&
      item.anchor.left_icon?.iconId === rangeIconId &&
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

export function matchesCoveDefencePrint(
  card: {
    readonly resistances: readonly PrintedIcon[];
    readonly immunities: readonly PrintedIcon[];
  },
  profile: CoveProfile,
): boolean {
  const resistanceIds = card.resistances.map((icon) => icon.iconId);
  const immunityIds = card.immunities.map((icon) => icon.iconId);
  return (
    resistanceIds.length === profile.resistanceIcons.length &&
    immunityIds.length === profile.immunityIcons.length &&
    profile.resistanceIcons.every((iconId, index) => resistanceIds[index] === iconId) &&
    profile.immunityIcons.every((iconId, index) => immunityIds[index] === iconId)
  );
}
