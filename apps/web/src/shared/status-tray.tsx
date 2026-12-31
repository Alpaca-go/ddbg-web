import "./status-tray.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import type { StatusStack, CampaignJournal } from "@ddbg/engine";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import { art } from "../card-art/private-art";
import { ICON_EFFECT_MAP } from "./icon-catalog";
import { formatStatusStackLabel, iconBadgeTone, statusStackTooltip } from "./semantic-icon-badge";

type Kind = StatusStack["kind"];
const trigger: Record<Kind, string> = {
  bleed: "回合开始按每堆面值受伤，与腐蚀同时结算。英雄可用绷带清除全部流血。",
  blight: "回合开始按每堆面值受伤，与流血同时结算。英雄可用普通药水清除全部腐蚀。",
  stun: "回合开始移除眩晕代币时，英雄少 1 个行动，怪物失去本回合。多堆不重复扣行动。",
  buff: "每堆使自己的暴击值 +1。",
  debuff: "敌人以此角色为目标时，每堆使敌人的暴击值 +1。",
  riposte: "受到敌人的攻击伤害时，反弹防护减免前的一半，向上取整。",
  guard: "敌人使用不以友方为目标的技能时，必须选中守护者。",
  mark: "敌人攻击此角色时，每堆使敌人的精准值 +1。",
  protection: "受到的攻击伤害减半，向上取整。多堆不叠加，内置防护独立生效。",
};

export function conditionNote(kind: Kind, origins: CampaignJournal["conditions"], id?: string) {
  const history = id ? origins?.[id]?.filter((s) => s.kind === kind) : undefined;
  const appearance = history?.map((s) => "第 " + s.step + " 步" + (s.skill ? " · " + s.skill : ""));
  return [
    trigger[kind],
    "自身回合开始时每堆移除 1 枚，清空后失效。",
    appearance?.length ? "出现于 " + [...new Set(appearance)].join("、") : "",
  ]
    .filter(Boolean)
    .join("\n");
}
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
    entries,
    label: entries.map(formatStatusStackLabel).join("、"),
    title:
      entries.length === 1
        ? statusStackTooltip(entries[0]!)
        : entries.map(formatStatusStackLabel).join("\n") +
          "\n" +
          (ICON_EFFECT_MAP[kind]?.summaryZh ?? ""),
  }));
}

export function StatusTray({ stacks, id }: { stacks: readonly StatusStack[]; id?: string }) {
  const sources = useTabletopFormalUi()?.conditions;
  const [hover, setHover] = useState<{ kind: Kind; rect: DOMRect }>();
  const harm = (k: Kind) => Number(k === "bleed" || k === "blight");
  const groups = groupStatuses(stacks).sort((a, b) => harm(b.kind) - harm(a.kind));
  const compact = stacks.length > 3;
  const limit = compact ? 2 : 4;
  if (!groups.length) return null;
  const rest = groups.length > limit ? groups.slice(limit) : [];
  return (
    <span className="effect-tray" onMouseLeave={() => setHover(undefined)}>
      {groups.slice(0, limit).map(({ kind, label, count, entries }) => (
        <span
          key={kind}
          className={"tt-condition-chip sem-badge sem-badge--" + iconBadgeTone(kind, "effect")}
          aria-label={label}
          aria-description={conditionNote(kind, sources, id)}
          onMouseEnter={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setHover({ kind, rect });
          }}
          onMouseLeave={() => setHover(undefined)}
          data-effect={kind}
        >
          <StatusImage kind={kind} compact />
          <span className="sr-only">{label}</span>
          {kind === "bleed" || kind === "blight" ? (
            <small
              aria-hidden="true"
              title={label}
              data-ticks={
                compact && entries.length > 1
                  ? "下回合 " + entries.reduce((n, s) => n + (s.amount ?? 0), 0)
                  : entries.map((s) => s.amount + "×" + s.remaining).join("+")
              }
            />
          ) : (
            count > 1 && <small aria-hidden="true">×{count}</small>
          )}
        </span>
      ))}
      {rest.length > 0 && (
        <span
          className="more-effects"
          title={rest.map((g) => g.label + "\n" + conditionNote(g.kind, sources, id)).join("\n")}
          aria-label={rest.map((g) => g.label).join("、")}
        >
          +{rest.length}
        </span>
      )}
      {hover && groups.some((g) => g.kind === hover.kind) && (
        <ConditionPopover
          rect={hover.rect}
          label={groups.find((g) => g.kind === hover.kind)!.label}
          note={conditionNote(hover.kind, sources, id)}
        />
      )}
    </span>
  );
}

export function ConditionPopover({
  rect,
  label,
  note,
}: {
  rect: DOMRect;
  label: string;
  note: string;
}) {
  const above = rect.top > innerHeight / 2;
  return createPortal(
    <span
      role="tooltip"
      className="condition-popover"
      style={{
        left: Math.max(12, Math.min(innerWidth - 320, rect.left - 8)),
        top: above ? rect.top - 8 : rect.bottom + 8,
        transform: above ? "translateY(-100%)" : undefined,
      }}
    >
      <strong>{label}</strong>
      {note}
    </span>,
    document.body,
  );
}
