/** 核心盒 35 张怪癖的正负类别，按印刷页序排列（`quirk:pNNN` 即页号）。卡面没有印正负。 */
const QUIRKS = [
  { id: "quirk:p001", name: "Clotter", polarity: "positive" },
  { id: "quirk:p002", name: "Early Riser", polarity: "positive" },
  { id: "quirk:p003", name: "Fast Healer", polarity: "positive" },
  { id: "quirk:p004", name: "Hard Noggin", polarity: "positive" },
  { id: "quirk:p005", name: "Night Owl", polarity: "positive" },
  { id: "quirk:p006", name: "Evasive", polarity: "positive" },
  { id: "quirk:p007", name: "Photo Mania", polarity: "positive" },
  { id: "quirk:p008", name: "Quick Reflexes", polarity: "positive" },
  { id: "quirk:p009", name: "Resilient", polarity: "positive" },
  { id: "quirk:p010", name: "Stress Faster", polarity: "positive" },
  { id: "quirk:p011", name: "Thick Blooded", polarity: "positive" },
  { id: "quirk:p012", name: "Hard Skinned", polarity: "positive" },
  { id: "quirk:p013", name: "Warrior of Light", polarity: "positive" },
  { id: "quirk:p014", name: "Balanced", polarity: "positive" },
  { id: "quirk:p015", name: "Hoarder", polarity: "positive" },
  { id: "quirk:p016", name: "On Guard", polarity: "positive" },
  { id: "quirk:p017", name: "Skilled Gambler", polarity: "positive" },
  { id: "quirk:p018", name: "Anemic", polarity: "negative" },
  { id: "quirk:p019", name: "Nocturnal", polarity: "negative" },
  { id: "quirk:p020", name: "Clumsy", polarity: "negative" },
  { id: "quirk:p021", name: "Off Guard", polarity: "negative" },
  { id: "quirk:p022", name: "Infirm", polarity: "negative" },
  { id: "quirk:p023", name: "Shocker", polarity: "negative" },
  { id: "quirk:p024", name: "Mercurial", polarity: "negative" },
  { id: "quirk:p025", name: "Night Blindness", polarity: "negative" },
  { id: "quirk:p026", name: "Weak Grip", polarity: "negative" },
  { id: "quirk:p027", name: "Slow Reflexes", polarity: "negative" },
  { id: "quirk:p028", name: "Nervous", polarity: "negative" },
  { id: "quirk:p029", name: "Stress Eater", polarity: "negative" },
  { id: "quirk:p030", name: "Thin Blooded", polarity: "negative" },
  { id: "quirk:p031", name: "Fragile", polarity: "negative" },
  { id: "quirk:p032", name: "Light Sensitive", polarity: "negative" },
  { id: "quirk:p033", name: "Fear of the Unknown", polarity: "negative" },
  { id: "quirk:p034", name: "Bad Gambler", polarity: "negative" },
  { id: "quirk:p035", name: "Soft", polarity: "negative" },
] as const;

export type QuirkPolarity = "positive" | "negative";
export type QuirkName = (typeof QUIRKS)[number]["name"];

export type ApprovedQuirk = {
  readonly id: string;
  readonly name: QuirkName;
  readonly polarity: QuirkPolarity;
};

export const approvedQuirks: readonly ApprovedQuirk[] = QUIRKS;

/** 按印刷页序的名称表；索引 + 1 即卡牌页号。 */
export const quirkNames: readonly QuirkName[] = QUIRKS.map(({ name }) => name);

const byId = new Map<string, ApprovedQuirk>(QUIRKS.map((quirk) => [quirk.id, quirk] as const));

/** 按 canonical ID 取已核准的正负类别；未知 ID 没有结论。 */
export function quirkById(id: string | null | undefined): ApprovedQuirk | null {
  return typeof id === "string" ? (byId.get(id) ?? null) : null;
}
