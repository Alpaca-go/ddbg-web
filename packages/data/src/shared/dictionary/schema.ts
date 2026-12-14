import { z } from "zod";

/** 表 B（`glyph-map.json`）允许的 6 种图标审阅状态。 */
export const ICON_STATUSES = [
  "confirmed",
  "confirmed_rulebook",
  "needs_review",
  "decor",
  "unsure",
  "unreviewed",
] as const;

export const iconStatusSchema = z.enum(ICON_STATUSES);

export type IconStatus = z.infer<typeof iconStatusSchema>;
