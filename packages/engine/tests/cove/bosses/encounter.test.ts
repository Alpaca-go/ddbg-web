import { expect, it } from "vitest";
import { DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID } from "../../../src/cove/bosses/drowned-crew/drowned-crew-i";
import { SIREN_I_DESCRIPTION_ABILITY_CARD_ID } from "../../../src/cove/bosses/siren/siren-i";
import type { GameState } from "../../../src/shared/core/command";
import { finishTurn } from "../../../src/shared/dungeon/encounter";
import {
  applyCoveBossCommand as apply,
  createCoveBossObjective,
} from "../../helpers/cove-boss-encounter";

function drawBossInitiative(state: GameState): GameState {
  const drawn = apply(state, { type: "drawInitiative" });
  const pending = drawn.battle?.pending;
  if (pending?.type !== "turnStartProvision") return drawn;
  return apply(drawn, { type: "resolveChoice", choiceId: pending.choice.id, optionId: "continue" });
}

it.each([
  ["siren", SIREN_I_DESCRIPTION_ABILITY_CARD_ID, "deploySiren", "sirenActionsThisRound", 2],
  [
    "drowned-crew",
    DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
    "deployDrownedCrew",
    "drownedCrewActionsThisRound",
    3,
  ],
] as const)(
  "%s 的两张先攻允许两次行动，换轮后清除计数",
  (family, description, deploy, counter, expectedMonsterCards) => {
    const entered = apply(createCoveBossObjective(family, 1, description), {
      type: "prepareDungeonBattle",
    });
    const started = apply(apply(entered, { type: deploy }), { type: "startBattle" });
    const battle = started.battle!;
    const encounter = battle.encounter!;
    expect(encounter.deck.filter((side) => side === "monster")).toHaveLength(expectedMonsterCards);
    const actorId = battle.entities.find((entity) => entity.id === `boss:${family}:1`)!.id;

    // 固定抽牌顺序，让同一轮的两次 Boss 行动紧接发生。
    const queued = {
      ...started,
      battle: {
        ...battle,
        encounter: {
          ...encounter,
          deck: [
            "monster",
            "monster",
            ...encounter.deck.filter((side) => side === "hero"),
          ] as const,
        },
      },
    };
    const first = drawBossInitiative(queued);
    expect(first.battle?.encounter?.turn).toMatchObject({ type: "monster", actorId });
    const afterFirst = finishTurn(first, actorId, []).state;
    expect(afterFirst.battle?.[counter]).toBe(1);
    expect(afterFirst.battle?.encounter?.actedIds).not.toContain(actorId);
    const second = drawBossInitiative(afterFirst);
    expect(second.battle?.encounter?.turn).toMatchObject({ type: "monster", actorId });
    const afterSecond = finishTurn(second, actorId, []).state;
    expect(afterSecond.battle?.[counter]).toBe(2);
    expect(afterSecond.battle?.encounter?.actedIds).toContain(actorId);

    const lastTurn = {
      ...second,
      battle: { ...second.battle!, encounter: { ...second.battle!.encounter!, deck: [] } },
    };
    const nextRound = finishTurn(lastTurn, actorId, []).state;
    expect(nextRound.battle?.encounter?.round).toBe(2);
    expect(nextRound.battle).not.toHaveProperty(counter);
  },
);
