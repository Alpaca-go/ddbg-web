import coreQuestCards from "../../../normalized/corebox/quest_cards.json";
import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import coveQuestHigherCards from "../../../normalized/extension/cove/quest_cards_higher.json";
import { COVE_UNCLEAN_BY_QUEST } from "../../cove/quests/runtime-quest-flags";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";
import wealdHigherQuestCards from "../../../normalized/extension/weald/higher_quests.json";
import scout from "../../../normalized/corebox/scout_ahead_distribution.json";
import wipe from "../../../normalized/corebox/wipe_em_out_distribution.json";
import fundraiser from "../../../normalized/corebox/fundraiser_distribution.json";
import demBones from "../../../normalized/corebox/dem_bones_distribution.json";
import risingThreat from "../../../normalized/corebox/rising_threat_distribution.json";
import disruption from "../../../normalized/corebox/disruption_distribution.json";
import reduceToRubble from "../../../normalized/corebox/reduce_to_rubble_distribution.json";
import clearThePath from "../../../normalized/corebox/clear_the_path_distribution.json";
import breakThem from "../../../normalized/corebox/break_them_distribution.json";
import purifyTheFountains from "../../../normalized/corebox/purify_the_fountains_distribution.json";
import warmUpTheHalls from "../../../normalized/corebox/warm_up_the_halls_distribution.json";
import theyAreBack from "../../../normalized/corebox/they_are_back_distribution.json";
import creepingDarkness from "../../../normalized/corebox/creeping_darkness_distribution.json";
import theThreatIsReal from "../../../normalized/corebox/the_threat_is_real_distribution.json";
import forwardCamps from "../../../normalized/corebox/forward_camps_distribution.json";
import weAreTheFlame from "../../../normalized/corebox/we_are_the_flame_distribution.json";
import lightTheWay from "../../../normalized/corebox/light_the_way_distribution.json";
import bellyOfTheBeast from "../../../normalized/corebox/belly_of_the_beast_distribution.json";
import faceTheThreat from "../../../normalized/corebox/face_the_threat_distribution.json";
import fungalResearch from "../../../normalized/extension/weald/fungal_research_distribution.json";
import circleOfWitches from "../../../normalized/extension/weald/circle_of_witches_distribution.json";
import disinfection from "../../../normalized/extension/weald/disinfection_distribution.json";
import purgeTheWoods from "../../../normalized/extension/weald/purge_the_woods_distribution.json";
import patrolTheWoods from "../../../normalized/extension/weald/patrol_the_woods_distribution.json";
import {
  randomNonObjectiveRoomKinds,
  roomDistributionSchema,
  roomDistributionTokenTotal,
  type RoomDistribution,
} from "../tiles/dungeon-layout";
import { cardContentPack, packEnabled, type ContentPackId } from "../../shared/content-packs";
import { COVE_QUEST_HIGHER_IDS } from "../../cove/quests/quest-cards-higher";
import type { QuestExpeditionRegion } from "./quest-map-pairing";

export type QuestXpKind =
  | "all"
  | "treasure"
  | "lair"
  | "gold"
  | "objective"
  | "curio"
  | "dark"
  | "camp"
  | "flat"
  | "broughtBack";

/** R-246：卡面「1 XP / Necrotic Fungus brought back」计数对象（非清房）。 */
export type QuestBroughtBackSubject = "necroticFungus";

export type QuestPrintedXpCapOptions = {
  /** brought back 数量；`xpKind: broughtBack` 时必填。 */
  readonly broughtBackCount?: number;
};

/** 遗迹任务默认出征地点；单任务以 `expeditionRegion` 为准（R-116）。 */
export const basicQuestExpeditionRegion: QuestExpeditionRegion = "ruins";

export function asQuestMapPairingQuest(quest: (typeof basicQuests)[number]) {
  return {
    id: quest.id,
    distribution: quest.distribution,
    expeditionRegion: quest.expeditionRegion,
  };
}

/** 官方R15 / R29、QUEST：已核对可出征任务；name 沿用界面与旧存档中的显示名称。 */
const questDefinitions = [
  {
    id: "quest:p001",
    name: "Scout Ahead I",
    level: 1 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(scout),
  },
  {
    id: "quest:p002",
    name: "Wipe ‘Em Out I",
    level: 1 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(wipe),
  },
  {
    id: "quest:p003",
    name: "Fundraiser I",
    level: 1 as const,
    xpKind: "gold" as const,
    roomsPerXp: 20,
    maxRooms: 2,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(fundraiser),
  },
  {
    id: "quest:p004",
    name: "Dem Bones I",
    level: 1 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 1,
    expeditionRegion: "ruins" as const,
    /** QUEST p4：开局旁置 room 7，目标房内使用 Tomb of Ancestor（R15、规格书 §5.1）。 */
    setAsideRoomCardId: "room:ruins:07" as const,
    /** 任务卡 SPECIAL RULES：英雄须在区域内花费 2 行动拾取骨骸后目标房才算清理。 */
    objectiveRecoveryActions: 2 as const,
    objectiveRecoveryStepLabel: "拾取骨骸" as const,
    distribution: roomDistributionSchema.parse(demBones),
  },
  {
    id: "quest:p005",
    name: "Rising Threat I",
    level: 1 as const,
    xpKind: "curio" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    /** R-197 / QUEST p5：Curio 房必有守卫战；守卫生成只抽 1 只 II 级怪。 */
    curioRoomsAlwaysGuarded: true as const,
    curioRoomGuardMonsterLevel: 2 as const,
    distribution: roomDistributionSchema.parse(risingThreat),
  },
  {
    id: "quest:weald:p001",
    name: "Fungal Research",
    level: 1 as const,
    xpKind: "broughtBack" as const,
    roomsPerXp: 1,
    broughtBackSubject: "necroticFungus" as const,
    expeditionRegion: "weald" as const,
    setAsideRoomCardIds: ["room:weald:03", "room:weald:06", "room:weald:08"] as const,
    verifiedRuleRulings: ["R-246", "R-240", "R-243", "R-038", "R-252"] as const,
    distribution: roomDistributionSchema.parse(fungalResearch),
  },
  {
    id: "quest:weald:p002",
    name: "Circle of Witches",
    level: 1 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    setAsideRoomCardId: "room:weald:09" as const,
    questExceptionSpawn: {
      combatCardId: "monster_medium:weald:p015" as const,
      monsterLevel: 2 as const,
      count: 1 as const,
    },
    verifiedRuleRulings: ["R-244", "R-247", "R-240"] as const,
    distribution: roomDistributionSchema.parse(circleOfWitches),
  },
  {
    id: "quest:weald:p003",
    name: "Disinfection",
    level: 1 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    setAsideRoomCardId: "room:weald:05" as const,
    startingPotions: 3 as const,
    verifiedRuleRulings: ["R-245", "R-240", "R-249"] as const,
    distribution: roomDistributionSchema.parse(disinfection),
  },
  {
    id: "quest:weald:p004",
    name: "Purge the Woods",
    level: 1 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    /** R-248：出征怪物池 `monsterDrawScope: wealdLocalOnly`（仅 14 张当地实例可抽）。 */
    monsterDrawScope: "wealdLocalOnly" as const,
    verifiedRuleRulings: ["R-241", "R-248", "R-249"] as const,
    distribution: roomDistributionSchema.parse(purgeTheWoods),
  },
  {
    id: "quest:weald:p005",
    name: "Patrol the Woods",
    level: 1 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-242", "R-249"] as const,
    distribution: roomDistributionSchema.parse(patrolTheWoods),
  },
  {
    id: "quest:cove:p001",
    name: "Test the Waters",
    level: 1 as const,
    xpKind: "objective" as const,
    /** 印刷 1 XP / 2 samples；按伤口计数在引擎分支结算。 */
    roomsPerXp: 2,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:08"] as const,
    coveReturnSetAsideAfterObjective: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestCards.cards.find((c) => c.id === "quest:cove:p001")!.distribution,
    ),
  },
  {
    id: "quest:cove:p002",
    name: "Deep Waters",
    level: 1 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "cove" as const,
    curioRoomsAlwaysGuarded: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestCards.cards.find((c) => c.id === "quest:cove:p002")!.distribution,
    ),
  },
  {
    id: "quest:cove:p003",
    name: "Deep Horrors",
    level: 1 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 1,
    expeditionRegion: "cove" as const,
    coveObjectiveForcedSpawn: "deepHorrorsI" as const,
    distribution: roomDistributionSchema.parse(
      coveQuestCards.cards.find((c) => c.id === "quest:cove:p003")!.distribution,
    ),
  },
  {
    id: "quest:cove:p004",
    name: "Unclean Waters",
    level: 1 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    coveUncleanWaters: COVE_UNCLEAN_BY_QUEST["quest:cove:p004"],
    distribution: roomDistributionSchema.parse(
      coveQuestCards.cards.find((c) => c.id === "quest:cove:p004")!.distribution,
    ),
  },
  {
    id: "quest:cove:p005",
    name: "Purify the Eldritch Signs",
    level: 1 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardIds: ["room:cove:01", "room:cove:09"] as const,
    coveReturnSetAsideAfterObjective: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestCards.cards.find((c) => c.id === "quest:cove:p005")!.distribution,
    ),
  },
  {
    id: "quest:cove:p006",
    name: "Deep Waters 2",
    level: 2 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "cove" as const,
    curioRoomsAlwaysGuarded: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p006")!.distribution,
    ),
  },
  {
    id: "quest:cove:p007",
    name: "Unclean Waters 2",
    level: 2 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    coveUncleanWaters: COVE_UNCLEAN_BY_QUEST["quest:cove:p007"],
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p007")!.distribution,
    ),
  },
  {
    id: "quest:cove:p008",
    name: "Deep Horrors 2",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 1,
    expeditionRegion: "cove" as const,
    coveObjectiveForcedSpawn: "deepHorrorsII" as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p008")!.distribution,
    ),
  },
  {
    id: "quest:cove:p009",
    name: "The Deep Ones",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:06", "room:cove:08"] as const,
    coveConsumeSetAsideAfterObjective: true as const,
    coveObjectiveCoveMonstersOnly: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p009")!.distribution,
    ),
  },
  {
    id: "quest:cove:p010",
    name: "Eldritch Purging",
    level: 2 as const,
    xpKind: "curio" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    curioRoomsAlwaysGuarded: true as const,
    coveCurioNegativeEffectsOnly: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p010")!.distribution,
    ),
  },
  {
    id: "quest:cove:p011",
    name: "Deep Waters 3",
    level: 3 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "cove" as const,
    curioRoomsAlwaysGuarded: true as const,
    coveCurioNegativeEffectsOnly: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p011")!.distribution,
    ),
  },
  {
    id: "quest:cove:p012",
    name: "Unclean Waters 3",
    level: 3 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    coveUncleanWaters: COVE_UNCLEAN_BY_QUEST["quest:cove:p012"],
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p012")!.distribution,
    ),
  },
  {
    id: "quest:cove:p013",
    name: "The Deep Ones 2",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:06", "room:cove:08"] as const,
    coveConsumeSetAsideAfterObjective: true as const,
    coveObjectiveCoveMonstersOnly: true as const,
    coveObjectiveForcedSpawn: "deepOnes2Squiffy" as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p013")!.distribution,
    ),
  },
  {
    id: "quest:cove:p014",
    name: "The Shipwrecks",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardId: "room:cove:07" as const,
    coveReturnSetAsideAfterObjective: true as const,
    coveShipwrecks: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p014")!.distribution,
    ),
  },
  {
    id: "quest:cove:p015",
    name: "Tainted Trinkets",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "cove" as const,
    setAsideRoomCardIds: ["room:cove:01", "room:cove:05", "room:cove:09"] as const,
    coveTaintedTrinkets: true as const,
    distribution: roomDistributionSchema.parse(
      coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p015")!.distribution,
    ),
  },
  {
    id: "quest:p006",
    name: "Disruption II",
    /** R15 / QUEST p6: pick one of these set-aside rooms on each Objective entry. */
    setAsideRoomCardIds: ["room:ruins:04", "room:ruins:08"] as const,
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(disruption),
  },
  {
    id: "quest:p007",
    name: "Clear the Path II",
    level: 2 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(clearThePath),
  },
  {
    id: "quest:p008",
    name: "Reduce to Rubble II",
    level: 2 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(reduceToRubble),
  },
  {
    id: "quest:p009",
    name: "Break Them II",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(breakThem),
  },
  {
    id: "quest:p010",
    name: "Purify the Fountains II",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 1,
    expeditionRegion: "ruins" as const,
    /** QUEST p10：开局旁置 room 3（Healing Fountain），同 Dem Bones 旁置 room 7（R15、规格书 §5.1）。 */
    setAsideRoomCardId: "room:ruins:03" as const,
    /** 任务卡 SPECIAL：须花费 2 行动净化喷泉后目标房才算清理（R-197：额外消耗 1 个任务药水）。 */
    objectiveRecoveryActions: 2 as const,
    objectiveRecoveryStepLabel: "净化喷泉" as const,
    /** R-197：开局携带 3 个不可丢弃的任务药水（Potion）；净化额外耗 1 个。 */
    questStartingProvisions: [{ face: "potion", count: 3 }] as const,
    objectiveRecoveryProvision: "potion" as const,
    distribution: roomDistributionSchema.parse(purifyTheFountains),
  },
  {
    id: "quest:p011",
    name: "Warm Up the Halls III",
    level: 3 as const,
    xpKind: "dark" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(warmUpTheHalls),
  },
  {
    id: "quest:p012",
    name: "Forward Camps III",
    level: 3 as const,
    xpKind: "camp" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(forwardCamps),
  },
  {
    id: "quest:p013",
    name: "They Are Back III",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(theyAreBack),
  },
  {
    id: "quest:p014",
    name: "Creeping Darkness III",
    level: 3 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(creepingDarkness),
  },
  {
    id: "quest:p015",
    name: "The Threat is Real III",
    level: 3 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "ruins" as const,
    distribution: roomDistributionSchema.parse(theThreatIsReal),
  },
  {
    id: "quest:p016",
    name: "We Are The Flame",
    level: 3 as const,
    xpKind: "flat" as const,
    flatXp: 3 as const,
    expeditionRegion: "darkestDungeon" as const,
    bossQuest: true as const,
    distribution: roomDistributionSchema.parse(weAreTheFlame),
  },
  {
    id: "quest:p017",
    name: "Light the Way",
    level: 3 as const,
    xpKind: "flat" as const,
    flatXp: 3 as const,
    expeditionRegion: "darkestDungeon" as const,
    bossQuest: true as const,
    distribution: roomDistributionSchema.parse(lightTheWay),
  },
  {
    id: "quest:p018",
    name: "Belly of the Beast",
    level: 3 as const,
    xpKind: "flat" as const,
    flatXp: 3 as const,
    expeditionRegion: "darkestDungeon" as const,
    bossQuest: true as const,
    distribution: roomDistributionSchema.parse(bellyOfTheBeast),
  },
  {
    id: "quest:p019",
    name: "Face the Threat!",
    level: 3 as const,
    xpKind: "flat" as const,
    flatXp: 3 as const,
    expeditionRegion: "ruins" as const,
    bossQuest: true as const,
    distribution: roomDistributionSchema.parse(faceTheThreat),
  },
  {
    id: "quest:weald:p015",
    name: "Whispering Woods",
    level: 3 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264"],
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p015",
      source: "Weald QUEST FRONT p15 / R-264",
      counts: [
        { kind: "empty", count: 1 },
        { kind: "dark", count: 1 },
        { kind: "curio", count: 1 },
        { kind: "treasure", count: 1 },
        { kind: "lair", count: 3 },
        { kind: "trap", count: 1 },
      ],
    }),
  },
  {
    id: "quest:weald:p007",
    name: "Lost Treasures",
    level: 2 as const,
    xpKind: "treasure" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p007",
      source: "Weald QUEST FRONT p7 / R-264",
      counts: [
        { kind: "dark", count: 2 },
        { kind: "treasure", count: 3 },
        { kind: "lair", count: 1 },
        { kind: "trap", count: 2 },
      ],
    }),
  },
  {
    id: "quest:weald:p013",
    name: "Final Swipe",
    level: 3 as const,
    xpKind: "all" as const,
    roomsPerXp: 2,
    maxRooms: 6,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p013",
      source: "Weald QUEST FRONT p13 / R-265",
      counts: [
        { kind: "dark", count: 1 },
        { kind: "curio", count: 2 },
        { kind: "treasure", count: 2 },
        { kind: "lair", count: 2 },
        { kind: "trap", count: 1 },
      ],
    }),
  },
  {
    id: "quest:weald:p014",
    name: "The Infected",
    level: 3 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p014",
      source: "Weald QUEST FRONT p14 / R-265",
      counts: [
        { kind: "dark", count: 2 },
        { kind: "curio", count: 1 },
        { kind: "lair", count: 3 },
        { kind: "trap", count: 2 },
      ],
    }),
  },
  {
    id: "quest:weald:p006",
    name: "Spreaders of Miasma",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p006",
      source: "Weald QUEST FRONT p6 / R-265",
      counts: [
        { kind: "objective", count: 3 },
        { kind: "empty", count: 1 },
        { kind: "dark", count: 1 },
        { kind: "curio", count: 1 },
        { kind: "lair", count: 1 },
        { kind: "trap", count: 1 },
      ],
    }),
  },
  {
    id: "quest:weald:p009",
    name: "Hounds of the Woods",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    setAsideRoomCardIds: ["room:weald:01", "room:weald:03", "room:weald:06"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p009",
      source: "Weald QUEST FRONT p9 / R-265",
      counts: [
        { kind: "objective", count: 3 },
        { kind: "empty", count: 1 },
        { kind: "dark", count: 2 },
        { kind: "curio", count: 1 },
        { kind: "lair", count: 1 },
      ],
    }),
  },
  {
    id: "quest:weald:p012",
    name: "Great Unclean Ones",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p012",
      source: "Weald QUEST FRONT p12 / R-265",
      counts: [
        { kind: "objective", count: 3 },
        { kind: "empty", count: 2 },
        { kind: "curio", count: 1 },
        { kind: "treasure", count: 1 },
        { kind: "lair", count: 1 },
      ],
    }),
  },
  {
    id: "quest:weald:p008",
    name: "Searching in the Dark",
    level: 2 as const,
    xpKind: "lair" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p008",
      source: "Weald QUEST FRONT p8 / R-265",
      counts: [{ kind: "lair", count: 3 }],
      randomizeNonObjective: 5,
    }),
  },
  {
    id: "quest:weald:p010",
    name: "Lost Supplies",
    level: 2 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    verifiedRuleRulings: ["R-264", "R-265"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p010",
      source: "Weald QUEST FRONT p10 / R-264",
      counts: [
        { kind: "empty", count: 1 },
        { kind: "dark", count: 1 },
        { kind: "treasure", count: 2 },
        { kind: "lair", count: 2 },
        { kind: "trap", count: 2 },
      ],
    }),
  },
  {
    id: "quest:weald:p011",
    name: "No Other Way",
    level: 3 as const,
    xpKind: "objective" as const,
    roomsPerXp: 1,
    maxRooms: 3,
    expeditionRegion: "weald" as const,
    setAsideRoomCardId: "room:weald:05",
    verifiedRuleRulings: ["R-264"] as const,
    distribution: roomDistributionSchema.parse({
      questId: "quest:weald:p011",
      source: "Weald QUEST FRONT p11 / R-264",
      counts: [
        { kind: "objective", count: 3 },
        { kind: "dark", count: 2 },
        { kind: "lair", count: 2 },
        { kind: "trap", count: 1 },
      ],
    }),
  },
] as const;

const printedQuestCards = new Map(
  [
    ...coreQuestCards.cards,
    ...wealdQuestCards.cards,
    ...wealdHigherQuestCards.cards,
    ...coveQuestCards.cards,
    ...coveQuestHigherCards.cards,
  ].map((card) => [card.id, card] as const),
);

export const basicQuests = questDefinitions.map((quest) => {
  const card = printedQuestCards.get(quest.id);
  if (
    !card ||
    (card.level !== quest.level &&
      !(card.level === null && "bossQuest" in quest && quest.bossQuest))
  )
    throw new Error(`${quest.id} 任务目录缺印刷卡或等级不一致`);
  return { ...quest, printedName: card.name, restPoints: card.restPoints };
});

export type BasicQuestId = (typeof basicQuests)[number]["id"];
export type CampaignLevel = 1 | 2 | 3;

/** 战役「抽 2 选 1」普通出征池（R33、R-030）；不含 Boss 任务卡（R-120）与未开放地点战役。 */
export function questsForCampaignLevel(level: CampaignLevel) {
  return basicQuests.filter(
    (q) =>
      q.level === level &&
      !("bossQuest" in q && q.bossQuest) &&
      q.expeditionRegion !== "weald" &&
      q.expeditionRegion !== "cove",
  );
}

/** 按战役内容包过滤已登记任务（W-02；与 `sourcesForContentPacks` 同一 packEnabled 语义）。 */
export function questsForContentPacks(level: CampaignLevel, packs?: readonly ContentPackId[]) {
  return questsForCampaignLevel(level).filter((q) => packEnabled(packs, cardContentPack(q)));
}

export function basicQuestEnabledForContentPacks(
  questId: string,
  packs?: readonly ContentPackId[],
): boolean {
  const quest = basicQuests.find((q) => q.id === questId);
  if (!quest) return false;
  return packEnabled(packs, cardContentPack(quest));
}

/** I 级正式生产路径（R-272）：p001–p005（须选 Weald 包）；村庄 I 级池仍经 `questsForCampaignLevel` 排除 Weald。 */
export const SANDBOX_WEALD_EMBARK_QUEST_IDS = [
  "quest:weald:p001",
  "quest:weald:p002",
  "quest:weald:p003",
  "quest:weald:p004",
  "quest:weald:p005",
] as const;
export type SandboxWealdEmbarkQuestId = (typeof SANDBOX_WEALD_EMBARK_QUEST_IDS)[number];

export function isSandboxWealdEmbarkQuest(questId: string): questId is SandboxWealdEmbarkQuestId {
  return (SANDBOX_WEALD_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

/** I 级正式生产路径（R-272）：p001–p005（须选 Cove 包）；村庄 I 级池仍经 `questsForCampaignLevel` 排除 Cove。 */
export const SANDBOX_COVE_EMBARK_QUEST_IDS = [
  "quest:cove:p001",
  "quest:cove:p002",
  "quest:cove:p003",
  "quest:cove:p004",
  "quest:cove:p005",
] as const;
export type SandboxCoveEmbarkQuestId = (typeof SANDBOX_COVE_EMBARK_QUEST_IDS)[number];

export function isSandboxCoveEmbarkQuest(questId: string): questId is SandboxCoveEmbarkQuestId {
  return (SANDBOX_COVE_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

/** II／III 正式生产路径（须选 Cove 包；村庄 II/III 堆与沙盒列表；无 SPECIAL 运行时）。 */
export const FORMAL_COVE_HIGHER_TASK_QUEST_IDS = [
  "quest:cove:p006",
  "quest:cove:p007",
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p010",
  "quest:cove:p011",
  "quest:cove:p012",
  "quest:cove:p013",
  "quest:cove:p014",
  "quest:cove:p015",
] as const;
export type FormalCoveHigherTaskQuestId = (typeof FORMAL_COVE_HIGHER_TASK_QUEST_IDS)[number];

export function isFormalCoveHigherTaskQuest(
  questId: string,
): questId is FormalCoveHigherTaskQuestId {
  return (FORMAL_COVE_HIGHER_TASK_QUEST_IDS as readonly string[]).includes(questId);
}

/** Cove II/III 印刷目录任务 ID（p006–p015）；Stygian 正式出征闸门（#882）。 */
export const FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS = COVE_QUEST_HIGHER_IDS;
export type FormalCoveHigherEmbarkQuestId = (typeof FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS)[number];

export function isFormalCoveHigherEmbarkQuest(
  questId: string,
): questId is FormalCoveHigherEmbarkQuestId {
  return (FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

/** II／III 正式生产路径（`wealdHigherQuestOffers: "tasks-v1"`，R-264／R-265／R-272）。 */
export const FORMAL_WEALD_HIGHER_TASK_QUEST_IDS = [
  "quest:weald:p006",
  "quest:weald:p007",
  "quest:weald:p008",
  "quest:weald:p009",
  "quest:weald:p010",
  "quest:weald:p011",
  "quest:weald:p012",
  "quest:weald:p013",
  "quest:weald:p014",
  "quest:weald:p015",
] as const;

/** 沙盒 / 调试出征：I 级普通任务 + 已接通的 Boss 任务卡（R-120）；不含未开放 Weald 地点。 */
export function sandboxEmbarkQuests() {
  return basicQuests.filter(
    (q) =>
      (q.level === 1 && q.expeditionRegion !== "weald" && q.expeditionRegion !== "cove") ||
      ("bossQuest" in q && q.bossQuest),
  );
}

/** 按内容包追加已接线沙盒地点 I 级任务（须含对应扩展包）。 */
export function sandboxEmbarkQuestsForPacks(packs?: readonly ContentPackId[]) {
  let result = sandboxEmbarkQuests();
  if (packs?.includes("weald")) {
    result = [...result, ...basicQuests.filter((q) => isSandboxWealdEmbarkQuest(q.id))];
  }
  if (packs?.includes("cove")) {
    result = [
      ...result,
      ...basicQuests.filter(
        (q) => isSandboxCoveEmbarkQuest(q.id) || isFormalCoveHigherTaskQuest(q.id),
      ),
    ];
  }
  return result;
}

/** 任务卡印刷 XP 上限（R-038）；Boss 定额见 R-122 `flatXp`。 */
export function questPrintedXpCap(
  quest: (typeof basicQuests)[number],
  options?: QuestPrintedXpCapOptions,
): number {
  if (quest.xpKind === "flat") return quest.flatXp;
  if (quest.xpKind === "gold" || quest.xpKind === "camp") return 3;
  if (quest.xpKind === "broughtBack") {
    const count = options?.broughtBackCount;
    if (count === undefined) {
      throw new Error(
        `${quest.id}：questPrintedXpCap 需要 broughtBackCount（R-246；1 XP / Necrotic Fungus brought back）`,
      );
    }
    return Math.min(3, count * quest.roomsPerXp);
  }
  const roomQuest = quest as Extract<(typeof basicQuests)[number], { maxRooms: number }>;
  return Math.min(3, roomQuest.maxRooms / roomQuest.roomsPerXp);
}

export function readBasicQuest(input: unknown) {
  const parsed = roomDistributionSchema.safeParse(input);
  if (!parsed.success) return null;
  const quest = basicQuests.find((q) => q.id === parsed.data.questId);
  if (!quest || !storedDistributionMatchesQuest(parsed.data, quest.distribution)) return null;
  return quest;
}

/** 出征后 state 存展开 counts；模板 JSON 可含 randomizeNonObjective。 */
export function storedDistributionMatchesQuest(
  stored: RoomDistribution,
  template: RoomDistribution,
) {
  if (stored.questId !== template.questId) return false;
  if (!template.randomizeNonObjective) return matchesQuestCounts(stored.counts, template.counts);
  const fixed = template.counts;
  for (const f of fixed) {
    const row = stored.counts.find((c) => c.kind === f.kind);
    if (!row || row.count !== f.count) return false;
  }
  const fixedKinds = new Set(fixed.map((c) => c.kind));
  const randomRows = stored.counts.filter((c) => !fixedKinds.has(c.kind));
  const randomTotal = randomRows.reduce((n, c) => n + c.count, 0);
  if (randomTotal !== template.randomizeNonObjective) return false;
  const allowed =
    template.questId === "quest:weald:p008"
      ? ["empty", "dark", "curio", "treasure", "trap"]
      : randomNonObjectiveRoomKinds;
  if (
    randomRows.some(
      (c) => !allowed.includes(c.kind) || (template.questId === "quest:weald:p008" && c.count > 3),
    )
  )
    return false;
  return roomDistributionTokenTotal(stored) === roomDistributionTokenTotal(template);
}
export function matchesQuestCounts(
  actual: readonly { kind: string; count: number }[],
  expected: readonly { kind: string; count: number }[],
) {
  return (
    actual.length === expected.length &&
    expected.every((e) => actual.some((a) => a.kind === e.kind && a.count === e.count))
  );
}
