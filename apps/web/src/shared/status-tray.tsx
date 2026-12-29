import "./status-tray.css";
import { useState } from "react";
import type { StatusStack } from "@ddbg/engine";
import { art } from "../card-art/private-art";
import { ICON_EFFECT_MAP } from "./icon-catalog";
import { formatStatusStackLabel, iconBadgeTone, statusStackTooltip } from "./semantic-icon-badge";

type Kind = StatusStack["kind"];
const icons: Record<Kind, string | null> = {
  bleed: "bleed",
  blight: "poison",
  stun: "stun",
  buff: "buff",
  debuff: "debuff",
  guard: "guard",
  mark: "tag",
  riposte: "riposte",
  protection: null,
};

export function StatusImage({ kind, compact }: { kind: Kind; compact?: boolean }) {
  const icon = icons[kind];
  const [missing, setMissing] = useState<string>();
  if (art.campaign && icon && missing !== icon) {
    return (
      <img
        className="effect-symbol"
        src={"/campaign-art/status" + icon + ".png?thumb=icon"}
        alt=""
        onError={() => setMissing(icon)}
      />
    );
  }
  return compact ? (
    <span
      className="effect-label"
      aria-hidden="true"
      data-label={ICON_EFFECT_MAP[kind]?.zh ?? kind}
    />
  ) : null;
}

/** 只合并显示位置。各层伤口与时长保留独立的明细，不把层数当作伤害。 */
export function groupStatuses(stacks: readonly StatusStack[]) {
  const groups = new Map<Kind, StatusStack[]>();
  for (const stack of stacks) {
    const list = groups.get(stack.kind) ?? [];
    list.push(stack);
    groups.set(stack.kind, list);
  }
  return [...groups].map(([kind, entries]) => ({
    kind,
    count: entries.length,
    label: entries.map(formatStatusStackLabel).join("、"),
    title:
      entries.length === 1
        ? statusStackTooltip(entries[0]!)
        : entries.map(formatStatusStackLabel).join("\n") +
          "\n" +
          (ICON_EFFECT_MAP[kind]?.summaryZh ?? ""),
  }));
}

export function StatusTray({ stacks }: { stacks: readonly StatusStack[] }) {
  const groups = groupStatuses(stacks);
  if (!groups.length) return null;
  const rest = groups.length > 4 ? groups.slice(3) : [];
  return (
    <span className="effect-tray">
      {groups.slice(0, rest.length ? 3 : 4).map(({ kind, label, title, count }) => (
        <span
          key={kind}
          className={"tt-condition-chip sem-badge sem-badge--" + iconBadgeTone(kind, "effect")}
          title={title}
          aria-label={label}
          data-effect={kind}
        >
          <StatusImage kind={kind} compact />
          <span className="sr-only">{label}</span>
          {count > 1 && <small aria-hidden="true">×{count}</small>}
        </span>
      ))}
      {rest.length > 0 && (
        <span
          className="more-effects"
          title={rest.map((g) => g.title).join("\n")}
          aria-label={rest.map((g) => g.label).join("、")}
        >
          +{rest.length}
        </span>
      )}
    </span>
  );
}
