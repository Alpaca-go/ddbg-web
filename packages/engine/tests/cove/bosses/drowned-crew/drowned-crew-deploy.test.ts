import { expect, it } from "vitest";
import { applyCommand } from "../../../../src/shared/core/command";
import { endAfterCasualties } from "../../../../src/shared/dungeon/encounter";
import { closeBattleLoot } from "../../../../src/shared/trinkets/loot";
import {
  applyCoveBossCommand as apply,
  createCoveBossObjective,
} from "../../../helpers/cove-boss-encounter";

it.each([
  [2, "boss_ability:cove:p014", "monster_large:cove:p010", "monster_medium:cove:p030"],
  [3, "boss_ability:cove:p015", "monster_large:cove:p011", "monster_medium:cove:p031"],
] as const)(
  "Drowned Crew %i 正式部署、召唤同级 Anchorman 并回村",
  (level, description, bossCard, summonCard) => {
    const objective = createCoveBossObjective("drowned-crew", level, description);
    const entered = apply(objective, { type: "prepareDungeonBattle" });
    const started = apply(apply(entered, { type: "deployDrownedCrew" }), {
      type: "startBattle",
      coveShanties: "stance-tie",
    });
    expect(started.dungeon?.roomCards?.active?.tileId).toBe("room_tile:cove:12");
    const battle = started.battle!;
    expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(2);
    const actorId = battle.entities.find((entity) => entity.monsterCardId === bossCard)!.id;
    const summoned = apply(
      {
        ...started,
        battle: {
          ...battle,
          encounter: {
            ...battle.encounter!,
            deck: ["hero", "monster"],
            turn: { type: "monster", actorId },
          },
        },
      },
      { type: "prepareMonsterAction", actorId },
    );
    expect(
      summoned.battle?.entities.some(
        (entity) => !entity.dead && entity.monsterCardId === summonCard,
      ),
    ).toBe(true);
    expect(summoned.battle?.monsterAction).toBeNull();
    expect(summoned.battle?.drownedCrewActionsThisRound).toBe(1);
    expect(summoned.battle?.encounter?.deck.filter((side) => side === "monster")).toHaveLength(2);

    // 将战斗推进到敌方全灭，后续通过正式命令完成奖励和回村交接。
    const afterSummon = summoned.battle!;
    const victory = endAfterCasualties({
      state: {
        ...summoned,
        battle: {
          ...afterSummon,
          loot: closeBattleLoot(afterSummon.loot!)!,
          entities: afterSummon.entities.map((entity) =>
            entity.side === "monster" ? { ...entity, dead: true } : entity,
          ),
        },
      },
      events: [],
    })!;
    const finished = apply(victory.state, { type: "finishDungeonBattle" });
    expect(finished.dungeon?.monsterPool).toEqual(objective.dungeon.monsterPool);
    const leaving = applyCommand(finished, { type: "leaveDungeon" });
    let returned = apply(leaving.state, {
      type: "resolveChoice",
      choiceId: leaving.pendingChoice!.id,
      optionId: "agree",
    });
    for (const type of [
      "summarizeDungeonQuest",
      "beginReturnToHamlet",
      "finishReturnToHamlet",
    ] as const)
      returned = apply(returned, { type });
    expect(returned.dungeon).toMatchObject({
      phase: "inHamlet",
      campaignLevel: level,
      defeatedCoveBossIdentities: ["drownedCrew"],
    });
    expect(returned.dungeon?.activeBossThreatScriptId).toBeUndefined();
  },
);
