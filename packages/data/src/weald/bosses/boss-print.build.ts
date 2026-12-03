import type { MonsterLargeCard } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import type { RawCard } from "../../shared/card-normalization";
import { printedLabels, unlabeledNumbers } from "../../shared/card-normalization";
import type { IconLookup } from "../../shared/icons";
import { resolveLines } from "../../shared/icons";
import { verifyWealdAttackPrint } from "../monsters/monster-print.build";

export function requireWealdBossFace(file: RawFile, id: string, side: "front" | "back") {
  const matches = file.cards.filter((card) => card.id === id && card.source_set === "extension");
  const face = matches[0]?.faces[side];
  const page = Number(/:p(\d+)$/.exec(id)?.[1]);
  if (
    matches.length !== 1 ||
    !face ||
    face.page !== page ||
    !face.file.includes("/MG_DD_06_EN_WEALD/") ||
    !face.file.endsWith(`_${side.toUpperCase()}.pdf`)
  )
    throw new Error(`Weald Boss 卡面来源漂移：${id} / ${side}`);
  return face;
}

/** 把同一面的原始图样视为占位符，保留图标所在的词间位置。 */
export function assertWealdBossPrintText(
  face: RawCard["faces"]["front"],
  label: string,
  ...fragments: string[]
): void {
  const compact = (text: string) =>
    text
      .replace(/\{icon:[0-9a-f]+\}/g, "{icon}")
      .replace(/\s+/g, "")
      .toLowerCase();
  const text = compact(face.lines.map((line) => line.text).join(" "));
  for (const fragment of fragments) {
    const expected = compact(fragment);
    const at = text.indexOf(expected);
    if (at < 0 || text.indexOf(expected, at + expected.length) >= 0)
      throw new Error(`Weald Boss 印刷字段缺失或重复：${label} / ${fragment}`);
  }
}

export function verifyWealdBossAttack(
  face: RawCard["faces"]["front"],
  source: MonsterLargeCard["skills"][number],
  rule: Parameters<typeof verifyWealdAttackPrint>[1],
  lookup: IconLookup,
  print?: Parameters<typeof verifyWealdAttackPrint>[3],
): void {
  const reasons = new Set<string>();
  const positions = new Set(face.icons.filter((icon) => !icon.decor).map(({ iconId }) => iconId));
  verifyWealdAttackPrint(
    {
      name: source.name,
      target: source.target ?? null,
      printed_labels: printedLabels(source),
      unlabeled_numbers: unlabeledNumbers(source, lookup, reasons),
      lines: resolveLines(source.lines_raw, lookup, reasons),
      effect_lines: resolveLines(source.effect_lines_raw, lookup, reasons),
    },
    rule,
    positions,
    print,
  );
}
