import { describe, expect, it } from "vitest";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { currentHamletHero } from "../../../src/shared/hamlet/hamlet-actions";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { coreQuestSources } from "../../helpers/core-quest";

function makeParty(heroNames: readonly [string, string, string, string]) {
  return heroNames.map((name, index) => ({
    heroStatId: coreQuestSources.catalog.heroStats.find((s) => s.level === 1 && s.name === name)!
      .id,
    stance: (["aggressive", "defensive", "ranged", "support"] as const)[index]!,
    skillIds: coreQuestSources.catalog.skills
      .filter((s) => s.hero === name && s.level === 1)
      .slice(0, 3)
      .map((s) => s.id),
  }));
}

function hamletFixture(heroNames: readonly [string, string, string, string], seed = 40) {
  const party = makeParty(heroNames);
  let game = createCoreDungeonQuest(seed, "quest:p001", "radiant", party, coreQuestSources);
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
    set game(v: GameState) {
      game = v;
    },
    commands,
    step,
  };
}

describe("7 名扩展英雄村庄技能（印刷卡面核对 + 存档回放）", () => {
  it("Leper Quarantine、Shieldbreaker Snake Skin & Eyes、Flagellant Lashe's Solace 与 Musketeer Field Dressing", () => {
    const f = hamletFixture(["LEPER", "SHIELDBREAKER", "FLAGELLANT", "MUSKETEER"], 40);
    // 给全队设初始压力与伤口便于观察恢复
    f.game = {
      ...f.game,
      dungeon: {
        ...f.game.dungeon!,
        heroes: f.game.dungeon!.heroes.map((h) => ({
          ...h,
          stress: 6,
          wounds: 5,
          ...(h.combat ? { combat: { ...h.combat, stress: 6, wounds: 5 } } : {}),
        })),
      },
    };

    // 1. Leper: Quarantine (L1 自身 +6 伤口，全队 -4 压力)
    const leper = currentHamletHero(f.game)!;
    f.step({ type: "useHamletSkill", actorId: leper.id, skill: "quarantine" });
    const afterLeper = f.game.dungeon!.heroes;
    expect(afterLeper.find((h) => h.id === leper.id)!.wounds).toBe(11);
    for (const h of afterLeper) expect(h.stress).toBe(2);

    // 2. Shieldbreaker: Snake Skin & Eyes (自身 Protection 4t + Buff 4t，其余存活英雄 Buff 2t)
    const sb = currentHamletHero(f.game)!;
    f.step({ type: "useHamletSkill", actorId: sb.id, skill: "snakeSkinAndEyes" });
    const sbHero = f.game.dungeon!.heroes.find((h) => h.id === sb.id)!;
    expect(sbHero.statusStacks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "protection", remaining: 4 }),
        expect.objectContaining({ kind: "buff", remaining: 4 }),
      ]),
    );
    const otherHero = f.game.dungeon!.heroes.find((h) => h.id !== sb.id)!;
    expect(otherHero.statusStacks).toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: "buff", remaining: 2 })]),
    );

    // 3. Flagellant: Lashe's Solace (L1 自身 +8 伤口（5+8=13 触发死门），选低初始伤口测存活路径：重设 wounds=2)
    const flag = currentHamletHero(f.game)!;
    f.game = {
      ...f.game,
      dungeon: {
        ...f.game.dungeon!,
        heroes: f.game.dungeon!.heroes.map((h) =>
          h.id === flag.id
            ? {
                ...h,
                wounds: 2,
                stress: 5,
                ...(h.combat ? { combat: { ...h.combat, wounds: 2, stress: 5 } } : {}),
              }
            : h,
        ),
      },
    };
    const quirksBefore =
      f.game.dungeon!.heroes.find((h) => h.id === flag.id)!.quirkIds?.length ?? 0;
    f.step({ type: "useHamletSkill", actorId: flag.id, skill: "lashesSolace" });
    const afterFlag = f.game.dungeon!.heroes.find((h) => h.id === flag.id)!;
    expect(afterFlag.wounds).toBe(10);
    expect(afterFlag.stress).toBe(2);
    expect(afterFlag.quirkIds?.length).toBe(quirksBefore + 1);

    // 4. Musketeer: Field Dressing (对 Flagellant 治疗或加压)
    const musk = currentHamletHero(f.game)!;
    const beforeWounds = afterFlag.wounds!;
    const beforeStress = afterFlag.stress;
    f.step({
      type: "useHamletSkill",
      actorId: musk.id,
      skill: "fieldDressing",
      targetId: flag.id,
    });
    const afterMusk = f.game.dungeon!.heroes.find((h) => h.id === flag.id)!;
    expect(afterMusk.wounds! < beforeWounds || afterMusk.stress === beforeStress + 2).toBe(true);
  });

  it("Man-at-Arms Wound Care（Debuff 4t + 治疗/减压/去怪癖/去疾病）", () => {
    const f = hamletFixture(["MAN-AT-ARMS", "CRUSADER", "HIGHWAYMAN", "VESTAL"], 40);
    const maa = currentHamletHero(f.game)!;
    const diseaseId = f.game.dungeon!.conditions!.diseases[0]!.id;
    const quirkId = f.game.dungeon!.conditions!.quirks[0]!.id;
    const baseState: GameState = {
      ...f.game,
      dungeon: {
        ...f.game.dungeon!,
        heroes: f.game.dungeon!.heroes.map((h) =>
          h.id === maa.id
            ? {
                ...h,
                wounds: 12,
                stress: 7,
                diseaseId,
                quirkIds: [quirkId],
                ...(h.combat
                  ? {
                      combat: {
                        ...h.combat,
                        wounds: 12,
                        stress: 7,
                        diseaseId,
                        quirkIds: [quirkId],
                      },
                    }
                  : {}),
              }
            : h,
        ),
      },
    };

    const healRes = applyCommand(baseState, {
      type: "useHamletSkill",
      actorId: maa.id,
      skill: "woundCare",
      woundCareMode: "heal",
    });
    expect(healRes.events.some((e) => e.type === "commandRefused")).toBe(false);
    const healed = healRes.state.dungeon!.heroes.find((h) => h.id === maa.id)!;
    expect(healed.wounds).toBe(2);
    expect(healed.statusStacks).toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: "debuff", remaining: 4 })]),
    );

    const stressRes = applyCommand(baseState, {
      type: "useHamletSkill",
      actorId: maa.id,
      skill: "woundCare",
      woundCareMode: "stress",
    });
    expect(stressRes.state.dungeon!.heroes.find((h) => h.id === maa.id)!.stress).toBe(2);

    const diseaseRes = applyCommand(baseState, {
      type: "useHamletSkill",
      actorId: maa.id,
      skill: "woundCare",
      woundCareMode: "disease",
    });
    expect(diseaseRes.state.dungeon!.heroes.find((h) => h.id === maa.id)!.diseaseId).toBeNull();

    const quirkRes = applyCommand(baseState, {
      type: "useHamletSkill",
      actorId: maa.id,
      skill: "woundCare",
      woundCareMode: "quirk",
      quirkId,
    });
    expect(quirkRes.state.dungeon!.heroes.find((h) => h.id === maa.id)!.quirkIds).toEqual([]);
  });

  it("Antiquarian Trinket Scrounge 与 Houndmaster Release the Hound 完整交互与存档回放", () => {
    const f = hamletFixture(["ANTIQUARIAN", "HOUNDMASTER", "CRUSADER", "VESTAL"], 40);
    const antiq = currentHamletHero(f.game)!;
    const goldBefore = f.game.dungeon!.gold;
    expect(goldBefore).toBeGreaterThanOrEqual(5);

    // 1. Antiquarian: Trinket Scrounge 付 5 金抽 2 选 1 并装备
    const scroungeRes = f.step({
      type: "useHamletSkill",
      actorId: antiq.id,
      skill: "trinketScrounge",
    });
    expect(f.game.dungeon!.gold).toBe(goldBefore - 5);
    expect(scroungeRes.pendingChoice?.id).toMatch(/^hamlet-trinket-scrounge:pick:/);
    expect(scroungeRes.pendingChoice?.options).toHaveLength(2);

    const pickRes = f.step({
      type: "resolveChoice",
      choiceId: scroungeRes.pendingChoice!.id,
      optionId: scroungeRes.pendingChoice!.options[0]!.id,
    });
    expect(pickRes.pendingChoice?.id).toMatch(/^hamlet-trinket-scrounge:equip:/);

    f.step({
      type: "resolveChoice",
      choiceId: pickRes.pendingChoice!.id,
      optionId: pickRes.pendingChoice!.options[0]!.id,
    });
    expect(f.game.dungeon!.pending).toBeNull();

    // 2. Houndmaster: Release the Hound
    const hm = currentHamletHero(f.game)!;
    f.step({ type: "useHamletSkill", actorId: hm.id, skill: "releaseTheHound" });
    expect(f.game.dungeon!.hamlet!.releaseTheHound).toBe(true);

    // 其余英雄空过完剩余村庄准备天数，进入选下个任务 → 触发 Release the Hound 板块二选一
    while (f.game.dungeon!.hamlet!.phase !== "preparationComplete") {
      if (f.game.dungeon!.hamlet!.phase === "awaitingCaretaker") {
        f.step({ type: "rollHamletCaretaker" });
      } else {
        const actor = currentHamletHero(f.game)!;
        f.step({ type: "passHamletDay", actorId: actor.id });
      }
    }

    const offerRes = f.step({ type: "offerNextQuest" });
    const questChoice = f.step({
      type: "resolveChoice",
      choiceId: offerRes.pendingChoice!.id,
      optionId: offerRes.pendingChoice!.options[0]!.id,
    });
    expect(questChoice.pendingChoice?.id).toMatch(/^hamlet-release-hound:/);
    expect(questChoice.pendingChoice?.options).toHaveLength(2);

    const chosenLayoutId = questChoice.pendingChoice!.options[1]!.id;
    f.step({
      type: "resolveChoice",
      choiceId: questChoice.pendingChoice!.id,
      optionId: chosenLayoutId,
    });
    expect(f.game.dungeon!.layout.id).toBe(chosenLayoutId);
    expect(f.game.dungeon!.phase).toBe("awaitingProvisions");

    // 完整存档往返严格一致
    const save = createQuestSave(
      {
        seed: 40,
        questId: "quest:p001",
        mode: "radiant",
        party: makeParty(["ANTIQUARIAN", "HOUNDMASTER", "CRUSADER", "VESTAL"]),
      },
      f.commands,
      f.game,
      coreQuestSources,
    );
    const loaded = loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources);
    expect(loaded.game.dungeon!.layout.id).toBe(chosenLayoutId);
    expect(loaded.game).toEqual(f.game);
  });
});
