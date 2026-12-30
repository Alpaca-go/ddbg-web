import { expect, it, vi } from "vitest";
import {
  CONTENT_PACKS,
  FORMAL_HERO_NAMES,
  HERO_SKILL_STANCE_DISPLAY_ORDER,
  aggregateLitHeroSkillStanceCounts,
  embarkSkillAllowed,
  preferredEmbarkStanceFromSelectedSkills,
  readPrintedRange,
} from "@ddbg/engine";
import { battleDataPlugin } from "../../../battle-data-plugin";
import { collectVerifiedSkillBadges } from "../../battle/skill-badges";
import type { BattleData } from "../../battle/battle-data-types";
import { roster } from "virtual:embark-roster";
import { assignEmbarkRosterSlotForSeat, formalPartySlot, stanceFit } from "./formal-party";

vi.mock("virtual:embark-roster", async () => {
  const { battleDataPlugin } = await import("../../../battle-data-plugin");
  const load = battleDataPlugin().load as (id: string) => string;
  return {
    roster: JSON.parse(load("\0virtual:embark-roster").slice("export const roster = ".length, -1)),
  };
});

it("建队目录与正式目录的英雄、起始技能、姿态及战术选项一致", () => {
  const load = battleDataPlugin().load as (id: string) => string;
  const data: BattleData = JSON.parse(
    load("\0virtual:quest-battle-data").slice("export const battleData = ".length, -1),
  );
  expect(roster.contentPacks).toEqual(CONTENT_PACKS);
  expect(roster.heroes.map((h) => h.name)).toEqual(FORMAL_HERO_NAMES);
  for (const { name, skills, heroStatId } of roster.heroes) {
    const cards = data.skills.filter((card) => embarkSkillAllowed(name, card));
    expect(heroStatId).toBe(data.heroStats.find((s) => s.name === name && s.level === 1)?.id);
    expect(skills.map((s) => s.id)).toEqual(cards.map((s) => s.id));
    const selected = formalPartySlot(name, 0).skillIds;
    expect(selected).toEqual(cards.slice(0, 3).map((card) => card.id));
    expect(assignEmbarkRosterSlotForSeat(0, selected, [], []).stance).toBe(
      preferredEmbarkStanceFromSelectedSkills(cards.slice(0, 3)),
    );
    for (const stance of HERO_SKILL_STANCE_DISPLAY_ORDER) {
      const fit = stanceFit(name, selected, stance);
      expect(fit.count).toBe(aggregateLitHeroSkillStanceCounts(cards.slice(0, 3))[stance]);
      expect(fit.usable.map((s) => s.id)).toEqual(
        cards
          .filter((card) => aggregateLitHeroSkillStanceCounts([card])[stance])
          .map((card) => card.id),
      );
    }
    cards.forEach((card, i) => {
      const range = readPrintedRange(card);
      const { statuses, shuffles } = collectVerifiedSkillBadges(card);
      expect(skills[i]).toMatchObject({
        name: card.name,
        attack: !!card.rules?.directAttack,
        heal: !!card.rules?.healSupport?.hit?.heal,
        control:
          statuses.some((s) => s.kind === "stun" && s.scope === "target") ||
          shuffles.some((s) => s.scope === "target"),
        longRange:
          (range.kind === "exact" && range.distance >= 2) ||
          (range.kind === "interval" && range.max >= 2),
      });
    });
  }
});
