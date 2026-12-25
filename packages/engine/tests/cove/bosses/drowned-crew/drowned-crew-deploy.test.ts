import { expect, it } from "vitest";
import {
  DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
  DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID,
  DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
} from "../../../../src/cove/bosses/drowned-crew/drowned-crew-i";
import { applyCommand } from "../../../../src/shared/core/command";
import { endAfterCasualties } from "../../../../src/shared/dungeon/encounter";
import { closeBattleLoot } from "../../../../src/shared/trinkets/loot";
import {
  applyCoveBossCommand as apply,
  createCoveBossObjective,
} from "../../../helpers/cove-boss-encounter";

it.each([
  [
    1,
    DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
    DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID,
    DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
  ],
  [2, "boss_ability:cove:p014", "monster_large:cove:p010", "monster_medium:cove:p030"],
  [3, "boss_ability:cove:p015", "monster_large:cove:p011", "monster_medium:cove:p031"],
] as const)(
  "Drowned Crew %i 开战部署同级 Anchorman 至 Ranged，先攻 3 怪 + 4 英雄",
  (level, description, bossCard, summonCard) => {
    const objective = createCoveBossObjective("drowned-crew", level, description);
    const entered = apply(objective, { type: "prepareDungeonBattle" });
    const started = apply(apply(entered, { type: "deployDrownedCrew" }), {
      type: "startBattle",
      coveShanties: "stance-tie",
    });
    expect(started.dungeon?.roomCards?.active?.tileId).toBe("room_tile:cove:12");
    const battle = started.battle!;
    expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(3);
    expect(battle.encounter!.deck.filter((side) => side === "hero")).toHaveLength(4);
    const crew = battle.entities.find((entity) => entity.monsterCardId === bossCard)!;
    expect(crew.stance).toBe("aggressive");
    const anchorman = battle.entities.find(
      (entity) => !entity.dead && entity.monsterCardId === summonCard,
    );
    expect(anchorman).toBeDefined();
    expect(anchorman!.stance).toBe("ranged");
    expect(anchorman!.areaId).toBe(battle.monsterStanceAreas?.ranged);
    expect(anchorman!.life).toBe(battle.monsters!.find((card) => card.id === summonCard)!.life);
  },
);

it.each([
  [2, "boss_ability:cove:p014", "monster_large:cove:p010", "monster_medium:cove:p030"],
  [3, "boss_ability:cove:p015", "monster_large:cove:p011", "monster_medium:cove:p031"],
] as const)(
  "Drowned Crew %i 开战自带 Anchorman、缺员后可重召并回村",
  (level, description, bossCard, summonCard) => {
    const objective = createCoveBossObjective("drowned-crew", level, description);
    const entered = apply(objective, { type: "prepareDungeonBattle" });
    const started = apply(apply(entered, { type: "deployDrownedCrew" }), {
      type: "startBattle",
      coveShanties: "stance-tie",
    });
    expect(started.dungeon?.roomCards?.active?.tileId).toBe("room_tile:cove:12");
    const battle = started.battle!;
    expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(3);
    expect(
      battle.entities.some((entity) => !entity.dead && entity.monsterCardId === summonCard),
    ).toBe(true);
    const actorId = battle.entities.find((entity) => entity.monsterCardId === bossCard)!.id;
    const withoutAnchorman = {
      ...started,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) =>
          entity.monsterCardId === summonCard ? { ...entity, dead: true } : entity,
        ),
        encounter: {
          ...battle.encounter!,
          deck: ["hero" as const, "monster" as const],
          turn: { type: "monster" as const, actorId },
        },
      },
    };
    const summoned = apply(withoutAnchorman, { type: "prepareMonsterAction", actorId });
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
