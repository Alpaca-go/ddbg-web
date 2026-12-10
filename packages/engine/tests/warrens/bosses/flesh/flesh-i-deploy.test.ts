import { expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import { readExpeditionRoomRegion } from "../../../../src/shared/dungeon/expedition-room-catalog";
import { nextExpeditionLocationDecks } from "../../../../src/shared/hamlet/hamlet-location-embark";
import { FACE_EMBARK_LAYOUT_PLACED } from "../../../../src/core/bosses/face-the-threat-embark-runtime";
import { FACE_THE_THREAT_QUEST_ID } from "../../../../src/core/bosses/quest-bridge";
import {
  FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
  FLESH_I_ONE_BODY_POOL_ID,
  FLESH_I_SCRIPT_ID,
  fleshIBossScript,
} from "../../../../src/warrens/bosses/flesh/flesh-i";
import { withWarrensQuestSources } from "../../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../../helpers/core-quest";
import { naturalParty } from "../../../helpers/natural-quest";

function pendingFleshRoom(): GameState {
  const game = createCoreDungeonQuest(
    7,
    "quest:warrens:p001",
    "radiant",
    naturalParty,
    withWarrensQuestSources(coreQuestSources),
    true,
    "full",
    ["core", "warrens"],
  );
  const d = game.dungeon!;
  const position = d.rooms[0]!.id;
  const target: GameState = {
    ...game,
    dungeon: {
      ...d,
      phase: "awaitingRoom",
      campaignLevel: 1,
      position,
      pending: null,
      activeBossThreatScriptId: FLESH_I_SCRIPT_ID,
      imminentThreatDescriptionCardId: FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
      locationBossThreats: true,
      bossLocationSources: true,
      bossExpeditionRegion: "warrens",
      explorationSetup: {
        ...d.explorationSetup!,
        dungeonLevel: 1,
        light: 4,
        provisions: [],
      },
      questDistribution: { ...d.questDistribution!, questId: FACE_THE_THREAT_QUEST_ID },
      faceTheThreatEmbarkPlan: {
        questId: FACE_THE_THREAT_QUEST_ID,
        resolvedScriptId: FLESH_I_SCRIPT_ID,
        combatEntry: fleshIBossScript.combatEntry!,
        layoutWiringHold: FACE_EMBARK_LAYOUT_PLACED,
        roomPlacement: "edgeRooms",
      },
      rooms: d.rooms.map((room) =>
        room.id === position
          ? { ...room, kind: "objective", revealed: true, cleared: false }
          : room,
      ),
    },
  };
  const decks = nextExpeditionLocationDecks(target.dungeon!, FACE_THE_THREAT_QUEST_ID);
  expect(decks?.monsterPool).toMatchObject({
    location: "warrens",
    warrensSourceVersion: "mixed-v1",
  });
  return { ...target, dungeon: { ...target.dungeon!, ...decks } };
}

it("11 号目标房通过公开命令部署，开战补齐部位，胜利后回地图并记录击败", () => {
  const initial = pendingFleshRoom();
  const d = initial.dungeon!;
  expect(readExpeditionRoomRegion(d)).toBe("warrens");
  const deployed = applyCommand(initial, { type: "prepareDungeonBattle" });
  expect(deployed.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(deployed.state.dungeon?.roomCards?.active).toMatchObject({
    cardId: "room:warrens:11",
    tileId: "room_tile:warrens:11",
    roomId: d.position,
  });
  expect(deployed.state.battle?.rngCursor).toBe(d.cursor);
  expect(deployed.state.battle?.choiceCursor).toBe(d.decision);
  expect(
    deployed.state.battle?.entities.filter((entity) => entity.side === "monster"),
  ).toMatchObject([{ id: "flesh:head", areaId: "G", stance: "aggressive" }]);
  const started = applyCommand(deployed.state, { type: "startBattle" });
  expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(started.state.dungeon?.bossCombatThreatCeased).toBe(FLESH_I_SCRIPT_ID);
  const battle = started.state.battle!;
  expect(battle.encounter?.deck.filter((side) => side === "monster")).toHaveLength(4);
  expect(
    battle.entities.filter((entity) => entity.side === "monster").map((entity) => entity.areaId),
  ).toEqual(["G", "A", "F", "B"]);
  expect(battle.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({ life: 93, wounds: 0 });

  const beforeDraw = {
    ...started.state,
    battle: {
      ...battle,
      encounter: { ...battle.encounter!, deck: ["monster"] as const },
      entities: battle.entities.map((entity) =>
        entity.id === "flesh:head"
          ? {
              ...entity,
              wounds: 91,
              statusStacks: [{ kind: "bleed" as const, amount: 3, remaining: 1 }],
            }
          : entity.side === "monster"
            ? { ...entity, wounds: 91 }
            : entity,
      ),
      oneBodyPools: { [FLESH_I_ONE_BODY_POOL_ID]: { life: 93, wounds: 91 } },
    },
  };
  const drawn = applyCommand(beforeDraw, { type: "drawInitiative" });
  const defeated = applyCommand(drawn.state, {
    type: "resolveChoice",
    choiceId: drawn.pendingChoice!.id,
    optionId: "continue",
  });
  expect(defeated.state.battle?.encounter?.turn).toEqual({ type: "finished", outcome: "victory" });
  const returned = applyCommand(defeated.state, { type: "finishDungeonBattle" });
  expect(returned.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(returned.state.battle).toBeUndefined();
  expect(returned.state.dungeon).toMatchObject({
    phase: "ready",
    bossQuestVictory: true,
    defeatedWarrensBossIdentities: ["flesh"],
    roomCards: { ...d.roomCards, active: null },
    monsterPool: d.monsterPool,
  });
  expect(returned.state.dungeon?.rooms.find((entry) => entry.id === d.position)?.cleared).toBe(
    true,
  );
  expect(returned.state.dungeon?.activeBossThreatScriptId).toBeUndefined();
});

it("迫近威胁身份不符时拒绝部署且保留原状态", () => {
  const initial = pendingFleshRoom();
  const mismatched = {
    ...initial,
    dungeon: { ...initial.dungeon!, imminentThreatDescriptionCardId: "boss_ability:warrens:p007" },
  };
  const result = applyCommand(mismatched, { type: "prepareDungeonBattle" });
  expect(result.state).toBe(mismatched);
  expect(result.events).toEqual([expect.objectContaining({ type: "commandRefused" })]);
});
