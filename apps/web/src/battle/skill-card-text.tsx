import type { SkillSegment } from "@ddbg/engine";
import { artIgnoreIconKeys, iconLabels } from "virtual:battle-icon-labels";

const ART_IGNORE_KEYS = new Set(artIgnoreIconKeys);

/** 只呈现卡面与已核准语义效果解释表；不从文字计算数值或命名未知图标。 */
export function SkillCardText({
  name,
  level,
  lines,
}: {
  readonly name: string;
  readonly level: number;
  readonly lines: readonly (readonly SkillSegment[])[];
}) {
  return (
    <details open className="card-text" data-testid="skill-card-text">
      <summary>
        {name} · 等级 {level} · 英文卡面文字
      </summary>
      {lines.map((line, i) => (
        <p key={i}>
          {line.map((segment, j) => {
            if (segment.type === "text") return <span key={j}>{segment.text}</span>;
            const icon = segment.icon;
            if (icon.naming === "decor") return null;
            if (icon.key && ART_IGNORE_KEYS.has(icon.key)) return null;
            const confirmed = ["confirmed", "confirmed_rulebook"].includes(icon.naming);
            const entry = icon.key ? iconLabels[icon.key] : undefined;
            const label =
              confirmed && entry
                ? entry.zh
                : confirmed && icon.key
                  ? icon.key
                  : `未核实:${"iconId" in icon ? String(icon.iconId) : "原始图标"}`;
            const description = confirmed && entry ? `${entry.en} — ${entry.summaryZh}` : undefined;
            return (
              <span key={j} className="card-icon-label" title={description}>
                [{label}]
              </span>
            );
          })}
        </p>
      ))}
    </details>
  );
}
