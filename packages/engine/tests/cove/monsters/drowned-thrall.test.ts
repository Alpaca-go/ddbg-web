import { expect, it } from "vitest";
import { buildCoveEmbarkMonsterCatalog } from "../../../src/cove/monsters/embark-monster-catalog";
import { createBattleState, type BattleEntity } from "../../../src/shared/battle/battle";
import { nextBattleRoll } from "../../../src/shared/battle/battle-roll";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

const catalog = coreQuestSources.catalog;
const monsters = buildCoveEmbarkMonsterCatalog();
const thrall = monsters.find((card) => card.id === "monster_medium:cove:p004")!;
const grouper = monsters.find((card) => card.id === "monster_medium:cove:p007")!;
const seed = Array.from({ length: 1000 }, (_, i) => i).find(
  (i) => nextBattleRoll(i, 0) === 10 && nextBattleRoll(i, 1) === 4,
)!;

function setup(withGrouper: boolean): GameState {
  const heroes = coreParty.map((hero, index): BattleEntity => {
    const stat = catalog.heroStats.find((stat) => stat.id === hero.heroStatId)!;
    return {
      id: `h${index}`,
      hero: stat.name,
      heroStatId: stat.id,
      heroLevel: 1,
      side: "hero",
      life: stat.life,
      wounds: 0,
      stress: 0,
      dodge: stat.dodge ?? 0,
      stance: hero.stance,
      areaId: "party",
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
  });
  const attacker: BattleEntity = {
    id: "thrall",
    hero: null,
    side: "monster",
    monsterCardId: thrall.id,
    life: thrall.life,
    wounds: 0,
    dodge: 0,
    stance: "aggressive",
    stanceSlots: 1,
    areaId: "monsters",
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const survivor: BattleEntity = {
    ...attacker,
    id: "grouper",
    monsterCardId: grouper.id,
    life: grouper.life,
    stance: "defensive",
  };
  const game = createBattleState(seed, {
    ...catalog,
    monsters,
    light: 5,
    entities: [...heroes, attacker, ...(withGrouper ? [survivor] : [])],
    areas: [
      { id: "party", adjacent: ["monsters"], elevation: "normal", capacity: 5 },
      { id: "monsters", adjacent: ["party"], elevation: "normal", capacity: 2 },
    ],
  });
  return {
    ...game,
    battle: {
      ...game.battle!,
      encounter: {
        round: 1,
        actedIds: [],
        deck: ["hero"],
        turn: { type: "monster", actorId: "thrall" },
      },
    },
  };
}

function apply(state: GameState, command: Command) {
  const result = applyCommand(state, command);
  expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  return result;
}

it.each([true, false])(
  "The Revenge 共用攻骰，先拉近再攻击，最后一次自伤（有同伴：%s）",
  (withGrouper) => {
    const prepared = apply(setup(withGrouper), {
      type: "prepareMonsterAction",
      actorId: "thrall",
    }).state;
    expect(prepared.battle?.monsterAction).toMatchObject({ selectionRoll: 10, skillSlot: 2 });
    const pending = apply(prepared, {
      type: "playMonsterSkill",
      actorId: "thrall",
      targetId: prepared.battle!.monsterAction!.targetId,
      skillSlot: 2,
    });
    expect(pending.state.battle?.rngCursor).toBe(2);
    expect(pending.state.battle?.shuffleIntents).toEqual([
      expect.objectContaining({
        entityId: "thrall",
        move: expect.objectContaining({ direction: "pull" }),
      }),
    ]);
    expect(pending.state.battle?.entities.every((entity) => entity.wounds === 0)).toBe(true);

    const command = { type: "resolveShuffles" } as const;
    const result = apply(pending.state, command);
    expect(apply(pending.state, command)).toEqual(result);
    const battle = result.state.battle!;
    expect(battle.rngCursor).toBe(2);
    expect(battle.shuffleIntents).toEqual([]);
    expect(battle.entities.find((entity) => entity.id === "thrall")).toMatchObject({
      areaId: "party",
      wounds: 10,
      dead: true,
    });
    const hits = result.events.find((event) => event.type === "monsterSkillTargetsResolved");
    expect(hits?.roll).toBe(4);
    expect(hits?.resolutions.map((hit) => hit.targetId)).toEqual(["h0", "h1", "h2", "h3"]);
    expect(
      battle.entities
        .filter((entity) => entity.side === "hero")
        .map((hero) => [hero.wounds, hero.stress]),
    ).toEqual(Array.from({ length: 4 }, () => [9, 1]));
    const selfWounds = result.events.filter(
      (event) => event.type === "passiveTriggered" && event.trigger === "afterAttackSelfWounds",
    );
    expect(selfWounds).toHaveLength(1);
    expect(result.events.indexOf(selfWounds[0]!)).toBeGreaterThan(result.events.indexOf(hits!));
    if (withGrouper) {
      expect(battle.entities.find((entity) => entity.id === "grouper")?.stance).toBe("aggressive");
      expect(battle.encounter?.turn.type).toBe("awaitingInitiative");
    } else {
      expect(battle.encounter?.turn).toMatchObject({ type: "finished", outcome: "victory" });
    }
  },
);
