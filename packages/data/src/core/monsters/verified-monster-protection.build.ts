import type { NormalizedMonsterLargeCard, NormalizedMonsterMediumCard } from "../../shared/schema";
import { BONE_DEFENDER_MONSTER_ID } from "./core-ordinary-monster-headers";

/** 常驻 Protection 按核准的战斗卡身份附加。 */
export const verifiedMonsterProtection = [
  { id: BONE_DEFENDER_MONSTER_ID, name: "Bone Defender", level: 1, pages: [10, 11], value: true },
  { id: "monster_large:p001", name: "Bone Captain", level: 2, pages: [1], value: false },
  { id: "monster_medium:p050", name: "Gargoyle", level: 2, pages: [50, 51, 52], value: true },
  { id: "monster_medium:p053", name: "Rattler", level: 2, pages: [53, 54, 55], value: false },
  { id: "monster_large:p003", name: "Ghoul", level: 2, pages: [3], value: true },
] as const;

export function attachVerifiedMonsterProtection<
  T extends NormalizedMonsterMediumCard | NormalizedMonsterLargeCard,
>(cards: readonly T[], large = false): T[] {
  const entries = verifiedMonsterProtection.filter((e) =>
    e.id.startsWith(large ? "monster_large:" : "monster_medium:"),
  );
  for (const entry of entries) {
    const matches = cards.filter((c) => c.id === entry.id);
    const card = matches[0];
    if (
      matches.length !== 1 ||
      !card ||
      !("skills" in card) ||
      card.name !== entry.name ||
      card.level !== entry.level ||
      JSON.stringify(card.pages) !== JSON.stringify(entry.pages) ||
      (card.innateProtection !== undefined && card.innateProtection !== entry.value) ||
      card.front_icons.length === 0
    )
      throw new Error(`常驻 Protection 卡面身份或数值不符：${entry.id}`);
  }
  return cards.map((card) => {
    const entry = entries.find((e) => e.id === card.id);
    return entry ? { ...card, innateProtection: entry.value } : card;
  });
}
