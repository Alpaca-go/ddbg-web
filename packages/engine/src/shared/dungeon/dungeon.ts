import type { WarrensStygianRoomRulesVersion } from "../../../../data/src/warrens/rooms/stygian-rooms";
import type {
  SUPPLY_RUN,
  UNSETTLING_DARKNESS,
} from "../../../../data/src/core/hamlet/hamlet-event-rules";
import { higherRuinsScoutingStress } from "../../core/bosses/ruins/higher-ruins-threat";
import { applySirenScoutTorchDrop } from "../../cove/bosses/siren/siren-threat-runtime";
import { scoutTrinketReaction } from "../trinkets/trinket-reactions";
import {
  dungeonLayoutSchema,
  roomDistributionEmbarkBlockReason,
  roomDistributionSchema,
} from "../../../../data/src/shared/quests/dungeon-layout";
import type {
  DungeonLayout,
  RoomDistribution,
} from "../../../../data/src/shared/quests/dungeon-layout";
import type { ApplyResult, GameState, PendingChoice, GameEvent } from "../core/command";
import { createRng } from "../core/rng";
import { expandRoomDistributionForEmbark } from "../core/room-distribution-expand";
import type { ResolveCard } from "../core/pressure";
import { resolveDungeonPressure } from "./dungeon-resolution";
import { applyDungeonBacktracking } from "./dungeon-backtracking";
import { applyDungeonExploration, continueDungeonExploration } from "./dungeon-exploration";
import type { ExplorationFace } from "../../../../data/src/shared/exploration";
import type { SkillStance } from "../../core/heroes/hero-skill";
import type { BuildingLevels } from "../hamlet/hamlet-buildings";
import { roomCatalogSchema } from "../../../../data/src/core/rooms/room";
import { wealdRoomCatalogSchema } from "../../../../data/src/weald/rooms/room";
import { coveExpeditionRoomPoolSchema } from "../../../../data/src/cove/rooms/room-pool";
import { expeditionRegionForQuestId, expeditionRoomCatalogParses } from "./expedition-room-catalog";
import type { RoomCard } from "../../../../data/src/core/rooms/room";
import type { WealdRoomCard } from "../../../../data/src/weald/rooms/room";
import type { CoveRoomCard } from "../../../../data/src/cove/rooms/room";
import { warrensExpeditionRoomPoolSchema } from "../../../../data/src/warrens/rooms/room-pool";
import type { WarrensNormalRoomCard } from "../../../../data/src/warrens/rooms/room";
import { prepareDungeonBattle } from "./dungeon-battle-preparation";
import { prepareDungeonMonsters } from "./dungeon-monsters";
import { monsterPoolCatalogSchema } from "../../../../data/src/core/monsters/monster-pool";
import type { MonsterPoolCard } from "../../../../data/src/core/monsters/monster-pool";
import type { SpawnPlacement } from "../core/spawn";
import { questCurioCatalogSchema } from "./dungeon-curio-catalog";
import type { CurioCard } from "../../../../data/src/shared/curios/curio";
import { canResumeDrawnCurio, resolveDungeonCurio } from "./dungeon-curio";
import { beginDungeonRoom, chooseDungeonTrap } from "./dungeon-room";
import { chooseDungeonRoomCurio } from "./dungeon-curio-room";
import { chooseObjectiveRecovery, embarkSetAsideRoomCardId } from "./dungeon-objective";
import type { BattleEntity, BattleSetup } from "../battle/battle";
import type { MonsterCardView } from "../core/monster-skill";
import type { LootState, ProvisionFace } from "../trinkets/loot";
import type { ConditionPool } from "../core/conditions";
import type { PassiveHero } from "../core/passive-runtime";
import { triggerDungeonPassive } from "./dungeon-passive";
import type { TrinketPool } from "../trinkets/trinket-acquisition";
import {
  INFIGHTING_REVEAL_OPTION,
  infightingActive,
  infightingRevealOptions,
} from "../../warrens/quests/p014-infighting";
import { leaveDungeon } from "./dungeon-exit";
import type { DungeonQuestSummary } from "../../../../data/src/shared/quest-summary";
import {
  readBasicQuest,
  type WarrensLevelOneQuestVersion,
  type WarrensLevelTwoQuestVersion,
  type WarrensLevelThreeQuestVersion,
} from "../../../../data/src/shared/quests/basic-quests";
import type { ScoutRest } from "../../../../data/src/shared/quests/scout-rest";

export type DungeonCurioDraw = {
  readonly effectIndex?: number;
  readonly roomId?: string;
  readonly positiveRewardCursor?: number;
  readonly trinketApplied?: boolean;
  readonly collectorTheftRoll?: number;
  readonly positiveQuirkApplied?: boolean;
  readonly provisionFace?: ProvisionFace | "wild";
  readonly diseasesApplied?: number;
  readonly cardId: string;
  readonly heroId: string;
  readonly rollId: string;
  readonly protected: boolean;
  readonly blockedReason?: string;
};
export type DungeonCurioState = {
  readonly cards: readonly CurioCard[];
  readonly deck: readonly string[] | null;
  readonly discard: readonly string[];
  readonly active: DungeonCurioDraw | null;
  readonly last?: DungeonCurioDraw;
};

export type DungeonExplorationSetup = {
  readonly dungeonLevel: number;
  readonly light: number;
  readonly provisions: readonly { readonly id: string; readonly face: ProvisionFace }[];
};

/** 与 BattleSetup 一样，由调用方的已校验规范化数据提供，不从 UI 推导规则。 */
export type DungeonBattleCatalog = {
  readonly trinkets?: TrinketPool;
  readonly conditions?: ConditionPool;
  readonly heroStats: readonly (NonNullable<BattleSetup["heroStats"]>[number] & {
    readonly level: number;
    readonly dodge: number;
  })[];
  readonly skills: readonly (BattleSetup["skills"][number] & {
    readonly level: number;
    readonly name?: string;
  })[];
  readonly monsters: readonly (MonsterCardView & {
    readonly name: string;
    readonly level: number;
    readonly dodge: number;
    readonly pages?: readonly number[];
  })[];
};

export type DungeonState = {
  readonly inventoryOverflow?: true;
  readonly initialQuestDrawMode?: import("../../../../data/src/shared/quest-save").QuestStart["initialQuestDrawMode"];
  /** 开局固定的包选择；缺省仅用于旧档/历史沙盒，英雄不受限。 */
  readonly contentPacks?: readonly import("../../../../data/src/shared/content-packs").ContentPackId[];
  readonly darkest?: {
    readonly monsterPool: import("../../../../data/src/core/monsters/darkest-monster-pool").DarkestMonsterPoolFile;
    readonly monsterDeck: readonly string[];
    readonly excavation?: import("../../core/quests/darkest-excavation").Excavation;
    /** 目标房 prepareDungeonBattle 后：专属房间 + Boss 脚本身份（A-4）。 */
    readonly bossEncounterPlan?: import("../../core/bosses/darkest/darkest-mid-boss-runtime").StoredDarkestBossEncounterPlan;
    /** prepareDungeonMonsters 后：Boss 战斗卡身份占位部署；combatReady 仍为 false。 */
    readonly bossDeployment?: {
      readonly roomId: string;
      readonly resolvedScriptId: import("../../core/bosses/types").BossScriptId;
      readonly monsters: readonly import("../core/spawn").SpawnPlacement[];
      /** 目录 supportCardIds 身份占位；verified: false，不计入 Boss 遭遇判定。 */
      readonly supportMonsters: readonly import("../core/spawn").SpawnPlacement[];
      readonly supportCardIds: readonly string[];
      readonly blockedReason: string;
    };
    /** 普通遭遇抽牌后余牌 / 弃牌；monsterDeck 为任务入口洗牌结果。 */
    readonly monsterDeckRemaining?: readonly string[];
    readonly monsterDeckDiscarded?: readonly string[];
    /** 非目标房 prepareDungeonMonsters：26 张牌堆身份记录；battleReady 仍为 false。 */
    readonly ordinaryDeployment?: {
      readonly roomId: string;
      readonly monsters: readonly import("../core/spawn").SpawnPlacement[];
      readonly blockedReason: string;
    };
  };
  readonly trinketRuntime?: import("../trinkets/trinket-reactions").TrinketRuntime;
  /** 保存死亡发生的流程，补人只续接已付费的步骤，不重新执行入口。 */
  readonly freeTrinketResume?: {
    readonly phase: DungeonState["phase"];
    readonly pressureSource?: DungeonState["pressureSource"];
  };
  readonly replacementResume?:
    | "scout"
    | "ready"
    | "exploration"
    | "backtracking"
    | "trap"
    | "curio"
    | "roomCurio"
    | "hamletConvert"
    | "hamletProvisions"
    | "hamletThreat"
    | "hamletScout"
    | "hamletVapours"
    | "hamletDarkRitual"
    | "hamletCoreSkill"
    | "hamletTrinket";
  readonly replacementPreparation?: import("../hamlet/replacement-preparation").ReplacementPreparation;
  readonly preparedReplacements?: readonly import("../hamlet/replacement-preparation").PreparedReplacement[];
  readonly replacementChoiceCursor?: number;
  readonly campaignFailure?:
    "noWaitingHeroes" | "insufficientWaitingHeroes" | "bossQuestHeroesDefeated";
  /** R9：第 4 幕击败 Heart of Darkness = 战役胜利；终局态，不再接受命令。 */
  readonly campaignVictory?: true;
  /** 按英雄身份永久排除，不按临时实体id或等级属性面去重。 */
  readonly deadHeroNames?: readonly string[];
  /** 回收/遗产分配前保存；历史记录不占当前共享牌，供重生池完整继承。 */
  readonly fallenHeroes?: readonly import("../../core/heroes/fallen-heroes").FallenHero[];
  /** 复活后在驿站等待的完整英雄；不占当前四人队伍或等待代币。 */
  readonly stagecoachHeroes?: readonly DungeonState["heroes"][number][];
  readonly poolRebirthRooms?: readonly import("../../core/rooms/darkest-01-pool-of-rebirth-flow").PoolRebirthRoom[];
  /** 独立于原流程待选：处置死者饰品后恢复原待选。 */
  readonly deathTrinketChoice?: PendingChoice;
  readonly deathChoiceCursor?: number;
  readonly buildingLevels?: BuildingLevels;
  readonly hamlet?: import("../hamlet/hamlet-event").HamletEventState;
  /** 最终战前补给；独立于探索，不伪造新任务/地图。 */
  readonly finalBattleProvisions?: "awaiting" | "ready";
  readonly finalFormSequence?: import("../../core/bosses/final/final-form-sequence").FinalFormSequence;
  readonly higherThreatTheft?: {
    readonly heroId: string;
    readonly roll: number;
    readonly building: string;
  };
  readonly hamletStanceProposal?: readonly string[];
  /** 出征后保留的村庄事件牌堆，供下一轮回村续抽。 */
  readonly hamletMemory?: {
    readonly deck: readonly string[];
    readonly permanentlyRemoved: readonly string[];
  };
  /** 已进行或未选的任务卡永久移出。 */
  readonly discardedQuests?: readonly string[];
  /** 战役等级 / 地牢等级（DL）；缺省按 I 级解释（§2.2）。 */
  readonly campaignLevel?: 1 | 2 | 3;
  /**
   * 当前迫近威胁对应的 Boss 脚本 id（正式：`establishImminentThreat` / 升幕抽牌；沙盒：`setActiveBossThreat`）。
   * spec §2.3：威胁被动在 Boss 被击败前持续生效。
   */
  readonly activeBossThreatScriptId?: import("../../core/bosses/types").BossScriptId;
  /** Boss 开战翻至战斗面；保留身份用于胜利清场，但该身份的威胁被动已停止。 */
  readonly bossCombatThreatCeased?: import("../../core/bosses/types").BossScriptId;
  /** Army of the Dead：本趟地牢的首次战斗已开始；新任务不继承。 */
  readonly necromancerIIArmyUsed?: true;
  /** Face the Threat 出征钩子 ok 后写入（`chooseNextQuest` / 沙盒 p019） 布局仍 hold。 */
  readonly faceTheThreatEmbarkPlan?: import("../../core/bosses/face-the-threat-embark-runtime").StoredFaceTheThreatEmbarkPlan;
  /** 最近一次 Imminent Threat 抽到的 Boss Description 印刷 id（spec §2.4 / §2.2）。 */
  readonly imminentThreatDescriptionCardId?: string;
  /** 抽到未注册 Boss 时的 hold 文案；脚本落地后由正式抽牌清除。 */
  readonly unregisteredImminentThreatHold?: string;
  /** W3：由显式版本化的开局定威胁命令开启，旧日志缺省沿用遗迹池。 */
  readonly locationBossThreats?: true;
  readonly bossLocationSources?: true;
  /** W3：显式高等级描述来源；缺失保留原高等级停点。 */
  readonly wealdHigherBosses?: true;
  readonly coveHigherBosses?: true;
  /** 新命令显式启用，旧日志仍完整掷骰后忽略。 */
  readonly shriekerProvisionSkipRolls?: true;
  /** 显式试验版本：仅接 Pounder I 地牢威胁，村庄仍保留停点。 */
  readonly pounderDungeonThreats?: true;
  readonly pounderHamletThreats?: true;
  readonly pounderBossBattles?: true;
  /** 新地点战役：只记录已完成回村 XP 结算的普通任务，未选卡不计。 */
  readonly completedRegularQuests?: readonly {
    readonly questId: string;
    readonly campaignLevel: import("../../../../data/src/shared/quests/basic-quests").CampaignLevel;
  }[];
  /** W3：本趟 p019 的地点，威胁清除后仍供回村守恒读取。 */
  readonly bossExpeditionRegion?: "weald" | "cove" | "warrens";
  readonly defeatedWealdBossIdentities?: readonly import("../../weald/catalog").WealdBossIdentity[];
  readonly defeatedCoveBossIdentities?: readonly import("../../cove/catalog").CoveBossIdentity[];
  readonly defeatedWarrensBossIdentities?: readonly import("../../warrens/catalog").WarrensBossIdentity[];
  /** 本战役已击败的 Ruins Boss（升幕抽下一张威胁时排除，spec §2.2）。 */
  readonly defeatedRuinsBossIdentities?: readonly import("../../core/bosses/threat-description-catalog").RuinsBossIdentity[];
  /** 准备结束后抽到的下一任务候选项，选定后清除。 */
  readonly nextQuestOffers?: readonly string[];
  /** Unsettling Darkness：下次出征起始光照（印刷 Light 4）。 */
  readonly nextQuestStartingLight?: typeof UNSETTLING_DARKNESS.startingLight;
  /** Traveling Merchants：下次开局补给掷完后，每名英雄可改一颗己方骰面。 */
  readonly nextQuestProvisionFaceChoice?: true;
  /** Supply Run p1：队伍下次开局额外掷两颗，独立于英雄奖励。 */
  readonly nextQuestPartyProvisionDice?: typeof SUPPLY_RUN.bonusDice;
  /** Lost Shipment：下次出征由队伍在掷骰前取消两颗常规补给。 */
  readonly nextQuestLostShipment?: true;
  /** Hero STAT FRONT p5：每次 Scout Ahead 在下次地牢揭示一个房间代币。 */
  readonly nextQuestRoomReveals?: number;
  /** Scout Ahead已支付压力，意志/补人尚未完成时保留行动人以免重复支付。 */
  readonly hamletScoutActorId?: string;
  /** Experimental Vapours三项效果已付；压力/补人后只结束原行动人的行动。 */
  readonly hamletVapoursActorId?: string;
  /** Dark Ritual效果已付；压力/补人后只结束原行动人的行动。 */
  readonly hamletDarkRitualActorId?: string;
  /** 核心盒英雄村庄技能（Field Dressing / Psyche Up 等）已付效果后的续接行动人。 */
  readonly hamletCoreSkillActorId?: string;
  /** 当前开局已取消的常规骰id；Wild/Radiant待选完成后清除。 */
  readonly startingProvisionOmittedIds?: readonly string[];
  readonly shriekerBossBattles?: true;
  readonly shriekerTheft?: import("../../weald/bosses/hamlet").ShriekerTheft;
  /** Traveling Merchants 进行中：尚未改骰的英雄顺序。 */
  readonly provisionFaceChoiceRemaining?: readonly string[];
  /** Warm Up the Halls（quest:p011）：开局补给掷完后每名英雄可改一颗为 Torch。 */
  readonly warmUpStartingProvisionTorchChoice?: true;
  /** Warm Up 改 Torch 进行中：尚未处理的英雄顺序。 */
  readonly warmUpProvisionTorchRemaining?: readonly string[];
  readonly hamletReturn?: {
    readonly phase:
      "converting" | "provisions" | "awaitingReplacement" | "complete" | "taintedTrinkets";
    readonly taintedTrinketResolvedHeroIds?: readonly string[];
    /** p015：purify-keep 获得怪癖时，第四怪癖待选后接续。 */
    readonly coveTaintedPurifyResume?: { readonly heroId: string; readonly quirkIndex: number };
    readonly order: readonly string[];
    readonly resolveRoles: Readonly<Record<string, "virtue" | "affliction">>;
    readonly convertedHeroIds: readonly string[];
  };
  readonly stagecoachXp?: number;
  /** 等待英雄余额；旧I级状态缺字段时由读取函数按首次设置2枚解释。 */
  readonly waitingHeroTokens?: number;
  readonly curioRoom?: {
    readonly roomId: string;
    readonly guardRoll: number;
    readonly stage: "guarded" | "reward" | "drawing" | "completed";
    readonly heroId?: string;
    /** 任务强制守卫抽到的 II 级怪（不在本层怪物池 catalog 内时按 outside 处理）。 */
    readonly guardInstanceId?: string;
  };
  readonly startingProvisionChoices?: readonly { readonly id: string; readonly actorId: string }[];
  readonly rest?: ScoutRest;
  readonly questDistribution?: RoomDistribution;
  readonly questSummary?: DungeonQuestSummary;
  /** Boss / 最暗定额任务：本场已击败 Boss，方可生成 摘要（p016–p018 判定仍 hold）。 */
  readonly bossQuestVictory?: true;
  /** Forward Camps III：成功设营次数。 */
  readonly forwardCampSetups?: number;
  /** quest:weald:p001：清房时累计砸毁的坏死真菌（brought back）。 */
  readonly necroticFungusBroughtBackCount?: number;
  /** quest:weald:p001：至少一间目标房 获得 objective。 */
  readonly fungalResearchObjectiveMet?: boolean;
  /** 已 secured 的旁置目标房牌，不再参加本任务后续抽取。 */
  readonly fungalResearchSecuredRoomCardIds?: readonly string[];
  readonly trinkets?: TrinketPool;
  readonly pendingCurioDraw?: {
    readonly rollId: string;
    readonly optionId: string;
    readonly keepDrawnCurio?: true;
  };
  readonly conditions?: ConditionPool;
  readonly layout: DungeonLayout;
  readonly mode: "standard" | "radiant" | "stygian";
  /** 固定整条战役的 Stygian 房间效果，旧日志缺省时仍用标准卡。 */
  readonly stygianRoomRules?: import("../../../../data/src/shared/quest-save").QuestStart["stygianRoomRules"];
  readonly warrensGameplayRules?: true;
  readonly warrensStygianRoomRules?: WarrensStygianRoomRulesVersion;
  readonly cursor: number;
  readonly position: string;
  readonly heroes: readonly (PassiveHero & {
    readonly id: string;
    readonly stress: number;
    /** 战斗中升级新增槽留空，回村换装后清除。 */
    readonly hallAscensionVacantSlots?: number;
    readonly xp?: number;
    readonly permanentlyRemovedSkillIds?: readonly string[];
    /** 村庄购买的下次任务奖励骰；开局掷出，非当前补给池。 */
    readonly nextQuestProvisionDice?: number;
    /** 下次任务临时使用的技能；原卡保留，任务结束恢复。 */
    readonly nextQuestSkillUpgrades?: readonly {
      readonly originalSkillId: string;
      readonly temporarySkillId: string;
    }[];
    readonly resolveTested?: boolean | undefined;
    readonly resolveCardId?: string | undefined;
    readonly dead?: boolean;
    readonly stance?: SkillStance;
    readonly level?: number;
    readonly life?: number;
    readonly wounds?: number;
    readonly attributesVerified?: boolean;
    readonly heroStatId?: string;
    readonly skillIds?: readonly string[];
    /** 跨房间保留的战斗状态；部署只改变区域，不重置英雄。 */
    readonly combat?: BattleEntity;
  })[];
  readonly resolveCards: readonly ResolveCard[];
  readonly resolveDecks: Partial<Readonly<Record<ResolveCard["role"], readonly string[]>>>;
  readonly gold: number;
  readonly lootPool?: LootState;
  readonly battleCatalog?: DungeonBattleCatalog;
  readonly mustLeaveRoomId?: string | undefined;
  readonly whisperingWoodsQuest?: true;
  readonly wealdHigherQuestOffers?: true | "tasks-v1";
  readonly warrensLevelOneQuests?: WarrensLevelOneQuestVersion;
  readonly warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion;
  readonly warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion;
  readonly warrensLevelOneBosses?: true;
  readonly warrensVvulfI?: true;
  readonly warrensSwinePrinceII?: true;
  readonly warrensSwinePrinceIII?: true;
  readonly warrensFleshII?: true;
  readonly warrensFleshIII?: true;
  readonly warrensVvulfII?: true;
  readonly warrensVvulfIII?: true;
  readonly familyTrinketsByLair?: Readonly<Record<string, string>>;
  readonly familyTrinketsReturned?: readonly string[];
  readonly wealdViragoKills?: number;
  readonly wealdBurnedOakRoomIds?: readonly string[];
  readonly wealdSecuredRoomCardIds?: readonly string[];
  /** Cove p009 / p013：已清理目标房旁置牌不再参与抽取。 */
  readonly coveSecuredRoomCardIds?: readonly string[];
  /** Cove p014：按房间记录是否已出过 idol。 */
  readonly coveShipwreckIdolsByRoom?: Readonly<Record<string, true>>;
  readonly coveShipwreckIdolCount?: number;
  /** Cove p001：任务卡 Wound 计数（样本），上限 6。 */
  readonly coveSampleWoundCount?: number;
  /** 本趟已收尾的战斗中击杀的 Uca Major 数量，经验单独封顶。 */
  readonly coveUcaMajorKills?: number;
  /** Cove p005：已净化 Eldritch Sign 计数。 */
  readonly coveEldritchPurifiedCount?: number;
  /** Cove p015：已在目标房净化（cleanse）的地图房间 id。 */
  readonly coveCleansedTrinketRoomIds?: readonly string[];
  readonly coveCleansedTrinketCount?: number;
  /** Cove p005：开局补给翻 Potion 待选。 */
  readonly covePurifyProvisionFlip?: true;
  /** Cove p014：Old Storage 自选补给待选时的搜寻英雄。 */
  readonly coveShipwreckProvisionActorId?: string;
  readonly monsterPool?: import("../core/monster-pool-runtime").MonsterPoolDeckState & {
    readonly remaining: readonly string[] | null;
    readonly discarded: readonly string[];
    readonly active: {
      readonly roomId: string;
      readonly monsters: readonly SpawnPlacement[];
      readonly blockedReason: string;
    } | null;
  };
  readonly curio?: DungeonCurioState;
  readonly roomCards?: {
    readonly cards: readonly (RoomCard | WealdRoomCard | CoveRoomCard | WarrensNormalRoomCard)[];
    readonly deck: readonly string[] | null;
    readonly discard?: readonly string[];
    readonly active: {
      readonly roomId: string;
      readonly cardId: string;
      readonly tileId?: string;
      readonly blockedReason: string;
    } | null;
  };
  /** QUEST p4 等：旁置房间牌 id，不计入随机遭遇洗牌堆。 */
  readonly setAsideRoomCardId?: string;
  /** `quest:weald:p002` 击杀 Crone 计数（回村 XP）。 */
  readonly questExceptionCroneKills?: number;
  readonly wormSquashKills?: number;
  readonly baitThemOutRoomId?: string;
  readonly baitThemOutKills?: number;
  /** `quest:weald:p003` 已消毒橡树计数（回村 XP）。 */
  readonly disinfectionOakCount?: number;
  readonly disinfectedOakRoomIds?: readonly string[];
  /** Crone 物理组件是否在任务表可再次部署。 */
  readonly questExceptionComponentAvailable?: boolean;
  readonly rooms: readonly {
    readonly id: string;
    readonly kind: RoomDistribution["counts"][number]["kind"];
    readonly revealed: boolean;
    readonly cleared?: boolean;
  }[];
  readonly scoutBonus: boolean;
  readonly phase:
    | "awaitingScoutAhead"
    | "awaitingProvisions"
    | "ready"
    | "awaitingHazards"
    | "blockedPressure"
    | "awaitingReplacement"
    | "awaitingRoom"
    | "inBattle"
    | "exited"
    | "returningToHamlet"
    | "inHamlet"
    | "awaitingCurio";
  readonly pressureSource?:
    | "dungeonEntry"
    | "freeTrinket"
    | "hamletVapours"
    | "hamletThreat"
    | "hamletScout"
    | "hamletDarkRitual"
    | "hamletCoreSkill"
    | "scout"
    | "exploration"
    | "backtracking"
    | "room"
    | "provision"
    | "curioRoom"
    | "curio"
    | "curioProvision";
  readonly roomResolution?: {
    /** 旧 Trap 快照缺少 kind 时仍按 Trap 读取。 */
    readonly kind?: "trap" | "dark" | "objective";
    readonly roomId: string;
    readonly dungeonLevel: number;
    readonly resolvedHeroIds: readonly string[];
    /** 压力已经支付；意志后只对存活者支付本次分配的伤口。 */
    readonly pendingAllocation?: { readonly heroId: string; readonly wounds: number };
    /** Dem Bones 等：守卫战胜利后剩余须花费的拾取行动。 */
    readonly actionsRemaining?: number;
    readonly completed: boolean;
  };
  readonly traversedCorridors?: readonly (readonly [string, string])[];
  readonly backtracking?: { readonly from: string; readonly to: string } | null;
  readonly explorationSetup?: DungeonExplorationSetup;
  readonly visited?: readonly string[];
  readonly pending: PendingChoice | null;
  /** Shambler I · Unfortunate Events：同准备日 tie 时暂存双抽上下文。 */
  readonly shamblerUnfortunateTie?: {
    readonly cardIds: readonly [string, string];
    readonly preparationDays: number;
    readonly deck: readonly string[];
    readonly cursor: number;
  };
  readonly decision: number;
  /** 任务补给超出 16 时，玩家选择丢弃后仍需加入的任务道具。 */
  readonly provisionDiscard?: {
    readonly questItems: readonly {
      readonly id: string;
      readonly face: "food" | "bandage" | "potion" | "torch" | "tool";
    }[];
    readonly extraItems?: readonly {
      readonly id: string;
      readonly face: "food" | "bandage" | "potion" | "torch" | "tool";
    }[];
    readonly remaining: number;
  };
  readonly exploration: {
    readonly from: string;
    readonly to: string;
    readonly dicePerHero: number;
    readonly rolls?: readonly {
      readonly id: string;
      readonly heroId: string;
      readonly face: ExplorationFace;
      readonly resolved: boolean;
    }[];
    readonly sirenBlankRerolls?: Readonly<Record<string, true>>;
  } | null;
};
export type DungeonCommand =
  | { readonly type: "leaveDungeon" }
  | { readonly type: "scoutDungeon" }
  | { readonly type: "beginDungeonExploration" }
  | { readonly type: "beginDungeonBacktrack" }
  | { readonly type: "rollDungeonExploration" }
  | { readonly type: "resolveDungeonCurio" }
  | { readonly type: "prepareDungeonBattle"; readonly warrensBossTwoStep?: true | undefined }
  | { readonly type: "prepareDungeonMonsters"; readonly printedCurioGuard?: true | undefined }
  | { readonly type: "resolveDungeonRoom" }
  | { readonly type: "resolveDungeonPressure" };

/** 规则书：Standard 开局 10 金、Radiant 20 金、Stygian 0 金。 */
export function startingGoldForMode(mode: "standard" | "radiant" | "stygian"): number {
  return mode === "radiant" ? 20 : mode === "stygian" ? 0 : 10;
}

/** 固定地图/任务首切片沙盒。当前位置可注入，以测试房间结算后的侦察接口；不是战役布置。 */
export function createDungeonSandbox(
  seed: number,
  layoutInput: unknown,
  distributionInput: unknown,
  mode: DungeonState["mode"] = "standard",
  position = "S",
  heroes: DungeonState["heroes"] = [
    { id: "hero-0", stress: 0 },
    { id: "hero-1", stress: 0 },
    { id: "hero-2", stress: 0 },
    { id: "hero-3", stress: 0 },
  ],
  resolveCards: readonly ResolveCard[] = [],
  explorationSetup?: DungeonExplorationSetup,
  curioCards?: readonly CurioCard[],
  roomCards?: readonly (RoomCard | WealdRoomCard | CoveRoomCard | WarrensNormalRoomCard)[],
  monsterCards?: readonly MonsterPoolCard[],
  battleCatalog?: DungeonBattleCatalog,
  startingProvisions = false,
  startCursor = 0,
): GameState {
  const layout = dungeonLayoutSchema.parse(layoutInput);
  const template = roomDistributionSchema.parse(distributionInput);
  if (!Number.isSafeInteger(startCursor) || startCursor < 0) throw new Error("开局随机游标无效");
  const expanded = expandRoomDistributionForEmbark(template, seed, startCursor);
  const distribution = expanded.distribution;
  const embarkBlock = roomDistributionEmbarkBlockReason(distribution);
  if (embarkBlock) throw new Error(embarkBlock);
  const slots = layout.nodes.filter((n) => n.kind === "room");
  if (layout.unresolvedMarkers?.length || layout.nodes.some((n) => n.kind === "unresolved"))
    throw new Error("地图含未解释标记，只能预览");
  const tokens = distribution.counts.flatMap((c) => Array.from({ length: c.count }, () => c.kind));
  if (tokens.length !== slots.length) throw new Error("房间槽与任务代币总数不一致");
  if (mode !== "standard" && mode !== "radiant" && mode !== "stygian") throw new Error("未知模式");
  if (!layout.nodes.some((n) => n.id === position)) throw new Error("当前位置不存在");
  if (
    startingProvisions &&
    (layout.nodes.find((n) => n.id === position)?.kind !== "start" ||
      explorationSetup?.light !== 5 ||
      explorationSetup.provisions.length !== 0 ||
      heroes.length !== 4 ||
      heroes.some((h) => h.dead) ||
      ["aggressive", "defensive", "ranged", "support"].some(
        (stance) => heroes.filter((h) => h.stance === stance).length !== 1,
      ))
  )
    throw new Error("开局补给需要起点、光照5、空池与四名已定位存活英雄");
  if (
    heroes.length < 1 ||
    heroes.length > 4 ||
    new Set(heroes.map((h) => h.id)).size !== heroes.length ||
    heroes.some((h) => !h.id || !Number.isInteger(h.stress) || h.stress < 0 || h.stress > 9)
  )
    throw new Error("英雄 / 压力无效");
  const rng = createRng(seed);
  let cursor = expanded.cursor;
  for (let i = 0; i < cursor; i += 1) rng.next();
  for (let i = tokens.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    cursor += 1;
    [tokens[i], tokens[j]] = [tokens[j]!, tokens[i]!];
  }
  return {
    seed,
    notes: [],
    dungeon: {
      ...(readBasicQuest(distribution)
        ? { rest: { questId: readBasicQuest(distribution)!.id, used: false } }
        : {}),
      questDistribution: { ...distribution, counts: distribution.counts.map((c) => ({ ...c })) },
      layout,
      mode,
      cursor,
      position,
      heroes: heroes.map((h) => ({ ...h })),
      resolveCards: resolveCards.map((c) => ({ ...c, verification: { ...c.verification } })),
      resolveDecks: {},
      gold: startingProvisions ? startingGoldForMode(mode) : 0,
      ...(battleCatalog ? { battleCatalog } : {}),
      ...(battleCatalog?.conditions ? { conditions: battleCatalog.conditions } : {}),
      ...(battleCatalog?.trinkets ? { trinkets: battleCatalog.trinkets } : {}),
      ...(monsterCards
        ? {
            monsterPool: {
              cards: monsterPoolCatalogSchema.parse(monsterCards),
              remaining: null,
              discarded: [],
              active: null,
            },
          }
        : {}),
      ...(roomCards
        ? (() => {
            const region = expeditionRegionForQuestId(distribution.questId);
            if (!expeditionRoomCatalogParses(roomCards, region))
              throw new Error("房间目录与任务出征地点不一致");
            const parsed =
              region === "weald"
                ? wealdRoomCatalogSchema.parse(roomCards)
                : region === "cove"
                  ? coveExpeditionRoomPoolSchema.parse(roomCards)
                  : region === "warrens"
                    ? warrensExpeditionRoomPoolSchema.parse(roomCards)
                    : roomCatalogSchema.parse(roomCards);
            const setAsideRoomCardId = embarkSetAsideRoomCardId(distribution.questId);
            return {
              ...(setAsideRoomCardId ? { setAsideRoomCardId } : {}),
              roomCards: { cards: parsed, deck: null, active: null },
            };
          })()
        : {}),
      ...(curioCards
        ? {
            curio: {
              cards: questCurioCatalogSchema(distribution.questId).parse(curioCards),
              deck: null,
              discard: [],
              active: null,
            },
          }
        : {}),
      // 非起点位置是导航就绪的测试注入；当前房间已知，但不假定代币已清理。
      rooms: slots.map((n, i) => ({ id: n.id, kind: tokens[i]!, revealed: n.id === position })),
      scoutBonus: false,
      phase: startingProvisions ? "awaitingProvisions" : "ready",
      pending: null,
      decision: 0,
      exploration: null,
      visited: [position],
      ...(explorationSetup
        ? {
            explorationSetup: {
              ...explorationSetup,
              provisions: explorationSetup.provisions.map((p) => ({ ...p })),
            },
          }
        : {}),
    },
  };
}

function adjacent(d: DungeonState): string[] {
  return d.layout.edges.flatMap(([a, b]) => (a === d.position ? [b] : b === d.position ? [a] : []));
}
/** 探索与路线提示共用。先检查是否公开，再读取房间种类。 */
export function explorationCost(d: DungeonState, destination?: string) {
  const immediate =
    !!destination &&
    infightingActive(d) &&
    d.rooms.some((room) => room.id === destination && room.revealed && room.kind === "lair");
  return {
    immediate,
    dicePerHero: immediate ? 0 : (d.mode === "radiant" ? 1 : 2) - (d.scoutBonus ? 1 : 0),
  };
}
export function forwardDestinations(d: DungeonState) {
  return adjacent(d).filter((id) =>
    d.traversedCorridors !== undefined
      ? !d.traversedCorridors.some(
          ([u, v]) => (u === d.position && v === id) || (v === d.position && u === id),
        )
      : d.layout.nodes.find((n) => n.id === id)?.kind !== "start" &&
        !(d.visited ?? []).includes(id),
  );
}
/** 侦察和选路；危险结算委托纯探索模块，完成后才移动。 */
export function applyDungeonCommand(
  state: GameState,
  command:
    | DungeonCommand
    | {
        readonly type: "resolveChoice";
        readonly choiceId: string;
        readonly optionId: string;
        readonly keepDrawnCurio?: true | undefined;
      },
): ApplyResult {
  let d = state.dungeon;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  const finish = (dungeon: DungeonState, message: string): ApplyResult => ({
    state: { ...state, dungeon },
    events: [{ type: "dungeonUpdated", message }],
    ...(dungeon.pending ? { pendingChoice: dungeon.pending } : {}),
  });
  if (!d || state.battle) return refuse("需要独立地牢沙盒");
  if (d.phase === "awaitingProvisions") return refuse("请先完成地牢开局补给");
  if (d.phase === "exited") return refuse("已离开地牢，等待任务结算 / 回村接口");
  if (
    command.type === "leaveDungeon" ||
    (command.type === "resolveChoice" && d.pending?.id.startsWith("dungeon-exit:"))
  )
    return leaveDungeon(state, command);
  if (command.type === "prepareDungeonBattle")
    return prepareDungeonBattle(
      state,
      command.warrensBossTwoStep ? { warrensBossTwoStep: true } : undefined,
    );
  if (command.type === "prepareDungeonMonsters")
    return prepareDungeonMonsters(state, command.printedCurioGuard === true);
  if (command.type === "resolveDungeonRoom") return beginDungeonRoom(state);
  if (command.type === "resolveChoice" && d.pending?.id.startsWith("dungeon-room-curio-"))
    return chooseDungeonRoomCurio(state, command.choiceId, command.optionId);
  if (command.type === "resolveChoice" && d.pending?.id.startsWith("dungeon-trap-"))
    return chooseDungeonTrap(state, command);
  if (command.type === "resolveChoice" && d.pending?.id.startsWith("dungeon-objective-recover:"))
    return chooseObjectiveRecovery(state, command);
  if (
    command.type === "beginDungeonBacktrack" ||
    (command.type === "resolveChoice" && d.pending?.id.startsWith("dungeon-backtrack:"))
  )
    return applyDungeonBacktracking(state, command);
  if (command.type === "resolveDungeonCurio") {
    // 早期存档可能停在已抽奇物的同一颗骰。只交还原牌，不再走抽牌和支付入口。
    if (canResumeDrawnCurio(d))
      return resolveDungeonCurio({
        ...state,
        dungeon: { ...d, phase: "awaitingCurio", pending: null, pressureSource: "curioProvision" },
      });
    return resolveDungeonCurio(state);
  }
  if (command.type === "resolveDungeonPressure") {
    if (d.phase !== "blockedPressure") return refuse("当前没有待恢复的压力");
    return continueDungeonExploration(resolveDungeonPressure(state));
  }
  if (
    command.type === "rollDungeonExploration" ||
    (command.type === "resolveChoice" && d.phase === "awaitingHazards")
  )
    return applyDungeonExploration(state, command);
  if (d.phase !== "ready") return refuse("已停在未接线的压力 / 危险结算接口");
  if (command.type === "resolveChoice") {
    if (
      !d.pending ||
      command.choiceId !== d.pending.id ||
      !d.pending.options.some((o) => o.id === command.optionId)
    )
      return refuse("选择不存在、已过期或无效");
    if (d.pending.id.startsWith("dungeon-scout:")) {
      if (command.optionId === "decline")
        return finish({ ...d, pending: null }, "取消侦察，未支付压力");
      const passive = (() => {
        let next = d;
        const events: GameEvent[] = [];
        for (const hero of d.heroes) {
          const amount = scoutTrinketReaction(next, hero.id, 1 + higherRuinsScoutingStress(next));
          if (!amount) continue;
          const r = triggerDungeonPassive(next, state.seed, [hero.id], { type: "stress", amount });
          if (r.status === "refused") return r;
          next = r.dungeon;
          events.push(...r.events);
        }
        return { status: "resolved" as const, dungeon: next, events };
      })();
      if (passive.status === "refused") return refuse(passive.reason);
      const heroes = passive.dungeon.heroes;
      d = passive.dungeon;
      if (heroes.some((h) => h.dead)) {
        const stopped = finish(
          {
            ...passive.dungeon,
            phase: "awaitingReplacement",
            pending: null,
            scoutBonus: false,
            replacementResume: "scout",
          },
          "侦察压力被动导致死亡，等待英雄替换",
        );
        return { ...stopped, events: [...passive.events, ...stopped.events] };
      }
      if (heroes.some((h) => h.stress === 10)) {
        const pressure = resolveDungeonPressure({
          ...state,
          dungeon: {
            ...d,
            heroes,
            pending: null,
            phase: "blockedPressure",
            scoutBonus: false,
            pressureSource: "scout",
          },
        });
        return { ...pressure, events: [...passive.events, ...pressure.events] };
      }
      const nearby = adjacent(d);
      const scouted = finish(
        {
          ...d,
          heroes,
          pending: null,
          scoutBonus: true,
          rooms: d.rooms.map((r) => (nearby.includes(r.id) ? { ...r, revealed: true } : r)),
        },
        "全员同意：每名英雄压力 +1；揭示相邻房间，下一次探索减骰",
      );
      const torchDrop = applySirenScoutTorchDrop({
        ...state,
        dungeon: scouted.state.dungeon!,
      });
      return {
        ...torchDrop,
        events: [...passive.events, ...scouted.events, ...torchDrop.events],
      };
    }
    const infighting = infightingActive(d) && d.pending.id.startsWith("dungeon-route:");
    if (infighting && command.optionId.startsWith(INFIGHTING_REVEAL_OPTION)) {
      const roomId = command.optionId.slice(INFIGHTING_REVEAL_OPTION.length);
      return finish(
        {
          ...d,
          decision: d.decision + 1,
          rooms: d.rooms.map((room) => (room.id === roomId ? { ...room, revealed: true } : room)),
          pending: {
            ...d.pending,
            id: `dungeon-route:${d.decision}`,
            options: d.pending.options.filter(({ id }) => !id.startsWith(INFIGHTING_REVEAL_OPTION)),
          },
        },
        `Infighting：已揭示 ${roomId}，请选择路线`,
      );
    }
    const { immediate: revealedLair, dicePerHero } = explorationCost(
      d,
      infighting ? command.optionId : undefined,
    );
    const chosen = finish(
      {
        ...d,
        pending: null,
        backtracking: null,
        pressureSource: "exploration",
        scoutBonus: false,
        phase: "awaitingHazards",
        exploration: {
          from: d.position,
          to: command.optionId,
          dicePerHero,
          ...(revealedLair ? { rolls: [] } : {}),
        },
      },
      revealedLair
        ? "Infighting：直接进入已揭示的巢穴"
        : "下一段探索已选定，等待危险结算；队伍尚未移动",
    );
    return revealedLair ? continueDungeonExploration(chosen) : chosen;
  }
  if (d.pending) return refuse("请先完成待选决定");
  if (command.type === "scoutDungeon") {
    if (infightingActive(d)) return refuse("Infighting 禁止侦察，请在选路线时揭示一间相邻房");
    if (d.mustLeaveRoomId === d.position) return refuse("第四轮撤退后须先离开房间");
    if (d.layout.nodes.find((n) => n.id === d.position)?.kind !== "room")
      return refuse("仅房间节点允许侦察；灰点和起点不允许");
    return finish(
      {
        ...d,
        decision: d.decision + 1,
        pending: {
          id: `dungeon-scout:${d.decision}`,
          prompt: "侦察需要全员同意，每名英雄压力 +1",
          options: [
            { id: "agree", label: "全员同意" },
            { id: "decline", label: "取消" },
          ],
        },
      },
      "等待全员同意",
    );
  }
  const routes = forwardDestinations(d);
  if (!routes.length) return refuse("没有可探索的新走廊，请检查原路返回或离开地牢");
  return finish(
    {
      ...d,
      decision: d.decision + 1,
      pending: {
        id: `dungeon-route:${d.decision}`,
        prompt: "选择下一段探索（选定后掷骰，逐英雄结算）",
        options: [
          ...infightingRevealOptions(d, routes),
          ...routes.map((id) => ({ id, label: id })),
        ],
      },
    },
    "等待选择相邻节点",
  );
}
