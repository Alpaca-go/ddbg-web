import { expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { readFinalFormSequence } from "../../../../src/core/bosses/final/final-form-sequence";
import {
  finalPreparationFixture,
  withoutSupportReflection,
} from "../../../helpers/final-preparation";
import {
  ANCESTOR_1_MONSTER_CARD_ID,
  applyAncestor1TimeHealsAll,
  TIME_HEALS_ALL_HEAL_AMOUNT,
} from "../../../../src/core/bosses/ancestor/ancestor1-time-heals-all";
import { removeCasualties } from "../../../../src/shared/dungeon/encounter";
import type { ApplyResult } from "../../../../src/shared/core/command";

const PERFECT = "monster_medium:p106";
const IMPERFECT = "monster_medium:p109";

function ancestor1Deployed(): GameState {
  const base = finalPreparationFixture("quest:p016");
  const begun = applyCommand(base, { type: "beginFinalPreparation" }).state;
  const ready: GameState = {
    ...begun,
    dungeon: {
      ...begun.dungeon!,
      finalBattleProvisions: "ready",
      hamlet: { ...begun.dungeon!.hamlet!, phase: "preparationComplete", remainingDays: 0, day: 4 },
    },
  };
  return applyCommand(applyCommand(ready, { type: "prepareFinalBattleForms" }).state, {
    type: "deployFinalBattleForm",
  }).state;
}

function ancestor1Fighting(): GameState {
  const deployed = ancestor1Deployed();
  const started = applyCommand(deployed, { type: "startBattle" });
  expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  return started.state;
}

function ancestor(state: GameState) {
  return state.battle!.entities.find(
    (entity) => entity.monsterCardId === ANCESTOR_1_MONSTER_CARD_ID,
  )!;
}

function onAncestorTurn(state: GameState): GameState {
  const actor = ancestor(state);
  return {
    ...state,
    battle: {
      ...state.battle!,
      encounter: {
        round: 1,
        deck: [],
        actedIds: [],
        turn: { type: "monster", actorId: actor.id },
      },
    },
  };
}

function withWounds(state: GameState, cardId: string, wounds: number): GameState {
  const target = state.battle!.entities.find((entity) => entity.monsterCardId === cardId)!;
  return {
    ...state,
    battle: {
      ...state.battle!,
      entities: state.battle!.entities.map((entity) =>
        entity.id === target.id ? { ...entity, wounds } : entity,
      ),
    },
  };
}

it("ancestor1 形态 combatReady 已批准为 true", () => {
  const sequence = readFinalFormSequence(ancestor1Deployed())!;
  expect(sequence.current!.combatReady).toBe(true);
});

it("满槽时对 Most Wounded 友方治疗 10 并 finishTurn", () => {
  let game = onAncestorTurn(ancestor1Fighting());
  game = withWounds(withWounds(game, PERFECT, 12), IMPERFECT, 5);
  const perfectBefore = game.battle!.entities.find((entity) => entity.monsterCardId === PERFECT)!;
  const result = applyAncestor1TimeHealsAll(game, ancestor(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(false);
  const perfectAfter = result.state.battle!.entities.find(
    (entity) => entity.monsterCardId === PERFECT,
  )!;
  expect(perfectAfter.wounds).toBe(perfectBefore.wounds - TIME_HEALS_ALL_HEAL_AMOUNT);
  expect(result.state.battle!.encounter!.turn.type).not.toBe("monster");
});

it("怪物姿态轨有空槽则拒绝", () => {
  const game = onAncestorTurn(withoutSupportReflection(ancestor1Fighting()));
  const result = applyAncestor1TimeHealsAll(game, ancestor(game).id);
  expect(result.events.some((event) => event.type === "commandRefused")).toBe(true);
  expect(result.events.find((event) => event.type === "commandRefused")?.message).toContain(
    "姿态轨须全部占用",
  );
});

it("非 ancestor1 形态或非 Ancestor 回合拒绝", () => {
  const onTurn = onAncestorTurn(ancestor1Fighting());
  const wrongForm: GameState = {
    ...onTurn,
    dungeon: {
      ...onTurn.dungeon!,
      finalFormSequence: {
        completedForms: ["ancestor1"],
        status: "fighting",
      },
    },
  };
  expect(
    applyAncestor1TimeHealsAll(wrongForm, ancestor(wrongForm).id).events.some(
      (event) => event.type === "commandRefused",
    ),
  ).toBe(true);

  const heroTurn: GameState = {
    ...onTurn,
    battle: {
      ...onTurn.battle!,
      encounter: {
        ...onTurn.battle!.encounter!,
        turn: {
          type: "hero",
          actorId: onTurn.battle!.entities.find((e) => e.side === "hero")!.id,
          actions: 2,
          usedSkillIds: [],
        },
      },
    },
  };
  expect(
    applyAncestor1TimeHealsAll(heroTurn, ancestor(heroTurn).id).events.some(
      (event) => event.type === "commandRefused",
    ),
  ).toBe(true);
});

function killImperfectReflection(state: GameState): ApplyResult {
  const target = state.battle!.entities.find((entity) => entity.monsterCardId === IMPERFECT)!;
  const next: GameState = {
    ...state,
    battle: {
      ...state.battle!,
      entities: state.battle!.entities.map((entity) =>
        entity.id === target.id ? { ...entity, wounds: entity.life!, dead: true } : entity,
      ),
    },
  };
  return removeCasualties({ state: next, events: [] }, [target.id]);
}

it("回归 Reflections Imperfect 死亡反噬", () => {
  const before = ancestor1Fighting();
  const result = killImperfectReflection(before);
  expect(ancestor(result.state).wounds).toBeGreaterThan(ancestor(before).wounds);
});

it("R-284：目标超出射程 1 时先按 Speed 移动至射程内再治疗；多合法落点按种子随机", () => {
  // 显式摆放：Ancestor 1 在 E，Imperfect 在 A（距 E 为 2，B/D 均距 E 为 1 且距 A 为 1）
  const baseRaw = withWounds(onAncestorTurn(ancestor1Fighting()), IMPERFECT, 12);
  const actorId = ancestor(baseRaw).id;
  const base: GameState = {
    ...baseRaw,
    battle: {
      ...baseRaw.battle!,
      entities: baseRaw.battle!.entities.map((e) =>
        e.id === actorId
          ? { ...e, areaId: "E" }
          : e.monsterCardId === IMPERFECT
            ? { ...e, areaId: "A" }
            : e,
      ),
    },
  };
  const landedAreas = new Set<string>();
  for (let cursor = 0; cursor < 20; cursor += 1) {
    const seeded: GameState = { ...base, battle: { ...base.battle!, rngCursor: cursor } };
    const res = applyAncestor1TimeHealsAll(seeded, actorId);
    expect(res.events.some((e) => e.type === "commandRefused")).toBe(false);
    const movedActor = res.state.battle!.entities.find((e) => e.id === actorId)!;
    expect(["B", "D"]).toContain(movedActor.areaId);
    landedAreas.add(movedActor.areaId);
    const healed = res.state.battle!.entities.find((e) => e.monsterCardId === IMPERFECT)!;
    expect(healed.wounds).toBe(2);
    // 确定性：同 seed+cursor 落点一致
    const replay = applyAncestor1TimeHealsAll(seeded, actorId);
    expect(replay.state.battle!.entities.find((e) => e.id === actorId)!.areaId).toBe(
      movedActor.areaId,
    );
  }
  expect(landedAreas.size).toBe(2);
});

it("R-284：目标在 Speed 内无法进入射程 1 时仅尽量靠近后结束，不治疗", () => {
  const base = withWounds(onAncestorTurn(ancestor1Fighting()), IMPERFECT, 12);
  const actorId = ancestor(base).id;
  // 把 Ancestor 1 放在 K，Imperfect 在 A（距 K 为 4，射程 1 区为 A/B/D，距 K 至少 3）；Speed 设为 1
  const farState: GameState = {
    ...base,
    battle: {
      ...base.battle!,
      entities: base.battle!.entities.map((e) =>
        e.id === actorId
          ? { ...e, areaId: "K" }
          : e.monsterCardId === IMPERFECT
            ? { ...e, areaId: "A" }
            : e,
      ),
      monsters: base.battle!.monsters!.map((m) =>
        m.id === ANCESTOR_1_MONSTER_CARD_ID ? { ...m, speed: 1 } : m,
      ),
    },
  };
  const res = applyAncestor1TimeHealsAll(farState, actorId);
  expect(res.events.some((e) => e.type === "commandRefused")).toBe(false);
  // 靠近后移动了 1 步（H/J 均距射程区 B/D 为 2 步），未治疗，结束回合
  expect(["H", "J"]).toContain(res.state.battle!.entities.find((e) => e.id === actorId)!.areaId);
  expect(res.state.battle!.entities.find((e) => e.monsterCardId === IMPERFECT)!.wounds).toBe(12);
  expect(res.state.battle!.encounter!.turn.type).not.toBe("monster");
});

it("R-284：多名友方伤口与距离并列时按种子随机择一锁定", () => {
  // 显式摆放：Ancestor 1 在 E，Imperfect 在 A（距 E=2），一只 Perfect 在 J（距 E=2），两者伤口均为 12
  const base = onAncestorTurn(ancestor1Fighting());
  const actorId = ancestor(base).id;
  const perfectOne = base.battle!.entities.find((e) => e.monsterCardId === PERFECT)!;
  const imperfectOne = base.battle!.entities.find((e) => e.monsterCardId === IMPERFECT)!;
  const tiedBase: GameState = {
    ...base,
    battle: {
      ...base.battle!,
      entities: base.battle!.entities.map((e) =>
        e.id === actorId
          ? { ...e, areaId: "E" }
          : e.id === perfectOne.id
            ? { ...e, areaId: "J", wounds: 12 }
            : e.id === imperfectOne.id
              ? { ...e, areaId: "A", wounds: 12 }
              : e,
      ),
    },
  };
  const healedTargets = new Set<string>();
  for (let cursor = 0; cursor < 20; cursor += 1) {
    const res = applyAncestor1TimeHealsAll(
      { ...tiedBase, battle: { ...tiedBase.battle!, rngCursor: cursor } },
      actorId,
    );
    expect(res.events.some((e) => e.type === "commandRefused")).toBe(false);
    const healedId = res.state.battle!.entities.find(
      (e) => (e.id === perfectOne.id || e.id === imperfectOne.id) && e.wounds === 2,
    )?.id;
    expect(healedId).toBeTruthy();
    healedTargets.add(healedId!);
  }
  expect(healedTargets.size).toBe(2);
});
