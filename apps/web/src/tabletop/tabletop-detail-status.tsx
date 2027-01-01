import { useState } from "react";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";
import { conditionNote, StatusImage, ConditionPopover } from "../shared/status-tray";
import { useTabletopFormalUi } from "./tabletop-formal-ui-context";
import type { TabletopHeroState } from "./tabletop-types";
import type { StatusStack } from "@ddbg/engine";
import { formatStatusStackLabel, iconBadgeTone } from "../shared/semantic-icon-badge";

export function formatStatusStack(stack: StatusStack): string {
  return formatStatusStackLabel(stack);
}

export function TabletopStatusList({
  stacks,
  entityId,
  testId,
}: {
  readonly stacks: readonly StatusStack[];
  readonly entityId?: string;
  readonly testId?: string;
}) {
  const sources = useTabletopFormalUi()?.conditions;
  const [focus, setFocus] = useState<{ index: number; rect: DOMRect }>();
  if (!stacks.length) {
    return <p className="tt-detail__muted muted">无状态堆叠</p>;
  }
  type Row = { stack: StatusStack; index: number; count: number };
  const groups = new Map<StatusStack["kind"], Map<string, Row>>();
  stacks.forEach((stack, index) => {
    const rows = groups.get(stack.kind) ?? new Map<string, Row>();
    const label = formatStatusStack(stack);
    const row = rows.get(label);
    if (row) row.count += 1;
    else rows.set(label, { stack, index, count: 1 });
    groups.set(stack.kind, rows);
  });
  return (
    <div className="status-groups" data-testid={testId}>
      {Array.from(groups, ([kind, lines]) => {
        const entries = [...lines.values()].sort((a, b) => a.stack.remaining - b.stack.remaining);
        const count = entries.reduce((total, entry) => total + entry.count, 0);
        return (
          <div className="status-group" data-kind={kind} key={kind}>
            {count > 1 && (
              <p className="status-group-label">
                <strong>
                  {ICON_EFFECT_MAP[kind]?.zh ?? kind} {count} 堆
                </strong>
                {kind === "buff" && " · 当前自身暴击值 +" + count}
                {kind === "debuff" && " · 敌人攻击自己时暴击值 +" + count}
                {kind === "buff"
                  ? " · 最早在 " + entries[0]!.stack.remaining + " 次本人回合开始后到期"
                  : " · 最短剩余 " + entries[0]!.stack.remaining + " 回合"}
              </p>
            )}
            <ul className="tt-detail__status-list">
              {entries.map(({ stack, index, count }) => {
                const tone = iconBadgeTone(stack.kind, "effect");
                const tip =
                  formatStatusStack(stack) + "\n" + conditionNote(stack.kind, sources, entityId);
                return (
                  <li
                    key={`${stack.kind}-${index}`}
                    className={`tt-condition-chip sem-badge sem-badge--${tone}`}
                    data-asset-type="punchboard_token"
                    aria-description={tip}
                    onMouseEnter={(e) =>
                      setFocus({ index, rect: e.currentTarget.getBoundingClientRect() })
                    }
                    onMouseLeave={() => setFocus(undefined)}
                    onFocus={(e) =>
                      setFocus({ index, rect: e.currentTarget.getBoundingClientRect() })
                    }
                    onBlur={() => setFocus(undefined)}
                    tabIndex={0}
                  >
                    <StatusImage kind={stack.kind} />
                    {formatStatusStack(stack)}
                    {count > 1 && " × " + count + " 堆"}
                    {stack.kind === "buff"
                      ? " · 自身暴击值 +" + count
                      : stack.kind === "debuff"
                        ? " · 敌人攻击自己时暴击值 +" + count
                        : null}
                    {focus?.index === index && (
                      <ConditionPopover
                        rect={focus.rect}
                        label={formatStatusStack(stack)}
                        note={conditionNote(stack.kind, sources, entityId)}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function atDeathsDoor(hero: TabletopHeroState) {
  return (
    !hero.isEmpty && !hero.dead && hero.lifeKnown && hero.life > 0 && hero.wounds === hero.life
  );
}

export const deathsDoorHint = "死门 · 再受伤时须掷死门骰，治疗至少 1 点可脱离。";

export function woundsLine(wounds: number, life: number, lifeKnown: boolean): string {
  if (!lifeKnown) return `伤口 ${wounds}/待确认`;
  return `伤口 ${wounds}/${life}`;
}
