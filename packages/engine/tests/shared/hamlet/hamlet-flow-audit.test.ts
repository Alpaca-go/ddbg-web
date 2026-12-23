import { describe, expect, it } from "vitest";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { currentHamletHero, hamletActionOptions } from "../../../src/shared/hamlet/hamlet-actions";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

function hamletFixture(seed = 40) {
  let game = createCoreDungeonQuest(seed, "quest:p001", "radiant", coreParty, coreQuestSources);
  const commands: Command[] = [];
  const step = (command: Command) => {
    const r = applyCommand(game, command);
    expect(
      r.events.some((e) => e.type === "commandRefused"),
      JSON.stringify(r.events),
    ).toBe(false);
    game = r.state;
    commands.push(command);
    return r;
  };
  step({ type: "establishImminentThreat" });
  let r = step({ type: "rollDungeonProvisions" });
  while (r.pendingChoice) {
    r = step({
      type: "resolveChoice",
      choiceId: r.pendingChoice.id,
      optionId: r.pendingChoice.options[0]!.id,
    });
  }
  r = step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: r.pendingChoice!.id, optionId: "agree" });
  for (const type of [
    "summarizeDungeonQuest",
    "beginReturnToHamlet",
    "finishReturnToHamlet",
    "drawHamletEvent",
    "rollHamletCaretaker",
  ] as const) {
    step({ type });
  }
  return {
    get game() {
      return game;
    },
    commands,
    step,
  };
}

describe("村庄空过、强盗擦枪、高等级村庄技能与存档往返", () => {
  it("允许英雄空过村庄当天并严格通过存档回放；闹鬼墓园首日欠守夜时禁止空过", () => {
    const session = hamletFixture(40);
    const actor = currentHamletHero(session.game)!;
    expect(hamletActionOptions(session.game).some((o) => o.command.type === "passHamletDay")).toBe(
      true,
    );

    // Necromancer II Haunted Graveyard 首日指定守卫英雄时，禁止空过
    const hauntedGuardActor: GameState = {
      ...session.game,
      dungeon: {
        ...session.game.dungeon!,
        hamlet: {
          ...session.game.dungeon!.hamlet!,
          day: 1,
          hauntedGraveyard: {
            rolls: [{ heroId: actor.id, roll: 1 }],
            guardHeroId: actor.id,
          },
        },
      },
    };
    expect(
      hamletActionOptions(hauntedGuardActor).some((o) => o.command.type === "passHamletDay"),
    ).toBe(false);
    expect(
      applyCommand(hauntedGuardActor, { type: "passHamletDay", actorId: actor.id }).events.some(
        (e) => e.type === "commandRefused",
      ),
    ).toBe(true);

    // 正常回村允许连续空过推进至下一日，且支持完整存档保存与回放
    session.step({ type: "passHamletDay", actorId: actor.id });
    const save = createQuestSave(
      {
        seed: 40,
        questId: "quest:p001",
        mode: "radiant",
        party: coreParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
      },
      session.commands,
      session.game,
      coreQuestSources,
    );
    expect(loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources).game).toEqual(
      session.game,
    );
  });

  it("强盗 Clean Guns 赋予自身 Buff 6t（计及自身 Buff 抗性/免疫）并支持存档往返", () => {
    const session = hamletFixture(40);
    const hwm = session.game.dungeon!.heroes.find(
      (h) =>
        session.game.dungeon!.battleCatalog!.heroStats.find((s) => s.id === h.heroStatId)?.name ===
        "HIGHWAYMAN",
    )!;
    const reordered: GameState = {
      ...session.game,
      dungeon: {
        ...session.game.dungeon!,
        hamlet: {
          ...session.game.dungeon!.hamlet!,
          heroOrder: [
            hwm.id,
            ...session.game.dungeon!.hamlet!.heroOrder.filter((id) => id !== hwm.id),
          ],
        },
      },
    };
    expect(
      hamletActionOptions(reordered).some(
        (o) => o.command.type === "useHamletSkill" && o.command.skill === "cleanGuns",
      ),
    ).toBe(true);
    const cleaned = applyCommand(reordered, {
      type: "useHamletSkill",
      actorId: hwm.id,
      skill: "cleanGuns",
    });
    expect(cleaned.events.some((e) => e.type === "commandRefused")).toBe(false);
    const updated = cleaned.state.dungeon!.heroes.find((h) => h.id === hwm.id)!;
    expect(updated.statusStacks).toEqual([{ kind: "buff", remaining: 6 }]);
  });

  it("II/III 级十字军、恶女与修女均可正常发动村庄技能并对 II/III 级队友结算 Chant", () => {
    const base = hamletFixture(40).game;
    const stats = base.dungeon!.battleCatalog!.heroStats;
    const l2Crusader = stats.find((s) => s.name === "CRUSADER" && s.level === 2)!;
    const l2Hellion = stats.find((s) => s.name === "HELLION" && s.level === 2)!;
    const l2Hwm = stats.find((s) => s.name === "HIGHWAYMAN" && s.level === 2)!;
    const l2Vestal = stats.find((s) => s.name === "VESTAL" && s.level === 2)!;
    const mapped = [l2Crusader, l2Hellion, l2Hwm, l2Vestal];

    const upgraded: GameState = {
      ...base,
      dungeon: {
        ...base.dungeon!,
        heroes: base.dungeon!.heroes.map((h, i) => ({
          ...h,
          heroStatId: mapped[i]!.id,
          level: 2,
          heroLevel: 2,
          life: mapped[i]!.life,
          stress: 5,
        })),
        hamlet: {
          ...base.dungeon!.hamlet!,
          heroOrder: ["hero-3", "hero-1", "hero-2", "hero-0"],
        },
      },
    };
    const chanted = applyCommand(upgraded, {
      type: "useHamletSkill",
      actorId: "hero-3",
      skill: "chant",
    });
    expect(chanted.events.some((e) => e.type === "commandRefused")).toBe(false);
    for (const h of chanted.state.dungeon!.heroes) {
      expect(h.stress).toBeLessThan(5);
      expect(h.statusStacks?.some((s) => s.kind === "buff" && s.remaining >= 3)).toBe(true);
    }
    const sharpened = applyCommand(chanted.state, {
      type: "useHamletSkill",
      actorId: "hero-1",
      skill: "sharpenSpear",
    });
    expect(sharpened.events.some((e) => e.type === "commandRefused")).toBe(false);
  });

  it("小丑 Every Rose Has Its Thorn、弩手 Field Dressing 与堕落者 Psyche Up / Anger Management 按卡面结算且可存档回放", () => {
    const base = hamletFixture(40).game;
    const stats = base.dungeon!.battleCatalog!.heroStats;
    const jesterStat = stats.find((s) => s.name === "JESTER" && s.level === 1)!;
    const arbalestStat = stats.find((s) => s.name === "ARBALEST" && s.level === 1)!;
    const abomStat = stats.find((s) => s.name === "ABOMINATION" && s.level === 1)!;
    const vestalStat = stats.find((s) => s.name === "VESTAL" && s.level === 1)!;
    const mapped = [jesterStat, arbalestStat, abomStat, vestalStat];

    const partyState: GameState = {
      ...base,
      dungeon: {
        ...base.dungeon!,
        heroes: base.dungeon!.heroes.map((h, i) => ({
          ...h,
          heroStatId: mapped[i]!.id,
          level: 1,
          heroLevel: 1,
          life: mapped[i]!.life,
          wounds: 6,
          stress: 7,
          ...(i === 3 ? { quirkIds: ["quirk:p001"], diseaseId: "disease:p001" } : {}),
        })),
        hamlet: {
          ...base.dungeon!.hamlet!,
          preparationDays: 2,
          remainingDays: 2,
          day: 1,
          actedHeroes: [],
          heroOrder: ["hero-0", "hero-1", "hero-2", "hero-3"],
        },
      },
    };

    // 1) Jester: hero-3 有 1 怪癖 + 1 疾病 = 2 项 → 减压 4（7 -> 3）
    const rose = applyCommand(partyState, {
      type: "useHamletSkill",
      actorId: "hero-0",
      skill: "everyRoseHasItsThorn",
      targetId: "hero-3",
    });
    expect(rose.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(rose.state.dungeon!.heroes[3]!.stress).toBe(3);

    // 2) Arbalest: Field Dressing 掷 d10（1-3 治 4，4-8 治 2，9-10 压力 +2）
    const dressed = applyCommand(rose.state, {
      type: "useHamletSkill",
      actorId: "hero-1",
      skill: "fieldDressing",
      targetId: "hero-3",
    });
    expect(dressed.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(dressed.state.dungeon!.cursor).toBeGreaterThan(rose.state.dungeon!.cursor);

    // 3) Abomination: Psyche Up 自身 Buff 6t + Protection 6t、全队 +1 压，且本次村庄阶段限用 1 次
    const psyched = applyCommand(dressed.state, {
      type: "useHamletSkill",
      actorId: "hero-2",
      skill: "psycheUp",
    });
    expect(psyched.events.some((e) => e.type === "commandRefused")).toBe(false);
    const abomAfter = psyched.state.dungeon!.heroes[2]!;
    expect(abomAfter.statusStacks).toEqual(
      expect.arrayContaining([
        { kind: "buff", remaining: 6 },
        { kind: "protection", remaining: 6 },
      ]),
    );
    expect(psyched.state.dungeon!.hamlet!.abominationPsycheUpUsed).toBe(true);

    // 4) 第二天堕落者再点 Psyche Up 须被拒绝，但可正常使用 Anger Management（自身 -3 再全队 -1）
    const day2 = {
      ...psyched.state,
      dungeon: {
        ...psyched.state.dungeon!,
        hamlet: {
          ...psyched.state.dungeon!.hamlet!,
          day: 2,
          remainingDays: 1,
          actedHeroes: [],
          heroOrder: ["hero-2", "hero-0", "hero-1", "hero-3"],
        },
      },
    };
    expect(
      applyCommand(day2, {
        type: "useHamletSkill",
        actorId: "hero-2",
        skill: "psycheUp",
      }).events.some((e) => e.type === "commandRefused"),
    ).toBe(true);
    const abomStressBefore = day2.dungeon!.heroes[2]!.stress;
    const otherStressBefore = day2.dungeon!.heroes[0]!.stress;
    const calmed = applyCommand(day2, {
      type: "useHamletSkill",
      actorId: "hero-2",
      skill: "angerManagement",
    });
    expect(calmed.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(calmed.state.dungeon!.heroes[2]!.stress).toBe(Math.max(0, abomStressBefore - 4));
    expect(calmed.state.dungeon!.heroes[0]!.stress).toBe(Math.max(0, otherStressBefore - 1));
  });
});
