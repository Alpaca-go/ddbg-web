import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FlowPhaseId } from "../tabletop/phase/flow-phase";
import { PhaseGuide } from "./phase-guide";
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
 * 图标词典来自表 A，操作指引只根据当前公开阶段导航。
 */
export function RulesReferenceDrawer({
  open,
  onClose,
  phase,
  guideFirst = false,
}: {
  readonly open: boolean;
  readonly guideFirst?: boolean;
  readonly phase?: FlowPhaseId;
  readonly onClose: () => void;
}) {
  const [category, setCategory] = useState<RulesCategoryId>("all");
  const [query, setQuery] = useState("");

  const drawer = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [selected, setGuide] = useState<FlowPhaseId | null | undefined>();
  const guide = selected === undefined && guideFirst ? phase : selected;
  const close = () => {
    // 在 React 卸载元素前关闭原生对话框，让焦点回到打开速查的按钮。
    drawer.current?.close();
    setGuide(undefined);
    onClose();
  };
  useLayoutEffect(() => {
    const element = drawer.current;
    if (!open || !element) return;
    element.showModal();
    return () => element.close();
  }, [open]);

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
    <dialog
      ref={drawer}
      className="rules-drawer-backdrop"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:enabled, input:enabled, [tabindex="0"]',
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (first && last && event.target === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }
        if (event.key === "Escape") {
          event.preventDefault();
          close();
        }
      }}
      aria-label="规则与图标速查"
      data-testid="rules-reference-drawer"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="rules-drawer">
        <div className="rules-drawer__header">
          <div>
            <h2 className="rules-drawer__title">{guide ? "新手指引" : "规则与图标速查"}</h2>
            <p className="rules-drawer__subtitle">
              {guide
                ? "选择阶段查看操作，不会推进战役"
                : `共 ${ICON_EFFECT_ENTRIES.length} 项图标 · 可按中文、英文或效果筛选`}
            </p>
          </div>
          {phase && (
            <button
              type="button"
              className="rules-drawer__guide"
              ref={toggle}
              onClick={() => setGuide(guide ? null : phase)}
            >
              {guide ? "图标词典" : "新手指引"}
            </button>
          )}
          <button
            type="button"
            className="rules-drawer__close"
            onClick={close}
            aria-label="关闭规则速查"
          >
            关闭
          </button>
        </div>

        {guide && phase ? (
          <PhaseGuide
            phase={phase}
            selected={guide}
            select={setGuide}
            lookup={(id) => {
              setCategory(id);
              setQuery("");
              setGuide(null);
              toggle.current?.focus();
            }}
          />
        ) : (
          <>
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

            <div className="rules-drawer__body" role="region" aria-label="图标条目" tabIndex={0}>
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
          </>
        )}
      </div>
    </dialog>
  );
}
