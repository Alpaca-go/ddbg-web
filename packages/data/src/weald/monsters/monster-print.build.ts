import type { RawCard } from "../../shared/card-normalization";
import type { NormalizedIcon, NormalizedMonsterLargeCard, Segment } from "../../shared/schema";
import type { WealdMonsterAttack } from "./monster-rulings";

const compact = (text: string) => text.replace(/\s+/g, "");

function matchesIcon(icon: NormalizedIcon, key: string): boolean {
  return icon.naming === "unverified" || (icon.naming !== "decor" && icon.key === key);
}

function printSignature(line: readonly Segment[]): string {
  return compact(
    line
      .map((segment) => (segment.type === "text" ? segment.text : `{${segment.icon.iconId}}`))
      .join(""),
  );
}

/** R-230：这批卡的附加效果共用一条解析行，Self 和目标由各自的箭头定位。 */
function expectedEffectLine(entry: WealdMonsterAttack): string {
  let line = "";
  let scope: "self" | "target" | undefined;
  if (entry.summon) {
    const name =
      entry.summon.cardId === "monster_medium:weald:p001" ? "Ectoplasm" : "Large Ectoplasm";
    line = `{target_effects}{summon}${entry.summon.count}${name}`;
    scope = "target";
  }
  for (const effect of entry.effects ?? []) {
    const nextScope = effect.type === "damageBonus" ? "target" : effect.scope;
    line +=
      scope === nextScope ? "," : nextScope === "self" ? "{self_effects}Self" : "{target_effects}";
    scope = nextScope;
    switch (effect.type) {
      case "status":
        line += `${effect.amount ?? ""}{${effect.kind}}${effect.duration}t`;
        break;
      case "stress":
        line += `{stress}+${effect.amount}`;
        break;
      case "disease":
        line += "{disease}";
        break;
      case "shuffle":
        line += `{shuffle}${effect.direction === "push" ? "Push" : "Pull"}${effect.distance}`;
        break;
      case "damageBonus":
        line += `{damage}+${effect.amount}vs{mark}`;
        break;
      default:
        throw new Error(`Weald R-230 效果原语没有印刷位置：${entry.cardId} / ${entry.slot}`);
    }
  }
  return compact(line);
}

/** 从已核准语义核对可读印刷字段，从当前卡面生成旧目录的印刷签名。 */
export function verifyWealdAttackPrint(
  skill: NormalizedMonsterLargeCard["skills"][number],
  entry: WealdMonsterAttack,
  frontIcons: ReadonlySet<string>,
): string[] {
  const number = (label: string) =>
    skill.unlabeled_numbers.find(
      (item) => item.anchor.type === "printed_label" && item.anchor.label === label,
    )?.numeric;
  const [header, , ...printedEffects] = skill.lines;
  const [badge, skillName, rangeIcon, ...targetSegments] = header ?? [];
  const name = compact(`${entry.slot} ${entry.name}`);
  const target = compact(entry.target);
  const heading = skillName?.type === "text" ? compact(skillName.text) : "";
  const targeting = compact(
    targetSegments.map((segment) => (segment.type === "text" ? segment.text : "")).join(""),
  );
  // 有的卡把优先级印在技能名之后，有的和射程数字同处右侧栏。
  const headingMatches =
    (heading === name &&
      (targeting === target + entry.range || targeting === entry.range + target)) ||
    (heading === name + target && targeting === String(entry.range));
  const ranges = skill.unlabeled_numbers.filter((item) => item.anchor.type === "beside_icon");
  const range = ranges[0];
  const targetIcons = targetSegments.filter((segment) => segment.type === "icon");
  // Q-191：本卡印四枚，R-230 审阅表核准三目标，保留两侧现有记录。
  const printedTargets =
    entry.cardId === "monster_medium:weald:p001" && entry.slot === 3 ? 4 : entry.targets;
  const signatures = skill.effect_lines.map(printSignature);
  const expectedEffect = expectedEffectLine(entry);
  const expectedIcons = Array.from(expectedEffect.matchAll(/\{([^}]+)\}/g), (match) => match[1]!);
  const effectLine = skill.effect_lines[0] ?? [];
  let iconIndex = 0;
  const actualEffect = compact(
    effectLine
      .map((segment) => {
        if (segment.type === "text") return segment.text;
        const key = expectedIcons[iconIndex++];
        return key && frontIcons.has(segment.icon.iconId) && matchesIcon(segment.icon, key)
          ? `{${key}}`
          : "{unexpected}";
      })
      .join(""),
  );

  if (
    badge?.type !== "icon" ||
    !matchesIcon(badge.icon, "skill_number") ||
    !headingMatches ||
    skill.name !== entry.name ||
    skill.printed_labels.length !== 2 ||
    skill.unlabeled_numbers.length !== 3 ||
    compact(skill.target ?? "") !== compact(entry.target) ||
    skill.printed_labels.find((label) => label.label === "Crit")?.value !== entry.crit ||
    skill.printed_labels.find((label) => label.label === "Acc")?.value !== entry.acc ||
    number("Crit") !== entry.criticalDamage ||
    number("Acc") !== entry.damage ||
    ranges.length !== 1 ||
    range?.numeric !== entry.range ||
    range.anchor.type !== "beside_icon" ||
    range.anchor.inside_icon !== null ||
    rangeIcon?.type !== "icon" ||
    !frontIcons.has(rangeIcon.icon.iconId) ||
    !matchesIcon(rangeIcon.icon, "range") ||
    range.anchor.left_icon?.iconId !== rangeIcon.icon.iconId ||
    targetIcons.length !== printedTargets ||
    targetIcons.some((segment) => !matchesIcon(segment.icon, "target_hero")) ||
    skill.effect_lines.length !== (expectedEffect ? 1 : 0) ||
    actualEffect !== expectedEffect ||
    JSON.stringify(printedEffects.map(printSignature)) !== JSON.stringify(signatures)
  )
    throw new Error(`Weald R-230 技能卡面漂移：${entry.cardId} / ${entry.slot}`);
  return signatures;
}

export function verifyWealdDefencePrint(
  card: NormalizedMonsterLargeCard,
  front: RawCard["faces"]["front"],
  resistance: "blight" | "stun",
): string {
  // 五张核准正面中，唯一抗性位于栏标题下方。用提取坐标定位此栏。
  const placements = front.icons.filter(
    ({ bbox: [x1, y1, x2, y2], decor }) =>
      !decor && x1 >= 5 && x2 <= 18 && (y1 + y2) / 2 >= 33 && (y1 + y2) / 2 <= 39,
  );
  const icon = card.resistances[0];
  if (
    card.resistances.length !== 1 ||
    card.immunities.length !== 0 ||
    placements.length !== 1 ||
    !icon ||
    placements[0]?.iconId !== icon.iconId ||
    !matchesIcon(icon, `${resistance}_resist`)
  )
    throw new Error(`Weald R-232 抗性或免疫栏漂移：${card.id}`);
  return icon.iconId;
}
