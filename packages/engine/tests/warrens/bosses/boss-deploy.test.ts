import { expect, it } from "vitest";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { readExpeditionRoomRegion } from "../../../src/shared/dungeon/expedition-room-catalog";
import { nextExpeditionLocationDecks } from "../../../src/shared/hamlet/hamlet-location-embark";
import { FACE_EMBARK_LAYOUT_PLACED } from "../../../src/core/bosses/face-the-threat-embark-runtime";
import { FACE_THE_THREAT_QUEST_ID } from "../../../src/core/bosses/quest-bridge";
import {
  FLESH_I_ONE_BODY_POOL_ID,
  FLESH_I_SCRIPT_ID,
  fleshIBossScript,
} from "../../../src/warrens/bosses/flesh/flesh-i";
import {
  swinePrinceIBossScript,
  SWINE_PRINCE_I_SCRIPT_ID,
} from "../../../src/warrens/bosses/swine-prince/swine-prince-i";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty } from "../../helpers/natural-quest";
import { fixedDamageResolution } from "../../../src/shared/battle/battle-fixed-damage";
import {
  prepareHamlet,
  prepareHamletDay,
} from "../../helpers/weald-face-the-threat-natural-prefix";
import { requiresRuinsActAdvance } from "../../../src/shared/hamlet/act-transition-readiness";
import { dungeonMonsterPoolThrough } from "../../../src/shared/core/monster-pool-runtime";
import { ruinsActReadyFixture } from "../../helpers/ruins-act";
import { vvulfIBossScript } from "../../../src/warrens/bosses/vvulf/vvulf-i";
import { fleshIIIBossScript } from "../../../src/warrens/bosses/flesh/flesh-higher";
import { loadCoveQuestSources } from "../../../src/cove/quests/quest-sources";
import { DARKEST_QUEST_IDS } from "../../../src/core/quests/darkest-entry";
import { actThreeCompleteFixture } from "../../helpers/act-three-complete";
import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../data/src/warrens/rooms/stygian-rooms";

it.each([fleshIBossScript, swinePrinceIBossScript, vvulfIBossScript])(
  "村庄的 Face the Threat 抽选绑定 $displayName 的 Warrens 出征目录",
  (boss) => {
    const fixture = ruinsActReadyFixture(1, "necromancer");
    const { bossQuestVictory: _victory, bossCombatThreatCeased: _ceased, ...d } = fixture.dungeon!;
    void _victory;
    void _ceased;
    const previousQuest = "quest:warrens:p001";
    const returned: GameState = {
      ...fixture,
      dungeon: {
        ...d,
        contentPacks: ["core", "warrens"],
        locationBossThreats: true,
        bossLocationSources: true,
        warrensLevelOneQuests: "worm-squash",
        warrensLevelOneBosses: true,
        defeatedRuinsBossIdentities: [],
        discardedQuests: ["quest:p001"],
        completedRegularQuests: [
          { questId: "quest:p001", campaignLevel: 1 },
          { questId: previousQuest, campaignLevel: 1 },
        ],
        questSummary: { ...d.questSummary!, questId: previousQuest },
        activeBossThreatScriptId: boss.id,
        imminentThreatDescriptionCardId: boss.combatEntry!.descriptionAbilityCardId,
      },
    };
    const village = prepareHamletDay(returned, [], { skillFallback: true });
    const offered = applyCommand(village, { type: "offerNextQuest" });
    expect(offered.pendingChoice?.options.map(({ id }) => id)).toEqual([FACE_THE_THREAT_QUEST_ID]);
    const embarked = applyCommand(offered.state, {
      type: "resolveChoice",
      choiceId: offered.pendingChoice!.id,
      optionId: FACE_THE_THREAT_QUEST_ID,
    });
    expect(embarked.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
    expect(embarked.state.dungeon).toMatchObject({
      bossExpeditionRegion: "warrens",
      warrensLevelOneBosses: true,
      monsterPool: { location: "warrens", warrensSourceVersion: "mixed-v1" },
      faceTheThreatEmbarkPlan: { resolvedScriptId: boss.id },
    });
  },
);

function pendingBossRoom(
  boss = fleshIBossScript,
  level: 1 | 3 = 1,
  mode: "radiant" | "standard" | "stygian" = "radiant",
): GameState {
  const sources =
    level === 3 ? { ...coreQuestSources, cove: loadCoveQuestSources() } : coreQuestSources;
  const game = createCoreDungeonQuest(
    7,
    FACE_THE_THREAT_QUEST_ID,
    mode,
    naturalParty,
    withWarrensQuestSources(sources),
    true,
    "full",
    level === 3 ? ["core", "cove", "warrens"] : ["core", "warrens"],
  );
  const d = game.dungeon!;
  const position = d.rooms.find((room) => room.kind === "objective")!.id;
  const target: GameState = {
    ...game,
    dungeon: {
      ...d,
      phase: "awaitingRoom",
      campaignLevel: level,
      position,
      pending: null,
      activeBossThreatScriptId: boss.id,
      imminentThreatDescriptionCardId: boss.combatEntry!.descriptionAbilityCardId,
      locationBossThreats: true,
      bossLocationSources: true,
      warrensLevelOneQuests: "worm-squash",
      warrensLevelOneBosses: true,
      ...(mode === "stygian" && { warrensStygianRoomRules: WARRENS_STYGIAN_ROOM_RULES }),
      ...(level === 3 && {
        warrensFleshIII: true,
        trinkets: actThreeCompleteFixture().dungeon!.trinkets!,
        defeatedRuinsBossIdentities: ["necromancer"],
        defeatedCoveBossIdentities: ["siren"],
      }),
      bossExpeditionRegion: "warrens",
      explorationSetup: {
        ...d.explorationSetup!,
        dungeonLevel: level,
        light: 4,
        provisions: [],
      },
      faceTheThreatEmbarkPlan: {
        questId: FACE_THE_THREAT_QUEST_ID,
        resolvedScriptId: boss.id,
        combatEntry: boss.combatEntry!,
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
    warrensSourceVersion: level === 3 ? "level-three-v1" : "mixed-v1",
  });
  return { ...target, dungeon: { ...target.dungeon!, ...decks } };
}

function fleshLethalBleedCheckpoint(state: GameState): GameState {
  const battle = state.battle!;
  const pool = battle.oneBodyPools![FLESH_I_ONE_BODY_POOL_ID]!;
  const wounds = pool.life - 2;
  return {
    ...state,
    battle: {
      ...battle,
      encounter: { ...battle.encounter!, deck: ["monster"] },
      entities: battle.entities.map((entity) =>
        entity.id === "flesh:head"
          ? { ...entity, wounds, statusStacks: [{ kind: "bleed", amount: 3, remaining: 1 }] }
          : entity.oneBodyPoolId === FLESH_I_ONE_BODY_POOL_ID
            ? { ...entity, wounds }
            : entity,
      ),
      oneBodyPools: { [FLESH_I_ONE_BODY_POOL_ID]: { ...pool, wounds } },
    },
  };
}

it("11 号目标房通过公开命令部署，开战补齐部位，胜利后回地图并记录击败", () => {
  const initial = pendingBossRoom();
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

  const beforeDraw = fleshLethalBleedCheckpoint(started.state);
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

  let state: GameState = {
    ...returned.state,
    dungeon: {
      ...returned.state.dungeon!,
      completedRegularQuests: [
        { questId: "quest:p001", campaignLevel: 1 },
        { questId: "quest:warrens:p001", campaignLevel: 1 },
      ],
    },
  };
  const step = (command: Command) => {
    const result = applyCommand(state, command);
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    state = result.state;
  };
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: state.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  state = prepareHamlet(state, [], { handleDeaths: true, skillFallback: true });
  expect(state.dungeon?.questSummary).toMatchObject({ xpPerHero: 3, awarded: true });
  expect(requiresRuinsActAdvance(state.dungeon!)).toBe(true);
  step({ type: "advanceRuinsAct" });
  const advanced = state.dungeon!;
  expect(advanced).toMatchObject({
    campaignLevel: 2,
    defeatedWarrensBossIdentities: ["flesh"],
    monsterPool: { location: "ruins" },
    trinkets: { level: 2 },
    discardedQuests: expect.arrayContaining(["quest:warrens:p001", "quest:warrens:p005"]),
  });
  expect(advanced.activeBossThreatScriptId).toMatch(/^boss:ruins:.*:2$/);
  expect(new Set(advanced.monsterPool!.remaining)).toEqual(
    new Set(
      dungeonMonsterPoolThrough(advanced.monsterPool!, 2).map(({ instanceId }) => instanceId),
    ),
  );
  expect(requiresRuinsActAdvance(advanced)).toBe(false);
  state = prepareHamletDay(state, [], { skillFallback: true });
  step({ type: "offerNextQuest" });
  step({
    type: "resolveChoice",
    choiceId: state.dungeon!.pending!.id,
    optionId: state.dungeon!.pending!.options[0]!.id,
  });
  expect(state.dungeon).toMatchObject({
    phase: "awaitingProvisions",
    campaignLevel: 2,
    monsterPool: advanced.monsterPool,
  });
});

it.each(["standard", "stygian"] as const)(
  "%s 混合地点战役从 The Flesh III 的第三场 Boss 胜利续接最暗地牢",
  (mode) => {
    let state = pendingBossRoom(fleshIIIBossScript, 3, mode);
    const log: Command[] = [];
    const step = (command: Command) => {
      const result = applyCommand(state, command);
      expect(result.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
      log.push(command);
      state = result.state;
      return result;
    };
    step({ type: "prepareDungeonBattle" });
    expect(state.dungeon!.roomCards?.active?.cardId).toBe("room:warrens:11");
    step({ type: "startBattle" });
    expect(state.battle!.oneBodyPools?.[FLESH_I_ONE_BODY_POOL_ID]).toEqual({
      life: 155,
      wounds: 0,
    });

    const checkpoint = fleshLethalBleedCheckpoint(state);
    state = checkpoint;
    log.length = 0;
    const drawn = step({ type: "drawInitiative" });
    step({ type: "resolveChoice", choiceId: drawn.pendingChoice!.id, optionId: "continue" });
    step({ type: "finishDungeonBattle" });
    expect(state.dungeon).toMatchObject({
      bossQuestVictory: true,
      defeatedRuinsBossIdentities: ["necromancer"],
      defeatedCoveBossIdentities: ["siren"],
      defeatedWarrensBossIdentities: ["flesh"],
    });
    step({ type: "leaveDungeon" });
    step({ type: "resolveChoice", choiceId: state.dungeon!.pending!.id, optionId: "agree" });
    step({ type: "summarizeDungeonQuest" });
    state = prepareHamlet(state, log, { handleDeaths: true, skillFallback: true });
    expect(state.dungeon!.questSummary).toMatchObject({ xpPerHero: 3, awarded: true });
    expect(applyCommand(state, { type: "enterDarkestDungeon" }).state).toBe(state);
    state = prepareHamletDay(state, log, { skillFallback: true });
    const ordinaryOffer = applyCommand(state, { type: "offerNextQuest" });
    expect(ordinaryOffer.events[0]).toMatchObject({
      type: "commandRefused",
      message: expect.stringContaining("进入最暗地牢"),
    });
    expect(ordinaryOffer.state).toBe(state);

    const cursor = state.dungeon!.cursor;
    step({ type: "enterDarkestDungeon" });
    expect(state.dungeon!.cursor).toBe(cursor + 2);
    const choice = state.dungeon!.pending!;
    expect(choice.options).toHaveLength(1);
    const questId = choice.options[0]!.id;
    expect(DARKEST_QUEST_IDS).toContain(questId);
    step({ type: "resolveChoice", choiceId: choice.id, optionId: questId });
    expect(state.dungeon).toMatchObject({
      phase: "awaitingProvisions",
      questDistribution: { questId },
      trinkets: { level: 3 },
    });
    expect(state.dungeon!.rooms).toHaveLength(16);
    expect(state.dungeon!.darkest?.monsterDeck).toHaveLength(26);
    expect(state.dungeon!.monsterPool).toBeUndefined();
    const roomCards = state.dungeon!.roomCards!;
    expect(roomCards.deck).toHaveLength(8);
    expect(
      roomCards.deck!.map((id) => roomCards.cards.find((card) => card.id === id)?.location),
    ).toEqual(Array(8).fill("darkestDungeon"));
    step({ type: "rollDungeonProvisions" });
    expect(
      log.reduce((current, command) => applyCommand(current, command).state, checkpoint),
    ).toEqual(state);
  },
);

it("迫近威胁身份不符时拒绝部署且保留原状态", () => {
  const initial = pendingBossRoom();
  const mismatched = {
    ...initial,
    dungeon: { ...initial.dungeon!, imminentThreatDescriptionCardId: "boss_ability:warrens:p007" },
  };
  const result = applyCommand(mismatched, { type: "prepareDungeonBattle" });
  expect(result.state).toBe(mismatched);
  expect(result.events).toEqual([expect.objectContaining({ type: "commandRefused" })]);
});

it("12 号房开战后 Get Them! 全落空仍在目标区域放桶并召唤", () => {
  const deployed = applyCommand(pendingBossRoom(vvulfIBossScript), {
    type: "prepareDungeonBattle",
  });
  expect(deployed.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  const started = applyCommand(deployed.state, { type: "startBattle" });
  expect(started.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  expect(started.state.dungeon?.roomCards?.active?.tileId).toBe("room_tile:warrens:12");
  const battle = started.state.battle!;
  expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(2);
  const heroes = battle.entities.filter(({ side }) => side === "hero");
  const positioned = {
    ...started.state,
    battle: {
      ...battle,
      entities: battle.entities.map((entity) => {
        const index = heroes.indexOf(entity);
        return index < 0 ? entity : { ...entity, areaId: ["E", "E", "B", "C"][index]!, dodge: 9 };
      }),
      encounter: { ...battle.encounter!, turn: { type: "monster", actorId: "vvulf" } as const },
    },
  };
  const results = Array.from({ length: 32 }, (_, seed) =>
    applyCommand({ ...positioned, seed }, { type: "autoMonsterTurn", actorId: "vvulf" }),
  );
  const miss = results.find(
    (result) =>
      result.state.battle?.vvulfBarrelAreaId === "E" &&
      result.events.some(
        (event) =>
          event.type === "monsterSkillTargetsResolved" &&
          event.resolutions.every(({ outcome }) => outcome === "miss"),
      ),
  );
  expect(miss).toBeDefined();
  expect(miss?.state.battle?.entities).toContainEqual(
    expect.objectContaining({ monsterCardId: "monster_medium:p027", areaId: "E" }),
  );
  const afterAttack = miss!.state.battle!;
  const timesUp = applyCommand(
    {
      ...miss!.state,
      battle: {
        ...afterAttack,
        encounter: { ...afterAttack.encounter!, turn: { type: "monster", actorId: "vvulf" } },
      },
    },
    { type: "prepareMonsterAction", actorId: "vvulf" },
  );
  expect(timesUp.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  expect(timesUp.state.battle?.vvulfBarrelAreaId).toBeUndefined();
  expect(timesUp.state.battle?.entities.find(({ id }) => id === heroes[0]!.id)?.wounds).toBe(10);
  expect(
    timesUp.state.battle?.entities.find(
      ({ monsterCardId }) => monsterCardId === "monster_medium:p027",
    )?.wounds,
  ).toBe(10);

  const beforeDefeat = {
    ...miss!.state,
    battle: {
      ...afterAttack,
      entities: afterAttack.entities.map((entity) =>
        entity.id === "vvulf"
          ? {
              ...entity,
              wounds: entity.life! - 1,
              statusStacks: [{ kind: "bleed" as const, amount: 2, remaining: 1 }],
            }
          : entity,
      ),
      encounter: {
        ...afterAttack.encounter!,
        deck: ["monster"] as const,
        turn: { type: "awaitingInitiative" } as const,
      },
    },
  };
  const drawn = applyCommand(beforeDefeat, { type: "drawInitiative" });
  const defeated = applyCommand(drawn.state, {
    type: "resolveChoice",
    choiceId: drawn.pendingChoice!.id,
    optionId: "continue",
  });
  expect(
    defeated.state.battle?.entities.filter(({ side, dead }) => side === "monster" && !dead),
  ).toEqual([]);
  expect(defeated.state.battle?.vvulfBarrelAreaId).toBeUndefined();
  expect(defeated.state.battle?.encounter?.turn).toEqual({ type: "finished", outcome: "victory" });
  const returned = applyCommand(defeated.state, { type: "finishDungeonBattle" });
  expect(returned.events.filter(({ type }) => type === "commandRefused")).toEqual([]);
  expect(returned.state.dungeon?.defeatedWarrensBossIdentities).toEqual(["brigandVvulf"]);
});

it("10 号房部署 Prince 与 Wilbur，英雄经过 E、F 分别获得一次腐蚀", () => {
  const initial = pendingBossRoom(swinePrinceIBossScript);
  const deployed = applyCommand(initial, { type: "prepareDungeonBattle" });
  expect(deployed.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(deployed.state.dungeon?.roomCards?.active?.tileId).toBe("room_tile:warrens:10");
  const started = applyCommand(deployed.state, { type: "startBattle" });
  expect(started.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(started.state.dungeon?.bossCombatThreatCeased).toBe(SWINE_PRINCE_I_SCRIPT_ID);
  const battle = started.state.battle!;
  expect(battle.areas.find((area) => area.id === "B")?.capacity).toBe(5);
  expect(battle.entities.filter((entity) => entity.side === "monster")).toMatchObject([
    { id: "swine-prince", areaId: "B", stance: "aggressive", stanceSlots: 2 },
    { areaId: "B", stance: "ranged", stanceSlots: 1 },
  ]);
  expect(battle.encounter?.deck.filter((side) => side === "monster")).toHaveLength(3);
  const hero = battle.entities.find((entity) => entity.hero === "HIGHWAYMAN")!;
  const state: GameState = {
    ...started.state,
    battle: {
      ...battle,
      encounter: {
        ...battle.encounter!,
        turn: { type: "hero", actorId: hero.id, actions: 2, usedSkillIds: [] },
      },
    },
  };
  const moved = applyCommand(state, { type: "moveHero", actorId: hero.id, path: ["E", "F"] });
  expect(moved.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(moved.state.battle!.entities.find((entity) => entity.id === hero.id)).toMatchObject({
    areaId: "F",
    wounds: hero.wounds,
    statusStacks: [
      { kind: "blight", amount: 1, remaining: 3 },
      { kind: "blight", amount: 1, remaining: 3 },
    ],
  });
  expect(moved.state.battle!.rngCursor).toBe(battle.rngCursor);

  const prepared: GameState = {
    ...state,
    battle: {
      ...state.battle!,
      shuffleIntents: [
        {
          entityId: hero.id,
          relativeToId: "swine-prince",
          move: { direction: "pull", distance: 1 },
        },
      ],
      shuffleContinuation: {
        type: "heroSkillResolved",
        actorId: hero.id,
        roll: null,
        message: "结算位移",
        resolution: fixedDamageResolution(hero, hero.skillIds[0]!),
      },
    },
  };
  const pending = applyCommand(prepared, { type: "resolveShuffles" });
  const shuffled = pending.pendingChoice
    ? applyCommand(pending.state, {
        type: "resolveChoice",
        choiceId: pending.pendingChoice.id,
        optionId: "E",
      })
    : pending;
  expect(shuffled.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  expect(shuffled.state.battle!.entities.find((entity) => entity.id === hero.id)).toMatchObject({
    areaId: "E",
    statusStacks: [{ kind: "blight", amount: 1, remaining: 3 }],
  });
});

it.each([
  {
    boss: swinePrinceIBossScript,
    roomId: "room:warrens:10",
    tileId: "room_tile:warrens:10",
    deployType: "deploySwinePrince" as const,
    wrongDeployType: "deployFlesh" as const,
  },
  {
    boss: fleshIBossScript,
    roomId: "room:warrens:11",
    tileId: "room_tile:warrens:11",
    deployType: "deployFlesh" as const,
    wrongDeployType: "deployVvulf" as const,
  },
  {
    boss: vvulfIBossScript,
    roomId: "room:warrens:12",
    tileId: "room_tile:warrens:12",
    deployType: "deployVvulf" as const,
    wrongDeployType: "deploySwinePrince" as const,
  },
])(
  "两步流：warrensBossTwoStep 先绑定 $roomId，再经 $deployType 部署并开战",
  ({ boss, roomId, tileId, deployType, wrongDeployType }) => {
    const initial = pendingBossRoom(boss);
    const bound = applyCommand(initial, {
      type: "prepareDungeonBattle",
      warrensBossTwoStep: true,
    });
    expect(bound.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(bound.state.battle).toBeUndefined();
    expect(bound.state.dungeon?.phase).toBe("awaitingRoom");
    expect(bound.state.dungeon?.roomCards?.active).toMatchObject({
      cardId: roomId,
      roomId: initial.dungeon!.position,
    });
    expect(bound.state.dungeon?.roomCards?.active?.tileId).toBeUndefined();

    const wrong = applyCommand(bound.state, { type: wrongDeployType });
    expect(wrong.events).toEqual([expect.objectContaining({ type: "commandRefused" })]);
    expect(wrong.state).toBe(bound.state);

    const deployed = applyCommand(bound.state, { type: deployType });
    expect(deployed.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(deployed.state.dungeon?.phase).toBe("inBattle");
    expect(deployed.state.dungeon?.roomCards?.active).toMatchObject({
      cardId: roomId,
      tileId,
    });
    const started = applyCommand(deployed.state, { type: "startBattle" });
    expect(started.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(started.state.dungeon?.bossCombatThreatCeased).toBe(boss.id);
  },
);
