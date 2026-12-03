import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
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

export const coreFirstQuestDefinitions = [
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
] as const;

export const coreLaterQuestDefinitions = [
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
] as const;
