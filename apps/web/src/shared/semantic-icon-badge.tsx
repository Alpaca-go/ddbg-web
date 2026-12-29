import type { SkillSegment, StatusStack } from "@ddbg/engine";
import { ART_IGNORE_KEY_SET, ICON_EFFECT_MAP, type IconLabelMeta } from "./icon-catalog";

export type SemanticBadgeTone =
  | "crimson"
  | "blight"
  | "gold"
  | "violet"
  | "steel"
  | "stance"
  | "resource"
  | "rule"
  | "unverified";

const CRIMSON_KEYS = new Set(["bleed", "wound", "damage"]);
const BLIGHT_KEYS = new Set(["blight", "disease"]);
const GOLD_KEYS = new Set([
  "buff",
  "heal",
  "gold",
  "light",
  "loot_token",
  "positive_quirk",
  "draw_positive_quirk",
  "draw_trinket",
]);
const VIOLET_KEYS = new Set([
  "debuff",
  "stress",
  "mark",
  "negative_quirk",
  "draw_negative_quirk",
  "quirk",
]);
const STEEL_KEYS = new Set(["guard", "protection", "riposte", "stun"]);

export function iconBadgeTone(key: string | null, role?: string): SemanticBadgeTone {
  if (!key || key === "unverified_icon") return "unverified";
  if (CRIMSON_KEYS.has(key)) return "crimson";
  if (BLIGHT_KEYS.has(key)) return "blight";
  if (GOLD_KEYS.has(key)) return "gold";
  if (VIOLET_KEYS.has(key)) return "violet";
  if (STEEL_KEYS.has(key)) return "steel";
  if (key === "shuffle" || role === "stance" || role === "target") return "stance";
  if (role === "resource") return "resource";
  return "rule";
}

export function formatStatusStackLabel(stack: StatusStack): string {
  const label = ICON_EFFECT_MAP[stack.kind]?.zh ?? stack.kind;
  const amount = typeof stack.amount === "number" && stack.amount > 0 ? `${stack.amount} · ` : "";
  return `${label} ${amount}${stack.remaining} 回合`;
}

export function statusStackTooltip(stack: StatusStack): string {
  const entry = ICON_EFFECT_MAP[stack.kind];
  const amount = typeof stack.amount === "number" && stack.amount > 0 ? ` ${stack.amount}点` : "";
  if (!entry) return `${stack.kind}${amount} · 剩余 ${stack.remaining} 回合`;
  return `${entry.zh} (${entry.en})${amount} · 剩余 ${stack.remaining} 回合\n${entry.summaryZh}`;
}

export function SemanticIconBadge({
  iconKey,
  naming = "confirmed",
  suffix,
  bracketed = true,
  extraHint,
  interactive = true,
  className,
  labels = ICON_EFFECT_MAP,
  artIgnore = ART_IGNORE_KEY_SET,
}: {
  readonly iconKey: string | null;
  readonly naming?: string;
  readonly suffix?: string;
  readonly bracketed?: boolean;
  readonly extraHint?: string;
  readonly interactive?: boolean;
  readonly className?: string;
  readonly labels?: Readonly<Record<string, IconLabelMeta>>;
  readonly artIgnore?: ReadonlySet<string>;
}) {
  if (iconKey && artIgnore.has(iconKey)) return null;
  const confirmed = naming === "confirmed" || naming === "confirmed_rulebook";
  const entry = iconKey && iconKey !== "unverified_icon" ? labels[iconKey] : undefined;
  const label =
    confirmed && entry
      ? entry.zh
      : confirmed && iconKey && iconKey !== "unverified_icon"
        ? iconKey
        : "未核实图标";
  const tone: SemanticBadgeTone =
    confirmed && entry
      ? iconBadgeTone(iconKey, entry.role)
      : confirmed && iconKey && iconKey !== "unverified_icon"
        ? iconBadgeTone(iconKey)
        : "unverified";
  const titleText =
    confirmed && entry
      ? `${entry.en} — ${entry.summaryZh}${extraHint ? `（${extraHint}）` : ""}`
      : extraHint;
  const tooltipText =
    confirmed && entry
      ? `${entry.zh} (${entry.en})${extraHint ? ` · ${extraHint}` : ""}\n${entry.summaryZh}`
      : extraHint;
  const text = `${bracketed ? `[${label}]` : label}${suffix ?? ""}`;
  return (
    <span
      className={`sem-badge sem-badge--${tone}${className ? ` ${className}` : ""}`}
      {...(titleText ? { title: titleText } : {})}
      {...(tooltipText ? { "data-tooltip": tooltipText } : {})}
      {...(interactive && tooltipText ? { tabIndex: 0 } : {})}
    >
      {text}
    </span>
  );
}

const TOKEN_PATTERN = /\{([a-z0-9_]+)\}/g;

type TextToken =
  | { readonly type: "text"; readonly value: string }
  | { readonly type: "icon"; readonly key: string };

function tokenizeSemanticText(text: string): TextToken[] {
  const out: TextToken[] = [];
  let cursor = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index ?? 0;
    if (start > cursor) out.push({ type: "text", value: text.slice(cursor, start) });
    out.push({ type: "icon", key: match[1]! });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) out.push({ type: "text", value: text.slice(cursor) });
  return out;
}

export function SemanticTextLine({
  text,
  interactive = true,
  labels = ICON_EFFECT_MAP,
  artIgnore = ART_IGNORE_KEY_SET,
}: {
  readonly text: string;
  readonly interactive?: boolean;
  readonly labels?: Readonly<Record<string, IconLabelMeta>>;
  readonly artIgnore?: ReadonlySet<string>;
}) {
  const tokens = tokenizeSemanticText(text);
  return (
    <>
      {tokens.map((tok, index) => {
        if (tok.type === "text") return <span key={index}>{tok.value}</span>;
        if (tok.key === "unverified_icon") {
          return (
            <SemanticIconBadge
              key={index}
              iconKey={null}
              naming="unverified"
              interactive={interactive}
              labels={labels}
              artIgnore={artIgnore}
            />
          );
        }
        return (
          <SemanticIconBadge
            key={index}
            iconKey={tok.key}
            naming="confirmed"
            interactive={interactive}
            labels={labels}
            artIgnore={artIgnore}
          />
        );
      })}
    </>
  );
}

export function SemanticSegmentsLines({
  lines,
  className,
  interactive = true,
  labels = ICON_EFFECT_MAP,
  artIgnore = ART_IGNORE_KEY_SET,
}: {
  readonly lines: readonly (readonly SkillSegment[])[];
  readonly className?: string;
  readonly interactive?: boolean;
  readonly labels?: Readonly<Record<string, IconLabelMeta>>;
  readonly artIgnore?: ReadonlySet<string>;
}) {
  if (!lines.length) return null;
  return (
    <div className={`sem-text-lines${className ? ` ${className}` : ""}`}>
      {lines.map((line, i) => (
        <p key={i}>
          {line.map((segment, j) => {
            if (segment.type === "text") return <span key={j}>{segment.text}</span>;
            return (
              <SemanticIconBadge
                key={j}
                iconKey={segment.icon.key}
                naming={segment.icon.naming}
                interactive={interactive}
                labels={labels}
                artIgnore={artIgnore}
              />
            );
          })}
        </p>
      ))}
    </div>
  );
}

export function SemanticTextLines({
  lines,
  className,
  interactive = true,
  labels = ICON_EFFECT_MAP,
  artIgnore = ART_IGNORE_KEY_SET,
}: {
  readonly lines: readonly string[];
  readonly className?: string;
  readonly interactive?: boolean;
  readonly labels?: Readonly<Record<string, IconLabelMeta>>;
  readonly artIgnore?: ReadonlySet<string>;
}) {
  if (!lines.length) return null;
  return (
    <div className={`sem-text-lines${className ? ` ${className}` : ""}`}>
      {lines.map((line, index) => (
        <p key={index}>
          <SemanticTextLine
            text={line}
            interactive={interactive}
            labels={labels}
            artIgnore={artIgnore}
          />
        </p>
      ))}
    </div>
  );
}
