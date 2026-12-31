import { useState } from "react";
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
  const groups = stacks
    .map((s, i) => ({ s, i, key: formatStatusStack(s) }))
    .filter((r, i, rows) => rows.findIndex((t) => t.key === r.key) === i);
  const buffs = stacks.filter((s) => s.kind === "buff");
  return (
    <ul className="tt-detail__status-list" {...(testId ? { "data-testid": testId } : {})}>
      {buffs.length > 1 && (
        <li>
          增益 {buffs.length} 堆 · 当前自身暴击值 +{buffs.length} · 最早在{" "}
          {Math.min(...buffs.map((b) => b.remaining))} 次本人回合开始后到期
        </li>
      )}
      {groups.map(({ s: stack, i: index, key }) => {
        const count = stacks.filter((s) => formatStatusStack(s) === key).length;
        const tone = iconBadgeTone(stack.kind, "effect");
        const tip = formatStatusStack(stack) + "\n" + conditionNote(stack.kind, sources, entityId);
        return (
          <li
            key={`${stack.kind}-${index}`}
            className={`tt-condition-chip sem-badge sem-badge--${tone}`}
            data-asset-type="punchboard_token"
            aria-description={tip}
            onMouseEnter={(e) => setFocus({ index, rect: e.currentTarget.getBoundingClientRect() })}
            onMouseLeave={() => setFocus(undefined)}
            onFocus={(e) => setFocus({ index, rect: e.currentTarget.getBoundingClientRect() })}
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
