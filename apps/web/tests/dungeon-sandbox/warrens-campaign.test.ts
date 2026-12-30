import { playNaturalBattle } from "../../../../packages/engine/tests/helpers/natural-battle";
import { replayQuestLog } from "../../../../packages/engine/src/shared/quest/quest-save";
import { isQuestProvisionId } from "@ddbg/engine";
import { embarkGearIssues } from "../../src/dungeon-sandbox/hamlet/embark-gear";
import { expect, it } from "vitest";
import "./web-catalogs";
import { checkpoint as backupCheckpoint } from "../../src/dungeon-sandbox/save/checkpoint";
import { playDarkestVictory } from "./darkest-victory";
import {
  applyCommand,
  computeRuleStateDigest,
  createCampaignQuest,
  createCompactQuestSave,
  createQuestRecoveryCopy,
  prepareCompactQuestSave,
  createQuestSave,
  drawInitialQuestOffers,
  loadQuestSave,
  projectRuleStateCore,
  readDarkestDungeonEntryReadiness,
  readHeroProfile,
  type Command,
  type GameState,
  type QuestStart,
} from "@ddbg/engine";
import {
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  CURRENT_WARRENS_LEVEL_THREE_QUESTS,
} from "../../../../packages/data/src/shared/quests/basic-quests";
import { withReplayCardValidation } from "../../../../packages/engine/src/shared/core/card-validation";
import {
  naturalParty,
  naturalQuest,
} from "../../../../packages/engine/tests/helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE as hamlet } from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-seed-scan";
import {
  heroSkillOptions,
  monsterSkillOptions,
  startBattleCommand,
} from "../../src/battle/battle-command-options";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import {
  locationBossRoomName,
  ruinsBossRoomEntryVisible,
} from "../../src/dungeon-sandbox/expedition/ruins-boss-room-actions";

// 测试策略只提供行动和目标，开战和技能选项取自网页按钮。
function battleInput(command: Command): Command {
  if (command.type === "startBattle") return startBattleCommand;
  if (command.type === "playMonsterSkill") return { ...command, ...monsterSkillOptions };
  if (command.type === "playHeroSkillTargets") return { ...command, ...heroSkillOptions };
  if (command.type === "playHeroSkill") {
    const { type, actorId, skillId, targetId } = command;
    return { type, actorId, skillId, targetId, ...heroSkillOptions };
  }
  return command;
}

// 已走通的六轮玩家选择。技能、目标、移动路径和行动次数仍由引擎逐条验证。
function swinePrinceTurns() {
  const cast =
    (skillId: string, targetId = "swine-prince") =>
    (actorId: string): Command => ({
      type: "playHeroSkill",
      actorId,
      skillId,
      targetId,
      face: "front",
    });
  const move =
    (...path: string[]) =>
    (actorId: string): Command => ({ type: "moveHero", actorId, path });
  const back = (actorId: string): Command => ({
    type: "changeStance",
    actorId,
    direction: "backward",
  });
  const mace = cast("hero_skill:core:h05:p085");
  const pistol = cast("hero_skill:core:h04:p067");
  const bounty = cast("hero_skill:core:h03:p043");
  const pointBlank = cast("hero_skill:core:h04:p070");
  const incision = cast("hero_skill:core:h07:p136");
  const blast = cast("hero_skill:core:h07:p127");
  const pull = cast("hero_skill:core:h03:p049");
  const actions = [
    [
      mace,
      mace,
      cast("hero_skill:core:h04:p073"),
      pistol,
      move("E"),
      bounty,
      move("E", "G"),
      cast("hero_skill:core:h07:p139", "hero-3"),
    ],
    [
      mace,
      move("E"),
      pistol,
      back,
      bounty,
      back,
      blast,
      cast("hero_skill:core:h07:p139", "replacement-8"),
    ],
    [mace, move("B"), pistol, move("A"), back, move("G"), move("E", "B"), incision],
    [mace, back, pointBlank, pistol, move("A"), incision, move("E"), pull],
    [
      back,
      cast("hero_skill:core:h05:p097", "replacement-1"),
      pointBlank,
      pistol,
      blast,
      back,
      move("B"),
      bounty,
    ],
    [move("A"), mace, pistol, pistol, move("E"), pull],
  ].flat();
  return (game: GameState) => {
    const provision = useCombatProvisions(game);
    if (provision || game.dungeon?.roomCards?.active?.cardId !== "room:warrens:10")
      return provision;
    const turn = game.battle?.encounter?.turn;
    const next = actions.shift();
    if (!next || turn?.type !== "hero") throw new Error("猪王战行动顺序发生变化");
    return next(turn.actorId);
  };
}

function checkDisruption(
  start: QuestStart,
  log: Command[],
  game: GameState,
  original: readonly string[],
) {
  const d = game.dungeon!;
  expect(original).toHaveLength(9);
  expect(d.roomCards!.deck).toEqual(
    original.filter((id) => !["room:ruins:04", "room:ruins:08"].includes(id)),
  );
  const carried = (deck: readonly string[]) => ({
    ...game,
    dungeon: { ...d, roomCards: { ...d.roomCards!, deck } },
  });
  const v1 = createQuestSave(start, log, game, taskSources);
  const v2 = createCompactQuestSave(start, log, game, taskSources);
  const legacy = (deck: readonly string[]) => ({
    ...v2,
    snapshot: projectRuleStateCore(carried(deck)),
    stateDigest: computeRuleStateDigest(carried(deck)),
  });
  const load = (save: unknown) => loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
  expect(load({ ...v1, snapshot: carried(original) }).game).toEqual(game);
  expect(load(legacy(original)).game).toEqual(game);
  // 仅允许原顺序。即使只交换两张旁置牌、且摘要与输入快照自洽，也必须拒绝。
  const swapped = original.map((id) =>
    id === "room:ruins:04" ? "room:ruins:08" : id === "room:ruins:08" ? "room:ruins:04" : id,
  );
  expect(() => load(legacy(swapped))).toThrow(/快照与回放不一致/);
}

// Bigger Troubles 先丢弃食腐虫。任务随后放置两只大型怪，或大型怪与两只小食腐虫。
function checkCarrion(start: QuestStart, log: Command[], game: GameState, twoLarge: boolean) {
  const d = game.dungeon!;
  const pool = d.monsterPool!;
  const active = pool.active!.monsters.map((m) => m.instanceId);
  const all = [...pool.remaining!, ...pool.discarded, ...active];
  const eater = "monster-deck:warrens:p013";
  expect(all).toHaveLength(55);
  expect(new Set(all).size).toBe(all.length);
  expect(active).toEqual(
    twoLarge
      ? ["monster-deck:warrens:p017", "monster-deck:warrens:p016"]
      : ["monster-deck:warrens:p016", eater, "monster-deck:warrens:p014"],
  );
  expect(pool.discarded.includes(eater)).toBe(twoLarge);

  // 根据这两条实际旧档复现重复实例，不从待测迁移逻辑生成期望值。
  const oldPool = twoLarge
    ? { ...pool, remaining: [eater, ...pool.remaining!] }
    : { ...pool, discarded: [pool.discarded[0]!, eater, ...pool.discarded.slice(1)] };
  const oldGame = { ...game, dungeon: { ...d, monsterPool: oldPool } };
  const v1 = createQuestSave(start, log, game, taskSources);
  const v2 = createCompactQuestSave(start, log, game, taskSources);
  const legacy = (state: GameState) => ({
    ...v2,
    snapshot: projectRuleStateCore(state),
    stateDigest: computeRuleStateDigest(state),
  });
  const load = (save: unknown) => loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
  expect(load({ ...v1, snapshot: oldGame }).game).toEqual(game);
  expect(load(legacy(oldGame)).game).toEqual(game);
  const altered = { ...oldPool, discarded: [...oldPool.discarded].reverse() };
  expect(() => load(legacy({ ...game, dungeon: { ...d, monsterPool: altered } }))).toThrow(
    /快照与回放不一致/,
  );
}

function checkSmithLoadout(game: GameState, start: QuestStart, log: readonly Command[]) {
  const sheet = readHeroProfile(game, "hero-2")!;
  const active = sheet.skills!.find((s) => s.temporary)!;
  const reserve = sheet.skills!.find((s) => !s.equipped)!;
  expect(active.base.name).toBe("Pistol Shot");
  expect(active.temporary?.level).toBe(3);
  const change = (state: GameState, skillIds: readonly string[]) =>
    applyCommand(
      state,
      campaignCommand(state, {
        type: "setEquippedSkills",
        actorId: sheet.hero.id,
        skillIds,
      }),
    ).state;
  const swap = campaignCommand(game, {
    type: "setEquippedSkills",
    actorId: sheet.hero.id,
    skillIds: sheet.hero.skillIds!.map((id) => (id === active.base.id ? reserve.base.id : id)),
  });
  const swapped = applyCommand(game, swap).state;
  expect(swapped).not.toBe(game);
  const problems = embarkGearIssues(swapped);
  expect(problems).toHaveLength(1);
  expect(problems[0]?.missing).toEqual(["Pistol Shot"]);
  const restore = problems[0]!.fixes.find((f) => !f.skillIds.includes(reserve.base.id))!;
  // 老版本允许换下原卡后抽任务。导出抽牌前副本，再装回原技能，下一张任务必须相同。
  const offer = campaignCommand(swapped, { type: "enterDarkestDungeon" });
  const locked = applyCommand(swapped, offer).state;
  expect(locked.dungeon!.pending?.id).toMatch(/^hamlet-next-quest:/);
  const copy = createQuestRecoveryCopy(
    prepareCompactQuestSave(start, [...log, swap, offer], locked),
    taskSources,
    "beforeQuest",
  );
  expect(copy.commands).toEqual([...log, swap]);
  const checkpoint = loadQuestSave(copy, taskSources).game;
  expect(computeRuleStateDigest(checkpoint)).toBe(computeRuleStateDigest(swapped));
  const ready = change(checkpoint, restore.skillIds);
  const replayed = applyCommand(ready, offer).state.dungeon!;
  expect(replayed.nextQuestOffers).toEqual(locked.dungeon!.nextQuestOffers);
  expect(replayed.cursor).toBe(locked.dungeon!.cursor);
  expect(embarkGearIssues(ready)).toEqual([]);
  expect(ready.dungeon!.cursor).toBe(game.dungeon!.cursor);
  expect(ready.dungeon!.gold).toBe(game.dungeon!.gold);
  expect(ready.dungeon!.heroes).toEqual(game.dungeon!.heroes);
}

function playCampaign() {
  const seed = 13,
    split = "hamlet-quest-draw:split-ruins-warrens";
  const packs = ["core", "warrens"] as const;
  const start: QuestStart = {
    seed,
    questId: "quest:warrens:p002",
    mode: "radiant",
    party: naturalParty,
    contentPacks: [...packs],
    initialQuestDrawMode: split,
    bossEdgeRooms: true,
    stygianRoomRules: "full",
    warrensLevelOneQuests: CURRENT_WARRENS_LEVEL_ONE_QUESTS,
    warrensGameplayRules: true,
  };
  expect(
    drawInitialQuestOffers(seed, packs, split, CURRENT_WARRENS_LEVEL_ONE_QUESTS).offers,
  ).toContain(start.questId);
  let game = createCampaignQuest(
    seed,
    start.questId,
    start.mode,
    start.party,
    taskSources,
    packs,
    split,
  );
  const log: Command[] = [];
  const nodes = new Set<string>();
  let checkedSmith = false;
  let lastFormOpening = -1;
  let copiedFormOpening = -1;
  const step = (command: Command) => {
    const recorded = campaignCommand(game, battleInput(command));
    if (recorded.type === "enterDarkestDungeon" && log.length === 1938) {
      checkSmithLoadout(game, start, log);
      checkedSmith = true;
    }
    if (
      recorded.type === "finishDungeonBattle" &&
      game.dungeon?.finalFormSequence?.completedForms.length === 2
    ) {
      const copy = createQuestRecoveryCopy(
        prepareCompactQuestSave(start, log, game),
        taskSources,
        "battle",
      );
      copiedFormOpening = copy.commands.length;
      expect(copiedFormOpening).toBe(lastFormOpening);
      expect(copy.commands.at(-1)?.type).toBe("deployFinalBattleForm");
      const restored = loadQuestSave(copy, taskSources).game;
      expect(restored.battle?.entities.some((e) => e.id === "final-heartOfDarkness-actor")).toBe(
        true,
      );
    }
    const result = applyCommand(game, recorded);
    const refused = result.events.find((e) => e.type === "commandRefused");
    if (refused) throw new Error(`第 ${log.length + 1} 步 ${recorded.type} ${refused.message}`);
    const node = backupCheckpoint(game, result.state, recorded);
    if (node) nodes.add(node);
    log.push(recorded);
    if (recorded.type === "deployFinalBattleForm") lastFormOpening = log.length;
    game = result.state;
  };
  const resume = () => {
    const save = createCompactQuestSave(start, log, game, taskSources);
    const loaded = loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
    expect(loaded.commands).toEqual(log);
    expect(loaded.eventLog).toHaveLength(200);
    expect(save).not.toHaveProperty("journal");
    if (game.dungeon?.campaignVictory) {
      expect(loaded.journal.quests.map((q) => q.act)).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
      expect(loaded.journal.quests.filter((q) => q.bossVictory)).toHaveLength(4);
      expect(loaded.journal.last).toMatchObject({ outcome: "victory", room: "Ancestor Room" });
    }
    expect(loaded.eventLog.slice(-loaded.events.length)).toEqual(loaded.events);
    game = loaded.game;
  };
  const choose = (optionId: string) =>
    step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId });
  const embark = (id: string, mode: string = split) => {
    const commands: Command[] = [];
    normalizeSkillSlots(game, commands);
    commands.forEach(step);
    const deck = game.dungeon!.roomCards!.deck;
    step({ type: "offerNextQuest" });
    if (game.dungeon!.pending!.id.startsWith("hamlet-quest-draw:")) choose(mode);
    choose(id);
    if (id === "quest:p006") checkDisruption(start, log, game, deck!);
  };
  const simulate = (exitAfterBattles?: number, scout = 4, radiantScouting = true) => {
    const questId = game.dungeon!.questDistribution!.questId;
    return naturalQuest(seed, questId as QuestStart["questId"], true, taskSources, scout, {
      continueFrom: game,
      survival: true,
      emergencyHeal: true,
      handleDeaths: true,
      preferStagecoachRevival: true,
      radiantScouting,
      restThreshold: 4,
      allTrinkets: true,
      heroAction: swinePrinceTurns(),
      ...(exitAfterBattles !== undefined ? { exitAfterBattles } : {}),
    });
  };
  // 原版第 550–552 步的三条旧输入只交给存档回放。新战斗必须拒绝它们。
  const resumeOldFountainLog = () => {
    const save = createCompactQuestSave(start, log, game, taskSources);
    const potions = game.battle!.provisions!.filter((p) => isQuestProvisionId(p.id));
    expect(potions).toHaveLength(3);
    for (const [i, potion] of potions.entries()) {
      const old = campaignCommand(game, {
        type: "useProvision",
        provisionId: potion.id,
        targetId: i === 2 ? "hero-1" : "hero-0",
        effect: "reduceStress",
      });
      const denied = applyCommand(game, old);
      expect(denied.state).toBe(game);
      expect(denied.events).toContainEqual(
        expect.objectContaining({
          type: "commandRefused",
          message: expect.stringContaining("任务药水"),
        }),
      );
      log.push(old);
    }
    game = replayQuestLog(save.start, log, taskSources).game;
    expect(game.battle!.provisions!.some((p) => isQuestProvisionId(p.id))).toBe(false);
    expect(game).not.toHaveProperty("legacyQuestPotionUse");
    const v1 = createQuestSave(start, log, game, taskSources);
    expect(loadQuestSave(v1, taskSources).game.battle!.provisions).toEqual(game.battle!.provisions);
    resume();
    playNaturalBattle(
      {
        state: () => game,
        step,
        settle: () => {
          const choice = game.battle?.pending?.choice;
          if (choice) step({ type: "resolveChoice", choiceId: choice.id, optionId: "continue" });
        },
      },
      {
        alreadyStarted: true,
        survival: true,
        emergencyHeal: true,
        heroAction: useCombatProvisions,
      },
    );
    step({ type: "leaveDungeon" });
    choose("agree");
    step({ type: "summarizeDungeonQuest" });
  };
  const trip = (exitAfterBattles?: number, scout = 4) => {
    const questId = game.dungeon!.questDistribution!.questId;
    const run = simulate(exitAfterBattles, scout);
    expect(run.stopReason).toBeNull();
    // 测试策略只提供玩家选择。实际执行时逐条套用页面选项，按界面两步部署。
    for (const command of run.commands) {
      step(command);
      if (questId === "quest:p010" && log.length === 549) {
        expect(
          run.commands.some((c) => c.type === "useProvision" && isQuestProvisionId(c.provisionId)),
        ).toBe(false);
        expect(
          run.state.dungeon!.explorationSetup!.provisions.filter((p) => isQuestProvisionId(p.id)),
        ).toHaveLength(3);
        resumeOldFountainLog();
        break;
      }
      if (command.type !== "prepareDungeonBattle" || questId !== "quest:p019" || game.battle)
        continue;
      const d = game.dungeon!;
      const room = d.roomCards!.active!.cardId;
      if (!locationBossRoomName(room)) continue;
      expect(ruinsBossRoomEntryVisible(d)).toBe(true);
      const deploy = {
        "room:warrens:12": "deployVvulf",
        "room:warrens:11": "deployFlesh",
        "room:warrens:10": "deploySwinePrince",
      } as const;
      const type = deploy[room as keyof typeof deploy];
      if (!type) throw new Error("预期兽窟首领房");
      step({ type });
      expect(game.battle).toBeDefined();
    }
    const commands: Command[] = [];
    prepareHamlet(game, commands, hamlet);
    commands.forEach(step);
    if (questId === "quest:p019") {
      expect(game.dungeon!.bossQuestVictory).toBe(true);
      expect(game.dungeon!.questSummary).toMatchObject({ awarded: true, xpPerHero: 3 });
      resume();
    }
  };
  const prepare = () => {
    const commands: Command[] = [];
    prepareHamletDay(game, commands, hamlet);
    commands.forEach(step);
  };

  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
  });
  trip(1);
  embark("quest:p002");
  trip(1);
  embark("quest:p019");
  trip();
  step({
    type: "advanceRuinsAct",
    warrensSwinePrinceII: true,
    warrensFleshII: true,
    warrensVvulfII: true,
    warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  });
  prepare();
  const checkpoint = game,
    length = log.length;
  for (const twoLarge of [true, false]) {
    if (twoLarge) embark("quest:warrens:p010", "hamlet-quest-draw:warrens-two");
    else embark("quest:p010");
    trip(1);
    embark("quest:warrens:p007", "hamlet-quest-draw:warrens-two");
    const { commands } = simulate(1, 4, twoLarge);
    const last = commands.findIndex((c) => c.type === "prepareDungeonMonsters");
    expect(last).toBeGreaterThan(0);
    commands.slice(0, last + 1).forEach(step);
    checkCarrion(start, log, game, twoLarge);
    step({ type: "startDungeonBattle" });
    step({ type: "startBattle" });
    expect(game.battle?.encounter).toBeDefined();
    game = checkpoint;
    log.length = length;
  }
  embark("quest:p010");
  trip(1);
  embark("quest:p006");
  trip(undefined, 2);
  embark("quest:p019");
  trip();
  step({
    type: "advanceRuinsAct",
    warrensSwinePrinceIII: true,
    warrensFleshIII: true,
    warrensVvulfIII: true,
    warrensLevelThreeQuests: CURRENT_WARRENS_LEVEL_THREE_QUESTS,
  });
  prepare();
  embark("quest:warrens:p012", "hamlet-quest-draw:warrens-two");
  trip(1);
  embark("quest:p013", "hamlet-quest-draw:ruins-two");
  trip(2);
  embark("quest:p019");
  trip();
  expect(game.dungeon!.defeatedWarrensBossIdentities).toEqual([
    "brigandVvulf",
    "flesh",
    "swinePrince",
  ]);
  const beforeDarkest = game;
  const returnStep = log.length;
  prepare();
  expect(readDarkestDungeonEntryReadiness(game).kind).toBe("ok");
  step({ type: "enterDarkestDungeon" });
  choose("quest:p018");
  resume();
  expect(game.dungeon).toMatchObject({
    phase: "awaitingProvisions",
    questDistribution: { questId: "quest:p018" },
  });
  expect(game.dungeon!.darkest).toBeDefined();

  // 保持同一推进方式进入最暗地牢，遭遇死亡且驿站无人。验证终局仍可导出并严格回看。
  const failure = simulate();
  for (const command of failure.commands) step(command);
  expect(game.dungeon!.campaignFailure).toBe("noWaitingHeroes");
  expect(game.dungeon!.heroes.some((hero) => hero.dead)).toBe(true);
  resume();
  const denied = applyCommand(game, { type: "prepareReplacementHero" });
  expect(denied.state).toBe(game);
  expect(denied.events.some((event) => event.type === "commandRefused")).toBe(true);

  game = beforeDarkest;
  log.length = returnStep;
  playDarkestVictory(() => game, step, resume);
  expect(log).toHaveLength(3043);
  expect(checkedSmith).toBe(true);
  expect(lastFormOpening).toBeGreaterThan(returnStep);
  expect(copiedFormOpening).toBe(lastFormOpening);
  const profile = readHeroProfile(game, game.dungeon!.heroes[0]!.id)!;
  expect(profile.slots).toBe(5);
  expect(profile.skills).toHaveLength(7);
  expect([...nodes]).toEqual(
    expect.arrayContaining([
      "进入战斗",
      "战斗结束",
      "任务结算",
      "回到村庄",
      "村庄第 1 天结束",
      "进入下一幕",
      "进入最暗地牢",
      "最终战准备",
      "最终战 · 新形态",
    ]),
  );
  expect(game.dungeon!.campaignVictory).toBe(true);
  expect(applyCommand(game, { type: "deployFinalBattleForm" }).state).toBe(game);
}

it("正式网页命令贯穿兽窟三幕，重载缺替补失败分支与最终战三形态胜利分支", () => {
  withReplayCardValidation(playCampaign);
}, 120_000);
