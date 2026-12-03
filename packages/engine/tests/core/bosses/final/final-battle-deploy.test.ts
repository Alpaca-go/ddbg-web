import { expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { readFinalFormSequence } from "../../../../src/core/bosses/final/final-form-sequence";
import { finalPreparationFixture } from "../../../helpers/final-preparation";
import { savedCommandSchema } from "../../../../../data/src/shared/quest-save";

function prepared(questId: "quest:p016" | "quest:p017" | "quest:p018" = "quest:p016") {
  const base = finalPreparationFixture(questId);
  const begun = applyCommand(base, { type: "beginFinalPreparation" }).state;
  const state: GameState = {
    ...begun,
    dungeon: {
      ...begun.dungeon!,
      finalBattleProvisions: "ready",
      hamlet: { ...begun.dungeon!.hamlet!, phase: "preparationComplete", remainingDays: 0, day: 4 },
    },
  };
  return applyCommand(applyCommand(state, { type: "prepareFinalBattleForms" }).state, {
    type: "deployFinalBattleForm",
  });
}

it("未建立形态流程或补给未就绪时拒绝部署", () => {
  const base = finalPreparationFixture();
  expect(applyCommand(base, { type: "deployFinalBattleForm" }).state).toBe(base);
  const forms = applyCommand(
    {
      ...base,
      dungeon: {
        ...base.dungeon!,
        finalBattleProvisions: "ready",
        hamlet: {
          ...base.dungeon!.hamlet!,
          phase: "preparationComplete",
          remainingDays: 0,
          day: 4,
          finalPreparation: true,
          preparationDays: 4,
        },
      },
    },
    { type: "prepareFinalBattleForms" },
  ).state;
  expect(
    applyCommand(forms, { type: "deployFinalBattleForm" }).events.some(
      (e) => e.type === "commandRefused",
    ),
  ).toBe(false);
});

it("首形态部署进入 fighting 并登记 Boss 实体，不重复部署", () => {
  const result = prepared("quest:p016");
  expect(result.events.filter((e) => e.type === "commandRefused")).toEqual([]);
  const game = result.state;
  const sequence = readFinalFormSequence(game)!;
  expect(sequence.progress.status).toBe("fighting");
  expect(game.battle).toBeDefined();
  expect(game.dungeon!.phase).toBe("inBattle");
  expect(
    game.battle!.entities.some((e) => e.monsterCardId === sequence.current!.actor.cardId),
  ).toBe(true);
  expect(game.battle!.areas).toHaveLength(11);
  expect(game.battle!.areas.every((a) => !a.ancestorGlory)).toBe(true);
  expect(game.battle!.monsterStanceAreas).toEqual({
    aggressive: "E",
    defensive: "B",
    ranged: "A",
    support: "J",
  });
  expect(result.events[0]?.type === "dungeonUpdated" && result.events[0].message).toContain(
    "Ancestor Room 已在十一区板块部署",
  );
  expect(applyCommand(game, { type: "deployFinalBattleForm" }).state).toBe(game);
  expect(applyCommand(JSON.parse(JSON.stringify(game)), { type: "deployFinalBattleForm" })).toEqual(
    applyCommand(game, { type: "deployFinalBattleForm" }),
  );
});

it("R-186：英雄 K/I/K/C、Boss 按形态 stance 落 E/B/A/J", () => {
  const game = prepared("quest:p016").state;
  const sequence = readFinalFormSequence(game)!;
  const heroes = game.battle!.entities.filter((e) => e.side === "hero");
  expect(
    heroes
      .map(({ stance, areaId }) => ({ stance, areaId }))
      .sort((a, b) => a.stance!.localeCompare(b.stance!)),
  ).toEqual([
    { stance: "aggressive", areaId: "K" },
    { stance: "defensive", areaId: "I" },
    { stance: "ranged", areaId: "K" },
    { stance: "support", areaId: "C" },
  ]);
  const actor = game.battle!.entities.find(
    (e) => e.monsterCardId === sequence.current!.actor.cardId,
  )!;
  expect(actor).toMatchObject({ stance: sequence.current!.actor.stance });
  expect(["E", "B", "A", "J"]).toContain(actor.areaId);
});
it("最终战接受可恢复原卡的铁匠临时升级，拒绝伪造拥有的升级", () => {
  const deployed = prepared().state;
  const { battle: _battle, ...without } = deployed;
  void _battle;
  const make = (originalSkillId: string): GameState => ({
    ...without,
    dungeon: {
      ...deployed.dungeon!,
      finalFormSequence: { ...deployed.dungeon!.finalFormSequence!, status: "awaitingDeployment" },
      heroes: deployed.dungeon!.heroes.map((h, i) =>
        i
          ? h
          : {
              ...h,
              skillIds: h.skillIds!.map((id) =>
                id === "hero_skill:core:h01:p001" ? "hero_skill:core:h01:p003" : id,
              ),
              nextQuestSkillUpgrades: [
                { originalSkillId, temporarySkillId: "hero_skill:core:h01:p003" },
              ],
            },
      ),
    },
  });
  const accepted = applyCommand(make("hero_skill:core:h01:p001"), {
    type: "deployFinalBattleForm",
    startBattle: true,
  });
  expect(accepted.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(accepted.state.battle!.entities.find((e) => e.id === "hero-0")!.skillIds).toContain(
    "hero_skill:core:h01:p003",
  );
  const state = make("hero_skill:core:h01:p004");
  expect(applyCommand(state, { type: "deployFinalBattleForm", startBattle: true }).state).toBe(
    state,
  );
});

it("Ancestor 1 登记 Reflections 支援实体", () => {
  const game = prepared("quest:p016").state;
  const ids = game.battle!.entities.filter((e) => e.side === "monster").map((e) => e.monsterCardId);
  expect(ids).toEqual([
    "monster_medium:p105",
    "monster_medium:p106",
    "monster_medium:p109",
    "monster_medium:p106",
  ]);
  const reflections = game.battle!.entities.filter(
    (e) => e.monsterCardId === "monster_medium:p106" || e.monsterCardId === "monster_medium:p109",
  );
  expect(reflections.map((e) => e.stance).sort()).toEqual(["defensive", "ranged", "support"]);
  expect(reflections.every((e) => e.guard)).toBe(true);
  expect(game.battle!.entities.find((e) => e.monsterCardId === "monster_medium:p105")!.guard).toBe(
    false,
  );
});

it("存档白名单包含 deployFinalBattleForm", () => {
  expect(savedCommandSchema.safeParse({ type: "deployFinalBattleForm" }).success).toBe(true);
});
