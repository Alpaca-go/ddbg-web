import type { RawCard } from "../../shared/card-normalization";
import { canonicalSemanticKey } from "../../shared/dictionary/icon-effects";
import type { NormalizedIcon, NormalizedMonsterLargeCard, Segment } from "../../shared/schema";
import type { WealdMonsterAttack } from "./monster-rules";
import { wealdMonsterEffectLine } from "./monster-effect-line";

const compact = (text: string) => text.replace(/\s+/g, "");

export function matchesMonsterPrintIcon(icon: NormalizedIcon, key: string): boolean {
  return (
    icon.naming === "unverified" ||
    (icon.key !== null && canonicalSemanticKey(icon.key) === canonicalSemanticKey(key))
  );
}

function iconIdOf(icon: NormalizedIcon | null | undefined): string | undefined {
  return icon && "iconId" in icon && typeof icon.iconId === "string" ? icon.iconId : undefined;
}

function rawPrintSignature(line: readonly Segment[]): string {
  return compact(
    line
      .map((segment) =>
        segment.type === "text" ? segment.text : `{${iconIdOf(segment.icon) ?? segment.icon.key}}`,
      )
      .join(""),
  );
}

/** 从已核准语义核对可读印刷字段，从当前卡面生成旧目录的印刷签名。 */
export function verifyWealdAttackPrint(
  skill: Pick<
    NormalizedMonsterLargeCard["skills"][number],
    "name" | "target" | "lines" | "effect_lines" | "printed_labels" | "unlabeled_numbers"
  >,
  entry: Omit<WealdMonsterAttack, "crit" | "criticalDamage" | "acc" | "damage"> & {
    crit?: number;
    criticalDamage?: number;
    acc?: number;
    damage?: number;
  },
  frontIcons: ReadonlySet<string>,
  print: { effect?: string; range?: string } = {},
): string[] {
  const number = (label: string) =>
    skill.unlabeled_numbers.find(
      (item) => item.anchor.type === "printed_label" && item.anchor.label === label,
    )?.numeric;
  const [header] = skill.lines;
  const labelled = Number(entry.crit !== undefined) + Number(entry.acc !== undefined);
  const labelNumbers =
    Number(entry.criticalDamage !== undefined) + Number(entry.damage !== undefined);
  const printedEffects = skill.lines.slice(labelled === 0 ? 1 : 2);
  const [badge, skillName, rangeIcon, ...targetSegments] = header ?? [];
  const name = compact(`${entry.slot} ${entry.name}`);
  const target = compact(entry.target);
  const rangeText = print.range ?? String(entry.range);
  const expectedEffect = print.effect ?? wealdMonsterEffectLine(entry);
  const heading = skillName?.type === "text" ? compact(skillName.text) : "";
  const targeting = compact(
    targetSegments.map((segment) => (segment.type === "text" ? segment.text : "")).join(""),
  );
  // 有的卡把优先级印在技能名之后，有的和射程数字同处右侧栏。
  const headingMatches =
    (heading === name && (targeting === target + rangeText || targeting === rangeText + target)) ||
    (heading === name + target && targeting === rangeText);
  const ranges = skill.unlabeled_numbers.filter((item) => item.anchor.type === "beside_icon");
  const range = ranges[0];
  const targetIcons = targetSegments.filter((segment) => segment.type === "icon");
  const rawSignatures = skill.effect_lines.map(rawPrintSignature);
  const expectedIcons = Array.from(expectedEffect.matchAll(/\{([^}]+)\}/g), (match) => match[1]!);
  const effectLine = skill.effect_lines[0] ?? [];
  let iconIndex = 0;
  const actualEffect = compact(
    effectLine
      .map((segment) => {
        if (segment.type === "text") return segment.text;
        const key = expectedIcons[iconIndex++];
        const id = iconIdOf(segment.icon);
        return key &&
          (id === undefined || frontIcons.has(id)) &&
          matchesMonsterPrintIcon(segment.icon, key)
          ? `{${key}}`
          : "{unexpected}";
      })
      .join(""),
  );

  const rangeId = rangeIcon?.type === "icon" ? iconIdOf(rangeIcon.icon) : undefined;
  const leftId =
    range?.anchor.type === "beside_icon" && range.anchor.left_icon
      ? iconIdOf(range.anchor.left_icon)
      : undefined;

  if (
    badge?.type !== "icon" ||
    !matchesMonsterPrintIcon(badge.icon, "skill_number") ||
    !headingMatches ||
    skill.name !== entry.name ||
    skill.printed_labels.length !== labelled ||
    skill.unlabeled_numbers.length !== labelNumbers + 1 ||
    compact(skill.target ?? "") !== compact(entry.target) ||
    skill.printed_labels.find((label) => label.label === "Crit")?.value !== entry.crit ||
    skill.printed_labels.find((label) => label.label === "Acc")?.value !== entry.acc ||
    number("Crit") !== entry.criticalDamage ||
    number("Acc") !== entry.damage ||
    ranges.length !== 1 ||
    range?.text !== rangeText ||
    range.numeric !== (print.range === undefined ? entry.range : null) ||
    range.anchor.type !== "beside_icon" ||
    range.anchor.inside_icon !== null ||
    rangeIcon?.type !== "icon" ||
    (rangeId !== undefined && !frontIcons.has(rangeId)) ||
    !matchesMonsterPrintIcon(rangeIcon.icon, "range") ||
    (rangeId !== undefined && leftId !== rangeId) ||
    targetIcons.length !== entry.targets ||
    targetIcons.some((segment) => !matchesMonsterPrintIcon(segment.icon, "target_hero")) ||
    skill.effect_lines.length !== (expectedEffect ? 1 : 0) ||
    actualEffect !== expectedEffect ||
    JSON.stringify(printedEffects.map(rawPrintSignature)) !== JSON.stringify(rawSignatures)
  )
    throw new Error(`Weald 技能卡面漂移：${entry.cardId} / ${entry.slot}`);
  return expectedEffect ? [actualEffect] : [];
}

export function verifyWealdDefencePrint(
  card: NormalizedMonsterLargeCard,
  front: RawCard["faces"]["front"],
  resistance: "blight" | "stun",
): void {
  // 五张核准正面中，唯一抗性位于栏标题下方。用提取坐标定位此栏。
  const placements = front.icons.filter(
    ({ bbox: [x1, y1, x2, y2], decor }) =>
      !decor && x1 >= 5 && x2 <= 18 && (y1 + y2) / 2 >= 33 && (y1 + y2) / 2 <= 39,
  );
  const icon = card.resistances[0];
  const id = icon ? iconIdOf(icon) : undefined;
  if (
    card.resistances.length !== 1 ||
    card.immunities.length !== 0 ||
    placements.length !== 1 ||
    !icon ||
    (id !== undefined && placements[0]?.iconId !== id) ||
    !matchesMonsterPrintIcon(icon, resistance)
  )
    throw new Error(`Weald 抗性或免疫栏漂移：${card.id}`);
}
