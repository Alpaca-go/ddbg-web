import type { SkillSegment } from "@ddbg/engine";
import { artIgnoreIconKeys, iconLabels } from "virtual:battle-icon-labels";
import { SemanticIconBadge } from "../shared/semantic-icon-badge";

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
            return (
              <SemanticIconBadge
                key={j}
                iconKey={segment.icon.key}
                naming={segment.icon.naming}
                className="card-icon-label"
                labels={iconLabels}
                artIgnore={ART_IGNORE_KEYS}
              />
            );
          })}
        </p>
      ))}
    </details>
  );
}
