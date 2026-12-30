import { it, expect } from "vitest";
import { naturalHamletStart } from "../../helpers/guild-quest";
import {
  applyCommand,
  currentHamletHero,
  hamletActionOptions,
  hamletServicePreview,
  readHeroProfile,
  stagecoachRoster,
  canSetEquippedSkills,
} from "../../../src/index";

it("正式回村档的服务预览与实际命令一致，不开随机结果或消耗资源", () => {
  const { game } = naturalHamletStart();
  const d = game.dungeon!;
  const hero = currentHamletHero(game)!;
  const sheet = readHeroProfile(game, hero.id)!;
  expect(sheet.skills).toHaveLength(7);
  expect(sheet.skills?.filter((s) => s.equipped)).toHaveLength(sheet.slots);
  expect(sheet.xp).toBe(hero.xp);
  expect(sheet.light).toBeUndefined();
  expect(canSetEquippedSkills(game, hero.id, hero.skillIds!)).toBe(true);
  const before = { gold: d.gold, cursor: d.cursor, hero: structuredClone(hero) };
  const rows = hamletActionOptions(game).flatMap(({ command }) => {
    const info = hamletServicePreview(game, command);
    if (!info) return [];
    const result = applyCommand(game, command);
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    const after = result.state.dungeon!;
    const updated = after.heroes.find((h) => h.id === hero.id)!;
    expect(after.gold).toBe(d.gold - info.total);
    if (info.life !== undefined) expect(updated.life! - updated.wounds!).toBe(info.life);
    if (info.stress !== undefined) expect(updated.stress).toBe(info.stress);
    return [info.service.effect];
  });
  expect(rows.some((e) => e === "heal" || e === "stress")).toBe(true);
  expect({ gold: d.gold, cursor: d.cursor, hero }).toEqual(before);
  const roster = stagecoachRoster(game)!;
  expect(roster.remaining).toBeLessThanOrEqual(roster.waiting! + roster.revived.length);
  expect(roster.available).not.toContain(sheet.stat.name);
}, 30000);
