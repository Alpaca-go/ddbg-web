import type { StatusStack } from "@ddbg/engine";
import {
  formatStatusStackLabel,
  iconBadgeTone,
  statusStackTooltip,
} from "../shared/semantic-icon-badge";

export function formatStatusStack(stack: StatusStack): string {
  return formatStatusStackLabel(stack);
}

export function TabletopStatusList({
  stacks,
  testId,
}: {
  readonly stacks: readonly StatusStack[];
  readonly testId?: string;
}) {
  if (!stacks.length) {
    return <p className="tt-detail__muted muted">无状态堆叠</p>;
  }
  return (
    <ul className="tt-detail__status-list" {...(testId ? { "data-testid": testId } : {})}>
      {stacks.map((stack, index) => {
        const tone = iconBadgeTone(stack.kind, "effect");
        const tip = statusStackTooltip(stack);
        return (
          <li
            key={`${stack.kind}-${index}`}
            className={`tt-condition-chip sem-badge sem-badge--${tone}`}
            data-asset-type="punchboard_token"
            title={tip}
            data-tooltip={tip}
            tabIndex={0}
          >
            {formatStatusStack(stack)}
          </li>
        );
      })}
    </ul>
  );
}

export function woundsLine(wounds: number, life: number, lifeKnown: boolean): string {
  if (!lifeKnown) return `伤口 ${wounds}/待确认`;
  return `伤口 ${wounds}/${life}`;
}
