import type { HamletQuestDrawOptionId } from "@ddbg/engine";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
export { expeditionModes } from "../../../../../packages/engine/src/shared/dungeon/expedition-mode";
export const regionNames = { core: "遗迹", weald: "荒野", cove: "海湾", warrens: "兽窟" } as const;

export type ExpeditionPlan = {
  questId: BasicQuestId;
  picked?: boolean;
  seedText: string;
  drawMode: HamletQuestDrawOptionId;
  drawnMode: HamletQuestDrawOptionId | null;
};

export function parseSeedInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff ? n : null;
}

export function randomQuestSeed(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function")
    return crypto.getRandomValues(new Uint32Array(1))[0]!;
  return Math.floor(Math.random() * 0x100000000);
}

/** 正式新局在第一次前往出征准备时取一次种子。自由选关沿用固定起点。 */
export function newExpeditionPlan(search: string, sandbox: boolean): ExpeditionPlan {
  const raw = new URLSearchParams(search).get("seed")?.trim();
  const seed = raw ? parseSeedInput(raw) : sandbox ? 1 : randomQuestSeed();
  return {
    questId: "quest:p001",
    seedText: seed === null ? "" : String(seed),
    drawMode: "hamlet-quest-draw:ruins-two",
    drawnMode: null,
  };
}
