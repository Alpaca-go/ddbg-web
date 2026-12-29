import {
  embarkStanceForRosterSlot,
  preferredEmbarkStanceFromLitCounts,
  resolveEmbarkRosterSlotIndex,
  type EmbarkRosterSlotIndex,
} from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import type { FormalHeroName } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";

const skillsById = new Map(
  roster.heroes.flatMap((hero) => hero.skills.map((skill) => [skill.id, skill] as const)),
);

export const defaultPartyNames: FormalHeroName[] = ["CRUSADER", "HELLION", "HIGHWAYMAN", "VESTAL"];
export const stanceLabels = {
  aggressive: "进攻",
  defensive: "防御",
  ranged: "远程",
  support: "支援",
} as const;
export function formalHeroLevel1Skills(name: FormalHeroName) {
  return roster.heroes.find((hero) => hero.name === name)!.skills;
}

export type EmbarkSkill = ReturnType<typeof formalHeroLevel1Skills>[number];

function litCounts(skills: readonly EmbarkSkill[]) {
  const counts = { support: 0, ranged: 0, defensive: 0, aggressive: 0 };
  for (const skill of skills) for (const stance of skill.stances) counts[stance]++;
  return counts;
}

export function toggleEmbarkSkillIds(skillIds: readonly string[], skillId: string) {
  if (skillIds.includes(skillId)) return skillIds.filter((id) => id !== skillId);
  if (skillIds.length >= 3) return [...skillIds];
  return [...skillIds, skillId];
}

export function formalPartySlot(name: FormalHeroName, index: number) {
  const hero = roster.heroes.find((hero) => hero.name === name)!;
  return {
    heroStatId: hero.heroStatId,
    stance: (["aggressive", "defensive", "ranged", "support"] as const)[index]!,
    skillIds: hero.skills.slice(0, 3).map((s) => s.id),
  };
}

export function assignEmbarkRosterSlotForSeat(
  seatIndex: number,
  skillIds: readonly string[],
  rosterSlotBySeat: readonly (number | null)[],
  skillsConfirmedBySeat: readonly boolean[],
): { rosterSlot: EmbarkRosterSlotIndex; stance: ReturnType<typeof embarkStanceForRosterSlot> } {
  const skills = skillIds.map((id) => skillsById.get(id)).filter((skill) => skill !== undefined);
  const preferred = preferredEmbarkStanceFromLitCounts(litCounts(skills));
  const occupied = new Set<number>();
  for (let i = 0; i < rosterSlotBySeat.length; i++) {
    if (i === seatIndex || !skillsConfirmedBySeat[i]) continue;
    const slot = rosterSlotBySeat[i];
    if (slot != null) occupied.add(slot);
  }
  const rosterSlot = resolveEmbarkRosterSlotIndex(preferred, occupied);
  return { rosterSlot, stance: embarkStanceForRosterSlot(rosterSlot) };
}

export function applyRosterSlotsToParty<
  T extends { readonly stance: ReturnType<typeof embarkStanceForRosterSlot> },
>(party: readonly T[], rosterSlotBySeat: readonly (number | null)[]): T[] {
  return party.map((hero, seatIndex) => {
    const slot = rosterSlotBySeat[seatIndex];
    if (slot == null) return hero;
    return { ...hero, stance: embarkStanceForRosterSlot(slot as EmbarkRosterSlotIndex) };
  });
}

export function stanceFit(
  name: FormalHeroName,
  selected: readonly string[],
  stance: keyof typeof stanceLabels,
) {
  const skills = formalHeroLevel1Skills(name);
  const picked = skills.filter((s) => selected.includes(s.id));
  const counts = litCounts(picked);
  const best = (Object.keys(stanceLabels) as (keyof typeof stanceLabels)[]).sort(
    (a, b) => counts[b] - counts[a],
  )[0]!;
  const usable = skills.filter((s) => s.stances.includes(stance));
  return {
    count: counts[stance],
    best: stanceLabels[best],
    bestCount: counts[best],
    counts,
    usable,
    picked: usable.filter((s) => selected.includes(s.id)),
  };
}
