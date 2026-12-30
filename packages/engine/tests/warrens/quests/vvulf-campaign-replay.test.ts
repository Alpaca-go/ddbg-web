import { revealedRoomAreas } from "../../../src/shared/dungeon/revealed-room-areas";
import { expect, it } from "vitest";
import {
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  CURRENT_WARRENS_LEVEL_THREE_QUESTS,
  type BasicQuestId,
} from "../../../../data/src/shared/quests/basic-quests";
import {
  WARRENS_STYGIAN_ROOM_RULES,
  LEGACY_WARRENS_STYGIAN_ROOM_RULES,
} from "../../../../data/src/warrens/rooms/stygian-rooms";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import {
  combatCardIdForPoolInstance,
  dungeonMonsterPoolThrough,
} from "../../../src/shared/core/monster-pool-runtime";
import { endAfterCasualties, removeCasualties } from "../../../src/shared/dungeon/encounter";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { drawInitialQuestOffers } from "../../../src/shared/hamlet/initial-quest-draw";
import { createCompactQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { VVULF_I_SCRIPT_ID } from "../../../src/warrens/bosses/vvulf/vvulf-i-threat";
import { survivalistServices } from "../../../src/shared/hamlet/hamlet-buildings";
import { monsterThreatFlatDamageBonus } from "../../../src/core/bosses/threat-passive-runtime";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE } from "../../helpers/weald-face-the-threat-natural-seed-scan";

const packs = ["core", "warrens"] as const;
const sources = withWarrensQuestSources(coreQuestSources);
const version = CURRENT_WARRENS_LEVEL_ONE_QUESTS;
const drawMode = "hamlet-quest-draw:split-ruins-warrens";
const preferred = [
  "quest:p019",
  "quest:warrens:p009",
  "quest:warrens:p001",
  "quest:warrens:p002",
  "quest:warrens:p005",
];
const pick = (offers: readonly string[]) =>
  (preferred.find((id) => offers.includes(id)) ??
    offers.find((id) => id !== "quest:warrens:p003") ??
    offers[0]!) as BasicQuestId;

it("公开命令完成两趟普通出征、击败 Vvulf 并进入 II 幕，完整日志可重放", () => {
  const seed = 13;
  const start: QuestStart = {
    seed,
    questId: pick(drawInitialQuestOffers(seed, packs, drawMode, version).offers),
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    initialQuestDrawMode: drawMode,
    warrensLevelOneQuests: version,
    bossEdgeRooms: true,
    stygianRoomRules: "full",
  };
  let game = createCampaignQuest(
    seed,
    start.questId,
    start.mode,
    start.party,
    sources,
    packs,
    drawMode,
  );
  const log: Command[] = [];
  const reload = () => {
    const save = createCompactQuestSave(start, log, game, sources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
    expect(restored.game).toEqual(game);
    expect(restored.commands).toEqual(log);
    game = restored.game;
  };
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    const refused = result.events.find(({ type }) => type === "commandRefused");
    if (refused) throw new Error(`${command.type}: ${refused.message}`);
    log.push(command);
    game = result.state;
  };
  const embark = (
    target?:
      "quest:warrens:p006" | "quest:warrens:p007" | "quest:warrens:p008" | "quest:warrens:p010",
  ) => {
    game = normalizeSkillSlots(game, log);
    step({ type: "offerNextQuest" });
    const draw = game.dungeon!.pending!;
    if (draw.id.startsWith("hamlet-quest-draw:")) {
      const mode = target ? "hamlet-quest-draw:warrens-two" : drawMode;
      const option = draw.options.find(({ id }) => id === mode) ?? draw.options[0]!;
      step({ type: "resolveChoice", choiceId: draw.id, optionId: option.id });
    }
    const offer = game.dungeon!.pending!;
    step({
      type: "resolveChoice",
      choiceId: offer.id,
      optionId: target ?? pick(offer.options.map(({ id }) => id)),
      bossEdgeRooms: true,
    });
  };
  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
    chainCrowding: true,
  });
  expect(game.dungeon?.activeBossThreatScriptId).toBe(VVULF_I_SCRIPT_ID);
  for (let trip = 0; trip < 3; trip++) {
    const questId = game.dungeon!.questDistribution!.questId as BasicQuestId;
    if (trip === 2) {
      expect(questId).toBe("quest:p019");
      expect(game.dungeon?.bossExpeditionRegion).toBe("warrens");
      reload();
    }
    const run = naturalQuest(seed, questId, true, sources, 4, {
      continueFrom: game,
      survival: true,
      emergencyHeal: true,
      handleDeaths: true,
      preferStagecoachRevival: true,
      radiantScouting: true,
      restThreshold: 4,
      heroAction: useCombatProvisions,
      allTrinkets: true,
      ...(trip < 2 && questId !== "quest:p003" ? { exitAfterBattles: 1 } : {}),
    });
    if (run.stopReason || run.state.dungeon?.campaignFailure)
      throw new Error(
        `${trip + 1}/${questId}: ${run.stopReason ?? run.state.dungeon?.campaignFailure}`,
      );
    log.push(...run.commands);
    game = prepareHamlet(run.state, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
    if (trip < 2) embark();
  }
  expect(game.dungeon).toMatchObject({
    bossQuestVictory: true,
    defeatedWarrensBossIdentities: ["brigandVvulf"],
    questSummary: { xpPerHero: 3, awarded: true },
    hamletReturn: { phase: "complete" },
  });
  reload();
  const beforeAdvance = game;
  const stygianAdvanceII = applyCommand(
    {
      ...game,
      dungeon: {
        ...game.dungeon!,
        mode: "stygian",
        warrensStygianRoomRules: WARRENS_STYGIAN_ROOM_RULES,
      },
    },
    {
      type: "advanceRuinsAct",
      warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
      warrensSwinePrinceII: true,
      warrensFleshII: true,
      warrensVvulfII: true,
    },
  );
  expect(stygianAdvanceII.events.filter((e) => e.type === "commandRefused")).toEqual([]);
  expect(stygianAdvanceII.state.dungeon).toMatchObject({
    campaignLevel: 2,
    mode: "stygian",
    warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  });
  const bossLogLength = log.length;
  step({ type: "advanceRuinsAct" });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark();
  expect(game.dungeon).toMatchObject({
    phase: "awaitingProvisions",
    campaignLevel: 2,
    defeatedWarrensBossIdentities: ["brigandVvulf"],
    monsterPool: { location: "ruins" },
  });
  const completed = game.dungeon?.completedRegularQuests;
  expect(completed).toHaveLength(2);
  expect(completed).toContainEqual(
    expect.objectContaining({
      questId: expect.stringMatching(/^quest:warrens:/),
      campaignLevel: 1,
    }),
  );
  reload();

  game = beforeAdvance;
  log.length = bossLogLength;
  step({ type: "advanceRuinsAct", warrensLevelTwoQuests: true });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark();
  expect(game.dungeon).toMatchObject({
    campaignLevel: 2,
    questDistribution: { questId: "quest:warrens:p009" },
    monsterPool: { location: "warrens", warrensSourceVersion: "level-two-v1" },
  });
  const pool = game.dungeon!.monsterPool!;
  const instances = dungeonMonsterPoolThrough(pool, 2);
  const local = instances.filter(({ instanceId }) =>
    instanceId.startsWith("monster-deck:warrens:"),
  );
  expect(local).toHaveLength(17);
  expect(local).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        instanceId: "monster-deck:warrens:p001",
        cardId: "monster_medium:warrens:p001",
      }),
      expect.objectContaining({
        instanceId: "monster-deck:warrens:p016",
        cardId: "monster_large:warrens:p008",
        edge: "front",
        stanceSlots: 2,
      }),
      expect.objectContaining({
        instanceId: "monster-deck:warrens:p017",
        cardId: "monster_large:warrens:p001",
        edge: "front",
        stanceSlots: 2,
      }),
    ]),
  );
  for (const instance of instances) {
    expect(combatCardIdForPoolInstance(pool, instance.instanceId)).toBe(instance.cardId);
    expect(
      game.dungeon!.battleCatalog!.monsters.find(({ id }) => id === instance.cardId)?.level,
    ).toBeLessThanOrEqual(2);
  }
  reload();
  const deployed = new Set<string>();
  const mapping = naturalQuest(seed, "quest:warrens:p009", true, sources, 2, {
    continueFrom: game,
    survival: true,
    emergencyHeal: true,
    handleDeaths: true,
    preferStagecoachRevival: true,
    restThreshold: 4,
    heroAction: useCombatProvisions,
    allTrinkets: true,
    observe(state, command) {
      if (command.type === "startDungeonBattle") {
        for (const entity of state.battle?.entities ?? [])
          if (entity.monsterCardId) deployed.add(entity.monsterCardId);
      }
    },
  });
  expect(mapping.stopReason).toBeNull();
  expect(mapping.state.dungeon?.campaignFailure).toBeUndefined();
  expect(mapping.state.dungeon?.questSummary).toMatchObject({
    clearedRoomIds: ["B", "C", "E"],
    xpPerHero: 1,
  });
  expect(deployed).toContain("monster_large:warrens:p001");
  log.push(...mapping.commands);
  game = prepareHamlet(mapping.state, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p009",
    awarded: true,
  });
  expect(game.dungeon?.completedRegularQuests).toContainEqual({
    campaignLevel: 2,
    questId: "quest:warrens:p009",
  });
  reload();

  game = beforeAdvance;
  log.length = bossLogLength;
  step({ type: "advanceRuinsAct", warrensLevelTwoQuests: "ringleaders-v1" });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark("quest:warrens:p006");
  expect(game.dungeon).toMatchObject({
    campaignLevel: 2,
    questDistribution: { questId: "quest:warrens:p006" },
    monsterPool: { location: "warrens", warrensSourceVersion: "level-two-v1" },
  });
  reload();
  step({ type: "rollDungeonProvisions" });
  while (game.dungeon?.pending) {
    const { id, options } = game.dungeon.pending;
    step({ type: "resolveChoice", choiceId: id, optionId: options[0]!.id });
  }
  expect(game.dungeon?.phase).toBe("ready");
  reload();

  // Controlled combat fixtures begin after the full embark and provision logs have replayed.
  const objectiveIds = game
    .dungeon!.rooms.filter(({ kind }) => kind === "objective")
    .map(({ id }) => id);
  expect(objectiveIds).toHaveLength(3);
  const skiverId = "monster-deck:warrens:p018";
  const carrionId = "monster-deck:warrens:p016";
  for (const roomId of objectiveIds) {
    const dungeon = game.dungeon!;
    game = {
      ...game,
      dungeon: {
        ...dungeon,
        position: roomId,
        phase: "awaitingRoom",
        rooms: dungeon.rooms.map((room) =>
          room.id === roomId ? { ...room, revealed: true } : room,
        ),
      },
    };
    step({ type: "prepareDungeonBattle" });
    expect(game.dungeon?.roomCards?.active).toMatchObject({
      roomId,
      cardId: "room:warrens:09",
      tileId: "room_tile:warrens:09",
    });
    step({ type: "prepareDungeonMonsters" });
    expect(game.dungeon?.monsterPool?.active?.monsters).toEqual([
      expect.objectContaining({ instanceId: skiverId, stance: "support", stanceSlots: 1 }),
      expect.objectContaining({ instanceId: carrionId, stance: "aggressive", stanceSlots: 2 }),
      expect.objectContaining({ stance: "ranged", stanceSlots: 1 }),
    ]);
    expect(game.dungeon?.monsterPool?.remaining).not.toContain(carrionId);
    step({ type: "startDungeonBattle" });
    step({ type: "startBattle" });

    const withCasualty = (id: string): GameState => {
      const battle = game.battle!;
      return {
        ...game,
        battle: {
          ...battle,
          entities: battle.entities.map((entity) =>
            entity.id === id ? { ...entity, wounds: entity.life!, dead: true } : entity,
          ),
        },
      };
    };
    expect(endAfterCasualties({ state: withCasualty(carrionId), events: [] })).toBeNull();
    const won = endAfterCasualties({ state: withCasualty(skiverId), events: [] })!;
    expect(won.state.battle?.encounter?.turn).toEqual({ type: "finished", outcome: "victory" });
    expect(won.state.battle?.entities.find(({ id }) => id === carrionId)?.dead).toBe(false);
    game = won.state;
    step({ type: "finishDungeonBattle" });
    expect(game.dungeon?.rooms.find(({ id }) => id === roomId)?.cleared).toBe(true);
    expect(game.dungeon?.monsterPool?.remaining).toContain(carrionId);
    expect(game.dungeon?.monsterPool?.remaining).not.toContain(skiverId);
  }
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  game = prepareHamlet(game, [], WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p006",
    clearedRoomIds: [...objectiveIds].sort(),
    xpPerHero: 3,
    stagecoachXp: 3,
    awarded: true,
  });
  game = beforeAdvance;
  log.length = bossLogLength;
  step({ type: "advanceRuinsAct", warrensLevelTwoQuests: "carrion-infestation-v1" });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark("quest:warrens:p007");
  step({ type: "rollDungeonProvisions" });
  while (game.dungeon?.pending) {
    const { id, options } = game.dungeon.pending;
    step({ type: "resolveChoice", choiceId: id, optionId: options[0]!.id });
  }
  expect(game.dungeon?.phase).toBe("ready");
  reload();

  const dungeon = game.dungeon!;
  const roomId = dungeon.rooms.find(({ kind }) => kind === "objective")!.id;
  game = {
    ...game,
    dungeon: {
      ...dungeon,
      position: roomId,
      phase: "awaitingRoom",
      rooms: dungeon.rooms.map((room) => (room.id === roomId ? { ...room, revealed: true } : room)),
    },
  };
  step({ type: "prepareDungeonBattle" });
  const revealed = revealedRoomAreas(game.dungeon!);
  step({ type: "prepareDungeonMonsters" });
  step({ type: "startDungeonBattle" });
  expect(revealed).toEqual(game.battle!.areas);
  step({ type: "startBattle" });
  const originals = game.battle!.entities.filter(({ side }) => side === "monster");
  expect(originals.map(({ monsterCardId }) => monsterCardId)).toEqual([
    "monster_large:warrens:p008",
    "monster_medium:warrens:p013",
    "monster_medium:warrens:p013",
  ]);
  const large = originals[0]!;
  game = {
    ...game,
    battle: {
      ...game.battle!,
      encounter: { ...game.battle!.encounter!, actedIds: [large.id] },
    },
  };
  const kill = (ids: readonly string[]) => {
    const b = game.battle!;
    const entities = b.entities.map((entity) =>
      ids.includes(entity.id) ? { ...entity, dead: true, wounds: entity.life! } : entity,
    );
    const result = removeCasualties(
      { state: { ...game, battle: { ...b, entities } }, events: [] },
      ids,
    );
    expect(result.events).not.toContainEqual(expect.objectContaining({ type: "commandRefused" }));
    game = result.state;
    expect(game.battle?.encounter).toEqual(b.encounter);
    expect(game.battle?.rngCursor).toBe(b.rngCursor);
    for (const id of ids) {
      const before = b.entities.find((entity) => entity.id === id)!;
      expect(game.battle?.entities.find((entity) => entity.id === id)).toMatchObject({
        areaId: before.areaId,
        stance: before.stance,
        stanceSlots: 1,
        wounds: 0,
        dead: false,
      });
    }
    return endAfterCasualties(result);
  };
  expect(kill([large.id])).toBeNull();
  expect(game.battle?.entities.find(({ id }) => id === large.id)?.monsterCardId).toBe(
    "monster_medium:warrens:p013",
  );
  const won = kill(originals.map(({ id }) => id))!;
  expect(won.state.battle?.encounter?.turn).toEqual({ type: "finished", outcome: "victory" });
  expect(
    won.state.battle?.entities
      .filter(({ side, dead }) => side === "monster" && !dead)
      .map(({ monsterCardId }) => monsterCardId),
  ).toEqual(["monster_medium:p031", "monster_medium:p031", "monster_medium:p031"]);
  game = won.state;
  step({ type: "finishDungeonBattle" });
  expect(game.dungeon?.monsterPool?.remaining).toContain(large.id);
  expect(game.dungeon?.monsterPool?.remaining).toContain(originals[1]!.id);
  expect(game.dungeon?.monsterPool?.remaining).toContain(originals[2]!.id);
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  game = prepareHamlet(game, [], WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p007",
    clearedRoomIds: [roomId],
    xpPerHero: 1,
    awarded: true,
  });

  game = beforeAdvance;
  log.length = bossLogLength;
  step({ type: "advanceRuinsAct", warrensLevelTwoQuests: "bait-them-out-v1" });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark("quest:warrens:p008");
  step({ type: "rollDungeonProvisions" });
  while (game.dungeon?.pending) {
    const { id, options } = game.dungeon.pending;
    step({ type: "resolveChoice", choiceId: id, optionId: options[0]!.id });
  }
  reload();

  const baitDungeon = game.dungeon!;
  const emptyRoom = baitDungeon.rooms.find(({ kind }) => kind === "empty")!.id;
  game = {
    ...game,
    dungeon: {
      ...baitDungeon,
      position: emptyRoom,
      rooms: baitDungeon.rooms.map((room) =>
        room.id === emptyRoom ? { ...room, revealed: true, cleared: true } : room,
      ),
    },
  };
  const roomCards = new Set<string>();
  for (let count = 1; count <= 2; count++) {
    const original = game;
    const dungeon = game.dungeon!;
    const food = dungeon.explorationSetup!.provisions.filter(({ face }) => face === "food").length;
    const expectedRoom = dungeon.roomCards?.deck?.[0];
    step({ type: "baitSwineSkiver" });
    expect(applyCommand(original, { type: "baitSwineSkiver" }).state).toEqual(game);
    expect(game.dungeon?.position).toBe(emptyRoom);
    expect(game.battle?.encounter).toBeDefined();
    expect(game.battle?.provisions?.filter(({ face }) => face === "food")).toHaveLength(food - 1);
    const selected = game.dungeon!.roomCards!.active!.cardId;
    if (expectedRoom) expect(selected).toBe(expectedRoom);
    roomCards.add(selected);
    const battle = game.battle!;
    expect(
      battle.entities
        .filter(({ side }) => side === "monster")
        .map(({ monsterCardId }) => monsterCardId),
    ).toContain("monster_medium:warrens:p018");
    expect(
      battle.entities
        .filter(({ side }) => side === "monster")
        .every(({ stanceSlots }) => stanceSlots === 1),
    ).toBe(true);
    const defeated = battle.entities.map((entity) =>
      entity.side === "monster" ? { ...entity, dead: true, wounds: entity.life! } : entity,
    );
    game = endAfterCasualties({
      state: { ...game, battle: { ...battle, entities: defeated } },
      events: [],
    })!.state;
    step({ type: "finishDungeonBattle" });
    expect(game.dungeon?.position).toBe(emptyRoom);
    expect(game.dungeon?.baitThemOutKills).toBe(count);
    expect(game.dungeon?.baitThemOutRoomId).toBeUndefined();
    expect(game.dungeon?.monsterPool?.remaining).not.toContain("monster-deck:warrens:p018");
  }
  expect(roomCards.size).toBe(2);
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  game = prepareHamlet(game, [], WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p008",
    swineSkiverKills: 2,
    xpPerHero: 2,
    awarded: true,
  });

  game = beforeAdvance;
  log.length = bossLogLength;
  step({ type: "advanceRuinsAct", warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark("quest:warrens:p010");
  step({ type: "rollDungeonProvisions" });
  while (game.dungeon?.pending) {
    const { id, options } = game.dungeon.pending;
    step({ type: "resolveChoice", choiceId: id, optionId: options[0]!.id });
  }
  reload();

  const newBreedDungeon = game.dungeon!;
  const lairId = newBreedDungeon.rooms.find(({ kind }) => kind === "lair")!.id;
  game = {
    ...game,
    dungeon: {
      ...newBreedDungeon,
      position: lairId,
      phase: "awaitingRoom",
      rooms: newBreedDungeon.rooms.map((room) =>
        room.id === lairId ? { ...room, revealed: true } : room,
      ),
    },
  };
  step({ type: "prepareDungeonBattle" });
  step({ type: "prepareDungeonMonsters" });
  step({ type: "startDungeonBattle" });
  step({ type: "startBattle" });
  const newBreedBattle = game.battle!;
  const immunities = newBreedBattle.monsters!.filter(
    ({ immuneToTargetConditions }) => immuneToTargetConditions,
  );
  expect(immunities.map(({ id }) => id)).toEqual(
    expect.arrayContaining(["monster_large:warrens:p001", "monster_large:warrens:p008"]),
  );
  expect(
    newBreedBattle.monsters!.find(({ id }) => id === "monster_medium:p050")
      ?.immuneToTargetConditions,
  ).toBeUndefined();
  const cleared = newBreedBattle.entities.map((entity) =>
    entity.side === "monster" ? { ...entity, dead: true, wounds: entity.life! } : entity,
  );
  game = endAfterCasualties({
    state: { ...game, battle: { ...newBreedBattle, entities: cleared } },
    events: [],
  })!.state;
  step({ type: "finishDungeonBattle" });
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  game = prepareHamlet(game, [], WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p010",
    clearedRoomIds: [lairId],
    xpPerHero: 1,
    awarded: true,
  });

  game = beforeAdvance;
  log.length = bossLogLength;
  step({
    type: "advanceRuinsAct",
    warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
    warrensSwinePrinceII: true,
  });
  expect(game.dungeon).toMatchObject({
    activeBossThreatScriptId: "boss:warrens:swine_prince:2",
    imminentThreatDescriptionCardId: "boss_ability:warrens:p008",
    campaignLevel: 2,
  });
  reload();

  expect(survivalistServices(game.dungeon!)[0]).toMatchObject({ amount: 0, cost: 1 });
  expect(monsterThreatFlatDamageBonus(game.dungeon!, ["Beast", "Large"])).toBe(4);
  expect(monsterThreatFlatDamageBonus(game.dungeon!, ["Human"])).toBe(0);
  expect(
    monsterThreatFlatDamageBonus(
      {
        ...game.dungeon!,
        questDistribution: { ...game.dungeon!.questDistribution!, questId: "quest:p007" },
      },
      ["Beast"],
    ),
  ).toBe(0);
  // 两次普通任务与战斗伤亡用受控夹具；威胁抽取已经通过完整日志重放。
  const advanced = game.dungeon!;
  game = {
    ...game,
    dungeon: {
      ...advanced,
      completedRegularQuests: [
        ...advanced.completedRegularQuests!,
        { questId: "quest:warrens:p009", campaignLevel: 2 },
        { questId: "quest:warrens:p010", campaignLevel: 2 },
      ],
    },
  };
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark();
  expect(game.dungeon).toMatchObject({
    questDistribution: { questId: "quest:p019" },
    bossExpeditionRegion: "warrens",
    warrensSwinePrinceII: true,
    monsterPool: { location: "warrens", warrensSourceVersion: "level-two-v1" },
    faceTheThreatEmbarkPlan: { resolvedScriptId: "boss:warrens:swine_prince:2" },
  });
  step({ type: "rollDungeonProvisions" });
  while (game.dungeon?.pending) {
    const { id, options } = game.dungeon.pending;
    step({ type: "resolveChoice", choiceId: id, optionId: options[0]!.id });
  }
  const princeDungeon = game.dungeon!;
  const princeRoom = princeDungeon.rooms.find(({ kind }) => kind === "objective")!.id;
  game = {
    ...game,
    dungeon: {
      ...princeDungeon,
      position: princeRoom,
      phase: "awaitingRoom",
      rooms: princeDungeon.rooms.map((room) =>
        room.id === princeRoom ? { ...room, revealed: true } : room,
      ),
    },
  };
  step({ type: "prepareDungeonBattle" });
  expect(game.dungeon?.roomCards?.active).toMatchObject({
    cardId: "room:warrens:10",
    tileId: "room_tile:warrens:10",
  });
  step({ type: "startBattle" });
  const princeBattle = game.battle!;
  expect(princeBattle.entities.filter(({ side }) => side === "monster")).toEqual([
    expect.objectContaining({
      monsterCardId: "monster_large:warrens:p006",
      stance: "aggressive",
      life: 121,
    }),
    expect.objectContaining({
      monsterCardId: "monster_medium:warrens:p021",
      stance: "ranged",
      life: 18,
    }),
  ]);
  expect(princeBattle.encounter?.deck.filter((side) => side === "monster")).toHaveLength(3);
  expect(game.dungeon?.bossCombatThreatCeased).toBe("boss:warrens:swine_prince:2");
  expect(monsterThreatFlatDamageBonus(game.dungeon!, ["Beast"])).toBe(0);
  const casualties = princeBattle.entities.map((entity) =>
    entity.side === "monster" ? { ...entity, dead: true, wounds: entity.life! } : entity,
  );
  game = endAfterCasualties({
    state: { ...game, battle: { ...princeBattle, entities: casualties } },
    events: [],
  })!.state;
  step({ type: "finishDungeonBattle" });
  expect(game.dungeon?.defeatedWarrensBossIdentities).toEqual(["brigandVvulf", "swinePrince"]);
  step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  game = prepareHamlet(game, [], WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:p019",
    xpPerHero: 3,
    awarded: true,
  });
  const thirdAct = {
    type: "advanceRuinsAct",
    warrensLevelThreeQuests: CURRENT_WARRENS_LEVEL_THREE_QUESTS,
    warrensSwinePrinceIII: true,
    warrensFleshIII: true,
    warrensVvulfIII: true,
  } as const;
  const oldStygian = {
    ...game,
    dungeon: {
      ...game.dungeon!,
      mode: "stygian",
      warrensStygianRoomRules: LEGACY_WARRENS_STYGIAN_ROOM_RULES,
    },
  } as const;
  expect(applyCommand(oldStygian, thirdAct).events[0]?.type).toBe("commandRefused");
  const stygianAdvanceIII = applyCommand(
    {
      ...oldStygian,
      dungeon: { ...oldStygian.dungeon, warrensStygianRoomRules: WARRENS_STYGIAN_ROOM_RULES },
    },
    thirdAct,
  );
  expect(stygianAdvanceIII.events.filter((e) => e.type === "commandRefused")).toEqual([]);
  expect(stygianAdvanceIII.state.dungeon).toMatchObject({
    campaignLevel: 3,
    mode: "stygian",
    warrensLevelThreeQuests: CURRENT_WARRENS_LEVEL_THREE_QUESTS,
  });

  step({ type: "advanceRuinsAct" });
  expect(game.dungeon).toMatchObject({
    campaignLevel: 3,
    monsterPool: { location: "ruins" },
    defeatedWarrensBossIdentities: ["brigandVvulf", "swinePrince"],
  });
}, 90_000);
