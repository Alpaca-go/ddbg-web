import { useEffect, useMemo, useState } from "react";
import { ICON_EFFECT_ENTRIES, type IconEffectCatalogItem } from "./icon-catalog";
import { SemanticIconBadge } from "./semantic-icon-badge";

export type RulesCategoryId = "all" | "statuses" | "combat" | "exploration" | "stats";

type RulesCategoryDef = {
  readonly id: Exclude<RulesCategoryId, "all">;
  readonly label: string;
  readonly keys: readonly string[];
};

const RULES_CATEGORIES: readonly RulesCategoryDef[] = [
  {
    id: "statuses",
    label: "战斗状态与位移",
    keys: [
      "bleed",
      "blight",
      "stun",
      "buff",
      "debuff",
      "mark",
      "guard",
      "riposte",
      "protection",
      "shuffle",
    ],
  },
  {
    id: "combat",
    label: "伤害、压力与战果",
    keys: [
      "damage",
      "wound",
      "heal",
      "stress",
      "light",
      "gold",
      "disease",
      "positive_quirk",
      "negative_quirk",
      "quirk",
      "draw_trinket",
      "roll_for_provisions",
      "summon",
    ],
  },
  {
    id: "exploration",
    label: "补给、房间与遭遇",
    keys: [
      "food",
      "bandages",
      "potion",
      "torch_provision",
      "tool_provision",
      "provisions",
      "loot_token",
      "room_curio",
      "room_dark",
      "room_empty",
      "room_lair",
      "room_objective",
      "room_trap",
      "room_treasure",
      "curio",
      "trap",
      "rubble",
      "hunger",
      "preparation_days",
      "wild_face",
    ],
  },
  {
    id: "stats",
    label: "姿态、目标与属性",
    keys: [
      "stance_aggressive",
      "stance_defensive",
      "stance_ranged",
      "stance_support",
      "target_effects",
      "self_effects",
      "target_hero",
      "target_monster",
      "target_hero_or_monster",
      "life",
      "dodge",
      "speed",
      "range",
      "crit",
      "d10",
      "high_ground",
      "monster_support",
      "area_marker",
      "area_d10_marker",
      "occupancy_limit",
      "occupancy_pips",
      "compare_gte",
      "compare_lte",
    ],
  },
];

const KEY_TO_CATEGORY: ReadonlyMap<string, Exclude<RulesCategoryId, "all">> = new Map(
  RULES_CATEGORIES.flatMap((cat) => cat.keys.map((key) => [key, cat.id] as const)),
);

const KEY_ORDER: ReadonlyMap<string, number> = new Map(
  RULES_CATEGORIES.flatMap((cat) => cat.keys).map((key, idx) => [key, idx] as const),
);

export function groupIconEntriesForReference(entries: readonly IconEffectCatalogItem[]): {
  readonly id: Exclude<RulesCategoryId, "all">;
  readonly label: string;
  readonly items: readonly IconEffectCatalogItem[];
}[] {
  const buckets = new Map<Exclude<RulesCategoryId, "all">, IconEffectCatalogItem[]>(
    RULES_CATEGORIES.map((c) => [c.id, []]),
  );

  for (const entry of entries) {
    const catId = KEY_TO_CATEGORY.get(entry.key) ?? "stats";
    buckets.get(catId)!.push(entry);
  }

  return RULES_CATEGORIES.map((cat) => {
    const items = buckets.get(cat.id)!;
    items.sort(
      (a, b) =>
        (KEY_ORDER.get(a.key) ?? Number.MAX_SAFE_INTEGER) -
        (KEY_ORDER.get(b.key) ?? Number.MAX_SAFE_INTEGER),
    );
    return { id: cat.id, label: cat.label, items };
  }).filter((group) => group.items.length > 0);
}

/**
 * 常驻规则与图标速查抽屉：完全由表 A（packages/data/dictionary/icon-effects.json）动态生成。
 */
export function RulesReferenceDrawer({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const [category, setCategory] = useState<RulesCategoryId>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const groups = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = ICON_EFFECT_ENTRIES.filter((entry) => {
      if (!normalized) return true;
      return (
        entry.key.toLowerCase().includes(normalized) ||
        entry.display.zh.toLowerCase().includes(normalized) ||
        entry.display.en.toLowerCase().includes(normalized) ||
        entry.display.summaryZh.toLowerCase().includes(normalized)
      );
    });
    const allGroups = groupIconEntriesForReference(filtered);
    return category === "all" ? allGroups : allGroups.filter((g) => g.id === category);
  }, [category, query]);

  if (!open) return null;

  return (
    <div
      className="rules-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="规则与图标速查"
      data-testid="rules-reference-drawer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="rules-drawer">
        <div className="rules-drawer__header">
          <div>
            <h2 className="rules-drawer__title">规则与图标速查</h2>
            <p className="rules-drawer__subtitle">
              共 {ICON_EFFECT_ENTRIES.length} 项卡面语义图标 · 源自表 A 官方规则词典
            </p>
          </div>
          <button
            type="button"
            className="rules-drawer__close"
            onClick={onClose}
            aria-label="关闭规则速查"
          >
            关闭
          </button>
        </div>

        <div className="rules-drawer__controls">
          <input
            type="search"
            className="rules-drawer__search"
            placeholder="筛选图标（中/英/效果关键词，如 流血、Stun、火把）"
            aria-label="筛选规则与图标"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid="rules-reference-search"
          />
          <div className="rules-drawer__tabs" role="tablist" aria-label="规则分类">
            <button
              type="button"
              role="tab"
              aria-selected={category === "all"}
              className={
                category === "all"
                  ? "rules-drawer__tab rules-drawer__tab--active"
                  : "rules-drawer__tab"
              }
              onClick={() => setCategory("all")}
            >
              全部
            </button>
            {RULES_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={category === cat.id}
                className={
                  category === cat.id
                    ? "rules-drawer__tab rules-drawer__tab--active"
                    : "rules-drawer__tab"
                }
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rules-drawer__body">
          {groups.length === 0 ? (
            <p className="rules-drawer__empty">未找到匹配的图标或规则条目。</p>
          ) : (
            groups.map((group) => (
              <section
                key={group.id}
                className="rules-drawer__section"
                data-testid={`rules-reference-group-${group.id}`}
              >
                <h3 className="rules-drawer__section-title">
                  {group.label}（{group.items.length}）
                </h3>
                <ul className="rules-drawer__list">
                  {group.items.map((item) => (
                    <li key={item.key} className="rules-drawer__item">
                      <div className="rules-drawer__item-head">
                        <SemanticIconBadge iconKey={item.key} bracketed={false} />
                        <span className="rules-drawer__item-en">{item.display.en}</span>
                      </div>
                      <p className="rules-drawer__item-desc">{item.display.summaryZh}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
