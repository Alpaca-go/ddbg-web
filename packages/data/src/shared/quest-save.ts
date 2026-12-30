import { CORE_TRINKET_IDS } from "../core/trinkets/trinket-bindings";
import { warrensStygianRoomRulesVersionSchema } from "../warrens/rooms/stygian-rooms";
import { z } from "zod";
import {
  basicQuests,
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  WARRENS_LEVEL_THREE_QUEST_VERSIONS,
  isFormalCoveHigherTaskQuest,
  type BasicQuestId,
} from "./quests/basic-quests";
import { HERO_SKILL_TRINKET_IDS } from "../core/heroes/hero-skill-trinkets";
import { contentPacksSchema } from "./content-packs";

const commandObject = <S extends z.ZodRawShape>(shape: S) =>
  z.strictObject({
    ...shape,
    allTrinkets: z.literal(true).optional(),
    chainCrowding: z.literal(true).optional(),
    inventoryOverflow: z.literal(true).optional(),
    shriekerProvisionSkipRolls: z.literal(true).optional(),
  });
const id = z.string().min(1);
const actor = { actorId: id };
const shuffle = z.enum(["push", "pull"]);
const trinketWindow = z
  .union([
    z.literal(true),
    z
      .array(z.enum(HERO_SKILL_TRINKET_IDS))
      .min(1)
      .max(HERO_SKILL_TRINKET_IDS.length)
      .refine((ids) => new Set(ids).size === ids.length),
  ])
  .optional();
const noPayload = commandObject({
  type: z.enum([
    "prepareReplacementHero",
    "summarizeDungeonQuest",
    "startDungeonBattle",
    "finishDungeonBattle",
    "beginReturnToHamlet",
    "finishReturnToHamlet",
    "drawHamletEvent",
    "rollHamletCaretaker",
    "leaveDungeon",
    "scoutDungeon",
    "beginDungeonExploration",
    "beginDungeonBacktrack",
    "rollDungeonExploration",
    "resolveDungeonCurio",
    "resolveDungeonRoom",
    "baitSwineSkiver",
    "resolveDungeonPressure",
    "drawInitiative",
    "resolveShuffles",
  ]),
});
/** 存档仅允许公开命令的完整参数，不接受状态注入或额外字段。 */
export const savedCommandSchema = z.discriminatedUnion("type", [
  commandObject({
    type: z.literal("rollDungeonProvisions"),
    covePurifyProvisionFlip: z.literal(true).optional(),
  }),
  commandObject({
    type: z.literal("prepareDungeonMonsters"),
    printedCurioGuard: z.literal(true).optional(),
  }),
  commandObject({
    type: z.literal("offerNextQuest"),
    trackCompletedQuests: z.literal(true).optional(),
  }),
  commandObject({ type: z.literal("restDungeon"), printedRestBudget: z.literal(true).optional() }),
  commandObject({
    type: z.literal("prepareDungeonBattle"),
    warrensBossTwoStep: z.literal(true).optional(),
  }),
  commandObject({
    type: z.literal("startBattle"),
    coveShanties: z.union([z.literal(true), z.literal("stance-tie")]).optional(),
    wealdUnprepared: z.literal(true).optional(),
    wealdPrecious: z.literal(true).optional(),
    wealdAbyssalPuff: z.literal(true).optional(),
    wealdOurs: z.literal(true).optional(),
    wealdClearingHeroes: z.literal(true).optional(),
    wealdClearingMonsters: z.literal(true).optional(),
    wealdWhisperingWoods: z.literal(true).optional(),
  }),
  commandObject({ type: z.literal("prepareFinalBattleForms") }),
  commandObject({
    type: z.literal("deployFinalBattleForm"),
    startBattle: z.literal(true).optional(),
  }),
  commandObject({ type: z.literal("deployNecromancerI") }),
  commandObject({ type: z.literal("deployNecromancerII") }),
  commandObject({ type: z.literal("deployNecromancerIII") }),
  commandObject({ type: z.literal("deployCollectorI") }),
  commandObject({ type: z.literal("deployCollectorII") }),
  commandObject({ type: z.literal("deployCollectorIII") }),
  commandObject({ type: z.literal("deploySiren") }),
  commandObject({ type: z.literal("deployShambler") }),
  commandObject({ type: z.literal("deployDrownedCrew") }),
  commandObject({ type: z.literal("deploySwinePrince") }),
  commandObject({ type: z.literal("deployFlesh") }),
  commandObject({ type: z.literal("deployVvulf") }),
  commandObject({
    type: z.literal("useShamblersAltar"),
    ...actor,
    tileSection: z.enum(["C", "I"]),
  }),
  commandObject({ type: z.literal("deployHagI") }),
  commandObject({ type: z.literal("deployHagHigher") }),
  commandObject({ type: z.literal("deployPounderI") }),
  commandObject({ type: z.literal("deployPounderHigher") }),
  commandObject({ type: z.literal("deployShriekerHigher") }),
  commandObject({ type: z.literal("deployShriekerI"), shriekerSkills: z.literal(true).optional() }),
  commandObject({ type: z.literal("deployFanaticI") }),
  commandObject({ type: z.literal("deployFanaticII") }),
  commandObject({ type: z.literal("deployFanaticIII") }),
  commandObject({ type: z.literal("deployTemplarsI") }),
  commandObject({ type: z.literal("deployShufflingHorrorI") }),
  commandObject({ type: z.literal("deployMammothCystI") }),
  commandObject({ type: z.literal("deployProphetI") }),
  commandObject({ type: z.literal("deployProphetII") }),
  commandObject({ type: z.literal("deployProphetIII") }),
  commandObject({ type: z.literal("deployDarkestMidBoss") }),
  commandObject({ type: z.literal("deployDarkestOrdinaryEncounter") }),
  commandObject({ type: z.literal("beginFinalBattleProvisions") }),
  commandObject({ type: z.literal("beginFinalPreparation") }),
  commandObject({
    type: z.literal("establishImminentThreat"),
    locationBosses: z.literal(true).optional(),
    locationSources: z.literal(true).optional(),
    pounderDungeonThreats: z.literal(true).optional(),
    pounderHamletThreats: z.literal(true).optional(),
    pounderBossBattles: z.literal(true).optional(),
    shriekerBossBattles: z.literal(true).optional(),
    wealdHigherBosses: z.literal(true).optional(),
    coveHigherBosses: z.literal(true).optional(),
    warrensLevelOneBosses: z.literal(true).optional(),
    warrensVvulfI: z.literal(true).optional(),
  }),
  commandObject({
    type: z.literal("advanceRuinsAct"),
    warrensSwinePrinceII: z.literal(true).optional(),
    warrensSwinePrinceIII: z.literal(true).optional(),
    warrensFleshII: z.literal(true).optional(),
    warrensFleshIII: z.literal(true).optional(),
    warrensVvulfII: z.literal(true).optional(),
    warrensVvulfIII: z.literal(true).optional(),
    warrensLevelThreeQuests: z.enum(WARRENS_LEVEL_THREE_QUEST_VERSIONS).optional(),
    warrensLevelTwoQuests: z
      .literal([
        true,
        "ringleaders-v1",
        "carrion-infestation-v1",
        "bait-them-out-v1",
        CURRENT_WARRENS_LEVEL_TWO_QUESTS,
      ])
      .optional(),
  }),
  commandObject({ type: z.literal("enterDarkestDungeon") }),
  commandObject({ type: z.literal("useCoreTrinket"), ...actor, cardId: z.enum(CORE_TRINKET_IDS) }),
  commandObject({
    type: z.enum(["setDungeonStances", "setHamletStances"]),
    heroIds: z
      .array(id)
      .length(4)
      .refine((ids) => new Set(ids).size === 4),
  }),
  commandObject({ type: z.literal("visitGuild"), ...actor }),
  commandObject({
    type: z.literal("setEquippedSkills"),
    ...actor,
    skillIds: z.array(id).min(3).max(5),
  }),
  commandObject({ type: z.literal("visitBlacksmith"), ...actor, skillId: id }),
  commandObject({ type: z.literal("visitNomadWagon"), ...actor }),
  commandObject({
    type: z.literal("upgradeHamletBuilding"),
    building: z.enum([
      "abbey",
      "tavern",
      "sanitarium",
      "survivalist",
      "stagecoach",
      "blacksmith",
      "nomadWagon",
    ]),
  }),
  commandObject({
    type: z.literal("visitHamletBuilding"),
    ...actor,
    serviceId: z.enum([
      "tavern3",
      "tavern6",
      "tavern9",
      "heal5",
      "heal10",
      "heal7",
      "heal14",
      "heal9",
      "heal18",
      "cureDisease",
      "removeQuirks",
      "abbeyPositiveQuirk",
      "survivalist1",
      "survivalist2",
      "survivalist3",
      "tavernHeal5",
      "tavernHeal10",
      "tavernCureDisease",
      "abbeyStress3",
      "abbeyStress6",
      "graveyardVirtue",
      "graveyardGuard",
    ]),
    quirkIds: z.array(id).max(2),
  }),
  z.discriminatedUnion("skill", [
    commandObject({
      type: z.literal("useHamletSkill"),
      ...actor,
      skill: z.enum(["experimentalVapours", "darkRitual", "everyRoseHasItsThorn", "fieldDressing"]),
      targetId: id,
    }),
    commandObject({
      type: z.literal("useHamletSkill"),
      ...actor,
      skill: z.literal("woundCare"),
      woundCareMode: z.enum(["disease", "quirk", "stress", "heal"]),
      quirkId: id.optional(),
    }),
    commandObject({
      type: z.literal("useHamletSkill"),
      ...actor,
      skill: z.enum([
        "cleanGuns",
        "intimidate",
        "sharpenSpear",
        "zealousSpeech",
        "pray",
        "chant",
        "scoutAhead",
        "pilfer",
        "psycheUp",
        "angerManagement",
        "quarantine",
        "snakeSkinAndEyes",
        "lashesSolace",
        "trinketScrounge",
        "releaseTheHound",
      ]),
    }),
  ]),
  commandObject({
    type: z.literal("passHamletDay"),
    ...actor,
  }),
  commandObject({
    type: z.literal("joinPreparedReplacements"),
    resumeObjective: z.literal(true).optional(),
  }),
  noPayload,
  commandObject({
    type: z.enum([
      "lootTreasureChest",
      "hideAndHeal",
      "coveStashSearch",
      "coveUnearth",
      "warrensTrashSearch",
      "warrensShinies",
      "coveHideout",
      "coveOldStorageSearch",
      "gatherCoveWaterSample",
      "purifyCoveEldritchSign",
      "coveShipwreckSearch",
      "cleanseCoveTaintedTrinket",
      "coveBlessedIdol",
      "hallAscension",
      "destroyEvilEye",
      "eldritchVault",
      "interactLoot",
      "disinfectInfectedOak",
      "igniteWealdOak",
      "finishMonsterTurn",
      "prepareMonsterAction",
      "autoMonsterTurn",
      "applyShufflingHorrorUndulations",
      "applyShufflingHorrorEchoingDisassembly",
      "moveMonsterToRange",
    ]),
    ...actor,
  }),
  commandObject({ type: z.literal("moveHero"), ...actor, path: z.array(id) }),
  commandObject({
    type: z.literal("changeStance"),
    ...actor,
    direction: z.enum(["forward", "backward"]),
  }),
  commandObject({
    type: z.literal("resolveChoice"),
    choiceId: id,
    optionId: id,
    bossEdgeRooms: z.boolean().optional(),
    keepDrawnCurio: z.literal(true).optional(),
  }),
  commandObject({ type: z.literal("ping"), message: z.string() }),
  commandObject({
    type: z.literal("useTrinket"),
    ...actor,
    cardId: z.enum([
      "trinket:p025",
      "trinket:p015",
      "trinket:p017",
      "trinket:p018",
      "trinket:p027",
      "trinket:p028",
      "trinket:p030",
      "trinket:p035",
      "trinket:p036",
      "trinket:p037",
      "trinket:p038",
    ]),
  }),
  commandObject({
    type: z.literal("useProvision"),
    provisionId: id,
    targetId: id,
    effect: z.enum(["heal", "clearBleed", "clearBlight", "reduceStress", "raiseLight"]),
  }),
  commandObject({ type: z.literal("setupForwardCamp"), provisionId: id }),
  commandObject({ type: z.literal("playHeroSkillEmptyArea"), ...actor, skillId: id, areaId: id }),
  commandObject({
    type: z.literal("playHeroSkill"),
    damageStoneWindow: z.literal(true).optional(),
    trinketWindow,
    ...actor,
    targetId: id,
    skillId: id,
    face: z.enum(["front", "back"]).optional(),
    shuffleChoice: shuffle.optional(),
    shufflePushDistance: z.int().positive().optional(),
  }),
  commandObject({
    type: z.literal("playHeroSkillTargets"),
    damageStoneWindow: z.literal(true).optional(),
    trinketWindow,
    ...actor,
    skillId: id,
    targetIds: z.array(id).min(1),
    shuffleChoice: shuffle.optional(),
  }),
  commandObject({
    type: z.literal("applyPounderIFireInTheHole"),
    ...actor,
  }),
  commandObject({
    type: z.literal("applyPounderIReinforcements"),
    ...actor,
  }),
  commandObject({
    type: z.literal("playMonsterSkill"),
    toxicMushrooms: z.literal(true).optional(),
    damageStoneWindow: z.literal(true).optional(),
    ...actor,
    targetId: id,
    skillSlot: z.int().positive(),
    shuffleChoice: shuffle.optional(),
    shuffleChoices: z.record(id, shuffle).optional(),
  }),
]);
const phase3QuestIds = basicQuests
  .filter(
    (q) =>
      q.level === 1 ||
      isFormalCoveHigherTaskQuest(q.id) ||
      q.expeditionRegion === "darkestDungeon" ||
      q.id === "quest:p019" ||
      q.id === "quest:weald:p015" ||
      q.id === "quest:weald:p006" ||
      q.id === "quest:weald:p009" ||
      q.id === "quest:weald:p010" ||
      q.id === "quest:weald:p011" ||
      q.id === "quest:weald:p012" ||
      q.id === "quest:weald:p007" ||
      q.id === "quest:weald:p008" ||
      q.id === "quest:weald:p013" ||
      q.id === "quest:weald:p014",
  )
  .map((q) => q.id) as [BasicQuestId, ...BasicQuestId[]];

export const questStartSchema = z.strictObject({
  wealdHigherQuestOffers: z.union([z.literal(true), z.literal("tasks-v1")]).optional(),
  warrensLevelOneQuests: z
    .union([
      z.literal(true),
      z.literal("family-trinkets"),
      z.literal("disarm-them"),
      z.literal(CURRENT_WARRENS_LEVEL_ONE_QUESTS),
    ])
    .optional(),
  whisperingWoodsQuest: z.literal(true).optional(),
  initialQuestDrawMode: z
    .enum([
      "hamlet-quest-draw:ruins-two",
      "hamlet-quest-draw:weald-two",
      "hamlet-quest-draw:cove-two",
      "hamlet-quest-draw:warrens-two",
      "hamlet-quest-draw:split-one-each",
      "hamlet-quest-draw:split-ruins-cove",
      "hamlet-quest-draw:split-weald-cove",
      "hamlet-quest-draw:split-ruins-warrens",
      "hamlet-quest-draw:split-weald-warrens",
      "hamlet-quest-draw:split-cove-warrens",
    ])
    .optional(),
  contentPacks: contentPacksSchema.optional(),
  bossEdgeRooms: z.boolean().optional(),
  stygianRoomRules: z.literal("full").optional(),
  warrensGameplayRules: z.literal(true).optional(),
  warrensStygianRoomRules: warrensStygianRoomRulesVersionSchema.optional(),
  skillLightBeforeCrit: z.literal(true).optional(),
  coreMonsterHeaderRules: z
    .union([
      z.literal("printed-v1"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  collectorPlacementRules: z
    .union([
      z.literal("nearest-area"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  fanaticRules: z
    .union([
      z.literal("printed-immunity-and-speed"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  shufflingHorrorRules: z
    .union([
      z.literal("printed-attacks"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  darkestMidBossResolution: z
    .union([
      z.literal("summon-placement-and-cleanup"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  legacyWealdTargetCommandCount: z.int().min(0).max(10000).optional(),
  deepHorrorsRules: z
    .union([
      z.literal("all-kills"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  ancestorReplicationRules: z
    .union([
      z.literal("printed-attacks"),
      z.strictObject({ legacyCommandCount: z.int().min(0).max(10000) }),
    ])
    .optional(),
  legacyCardReviewCommandCount: z.int().min(1).max(10000).optional(),
  legacyCoveCurioCommandCount: z.int().min(1).max(10000).optional(),
  seed: z.int().min(0).max(0xffffffff),
  questId: z.enum(phase3QuestIds),
  mode: z.enum(["standard", "radiant", "stygian"]),
  party: z
    .array(
      z.strictObject({
        heroStatId: id,
        stance: z.enum(["aggressive", "defensive", "ranged", "support"]),
        skillIds: z.array(id).length(3),
      }),
    )
    .length(4),
});
export const questSaveV1Schema = z.strictObject({
  format: z.literal("ddbg-core-quest"),
  version: z.literal(1),
  rulesVersion: z.literal("core-quest-v1"),
  /**
   * 保存时的战役等级。新档必写，读档时须与回放结果一致。
   * 等级不改变回放：`start` 仍是战役起点，命令日志覆盖整段战役。
   */
  campaignLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  start: questStartSchema,
  commands: z.array(savedCommandSchema).max(10000),
  // 只用作回放一致性校验；读档状态始终由受校验命令重建，不信任快照。
  snapshot: z.json(),
});

export const questSaveV2Schema = z.strictObject({
  format: z.literal("ddbg-core-quest"),
  version: z.literal(2),
  rulesVersion: z.literal("core-quest-v1"),
  campaignLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  start: questStartSchema,
  commands: z.array(savedCommandSchema).max(10000),
  /** 剥离静态目录与中文 UI 文案后的纯规则态核心快照，供回放校验与排查。 */
  snapshot: z.json(),
  /** 纯规则态核心投影的规范化 SHA-256 摘要，与 snapshot 双重防篡改。 */
  stateDigest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
});

export const questSaveSchema = z.discriminatedUnion("version", [
  questSaveV1Schema,
  questSaveV2Schema,
]);
export type QuestStart = z.infer<typeof questStartSchema>;
export type QuestSaveV1 = z.infer<typeof questSaveV1Schema>;
export type QuestSaveV2 = z.infer<typeof questSaveV2Schema>;
export type QuestSave = z.infer<typeof questSaveSchema>;
