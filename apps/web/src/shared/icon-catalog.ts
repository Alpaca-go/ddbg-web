import iconEffectsCatalog from "../../../../packages/data/dictionary/icon-effects.json";

export type IconLabelMeta = {
  readonly en: string;
  readonly zh: string;
  readonly summaryZh: string;
  readonly role?: string;
};

export type IconEffectCatalogItem = {
  readonly key: string;
  readonly role: string;
  readonly display: {
    readonly en: string;
    readonly zh: string;
    readonly summaryZh: string;
  };
};

export const ICON_EFFECT_ENTRIES: readonly IconEffectCatalogItem[] = iconEffectsCatalog.entries;

export const ICON_EFFECT_MAP: Readonly<Record<string, IconLabelMeta>> = Object.fromEntries(
  iconEffectsCatalog.entries.map((entry) => [
    entry.key,
    {
      en: entry.display.en,
      zh: entry.display.zh,
      summaryZh: entry.display.summaryZh,
      role: entry.role,
    },
  ]),
);

export const ART_IGNORE_KEY_SET: ReadonlySet<string> = new Set(iconEffectsCatalog.artIgnoreKeys);
