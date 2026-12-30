import { copyBattleCards } from "../core/card-validation";
import { rejectBattleCommand } from "./reject-battle-command";
import type { MonsterSupportResolvedEvent } from "./battle-monster-support";
import { beginDamageStoneWindow, damageStoneHealthEffects } from "./battle-damage-stone";
import {
  heroSkillUsesSelfTarget,
  needsHeroSkillShuffleChoice,
  needsHeroSkillShufflePushDistance,
  resolveHeroSkill,
  resolveHeroSkillEffects,
  skillIgnoresGuard,
} from "../../core/heroes/hero-skill";
import type {
  HeroSkillCardView,
  HeroSkillResolution,
  SkillActorState,
  SkillCombatState,
  SkillTargetState,
} from "../../core/heroes/hero-skill";
import {
  encounterSkillProblem,
  nextBattleRoll,
  newlyDefeatedIds,
  recordEncounterSkill,
} from "../dungeon/encounter";
import type { EncounterState } from "../dungeon/encounter";
import type {
  ApplyResult,
  GameEvent,
  GameState,
  HeroSkillEmptyAreaResolvedEvent,
  HeroSkillResolvedEvent,
  MonsterSkillResolvedEvent,
  PendingChoice,
} from "../core/command";
import type { ShuffleIntent } from "../core/shuffle";
import type { MonsterCardView } from "../core/monster-skill";
import type { PlayMonsterSkillCommand } from "./battle-monster";
import type { PlayHeroSkillTargetsCommand } from "./battle-hero-targets";
import type { PreparedMonsterAction } from "./battle-monster-action";
import { healingForbidden, healingForbiddenMessage } from "./battle-healing";
import { clearAncestorConditions } from "../../core/rooms/ruins-07-tomb-of-ancestor-battle";
import { coveSeaWatersAccuracyPenalty } from "../../cove/rooms/room-speed";
import { applyCoveEchoEntityDelta } from "../../cove/rooms/cove-09-temple-of-the-deep-one-battle";
import { applySkillHealth } from "./battle-health";
import { applyBattleSkillStatuses, readHeroPassiveDefence } from "./battle-skill-status";
import { finishHeroSkillStatuses } from "./battle-hero-light";
import { statusProjection, statusStackProblem } from "../core/status";
import type { StatusStack } from "../core/status";
import type { ResolveCard } from "../core/pressure";
import type { LootState, LootToken } from "../trinkets/loot";
import type { ConditionPool } from "../core/conditions";
import type { PassiveHolder } from "../core/passive";
import { cancelSkillAfterRoll } from "./battle-skill-cancellation";
import {
  chainSwinePrinceIEnragedDestructionAfterHeroSkill,
  usesSwinePrinceRoomSetup,
  withFleshOneBodyPoolState,
} from "../../warrens/bosses/encounter";
import { chainGestatingHeartIchorAfterHeroSkill } from "../../core/bosses/final/gestating-heart-ichor";
import { withAncestor1ReflectionsGuardEntities } from "../../core/bosses/ancestor/ancestor1-reflections-guard";
import {
  ABSOLUTE_NOTHINGNESS_DODGE,
  ABSOLUTE_NOTHINGNESS_LIFE,
  absoluteNothingnessTargetRefusal,
  isAbsoluteNothingnessMonsterCardId,
} from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { NECROTIC_FUNGUS_MONSTER_CARD_ID } from "../../weald/quests/necrotic-fungus";
import { beginSkillOwnEffects, afterHeroOwnCombat } from "./battle-own-effects";
import type { SkillPrefix } from "./battle-own-effects";
import { beforeTargetShuffle } from "./battle-target-pressure";
import { beginHeroTrinketWindow } from "./battle-trinket-ability";
import type { HeroTrinketAttack } from "./battle-trinket-ability";
import type {
  HeroSkillTrinketWindow,
  HeroSkillTrinketId,
} from "../../../../data/src/core/heroes/hero-skill-trinkets";

/** Phase 2 沙盒输入，由已核实数据或测试夹具提供；不是正式存档协议。 */
export type BattleEntity = PassiveHolder &
  SkillTargetState &
  SkillActorState & {
    readonly areaId: string;
    readonly hero: string | null;
    readonly skillIds: readonly string[];
    readonly guard: boolean;
    readonly dead: boolean;
    /** 怪物占姿态格数，必须由已核实数据提供；先攻接入时不猜大型与否。 */
    readonly stanceSlots?: 1 | 2;
    readonly monsterCardId?: string;
    /** Absolute Nothingness 等不可被选为技能目标（仍占姿态位）。 */
    readonly untargetable?: true;
    /** Weald W-04：坏死真菌，非法技能先攻目标。 */
    readonly necroticFungus?: true;
    /** The Flesh · One Body 共享 Life 池标识；同池实体 wounds / life 由运行时同步。 */
    readonly oneBodyPoolId?: string;
    readonly heroStatId?: string;
    /** 仅保存已有堆的标识，清除时整堆移除；不猜 duration / 面值。 */
    readonly bleed: readonly string[];
    readonly blight: readonly string[];
    /** 真正的状态堆，和无 duration 的旧沙盒标识区别；缺失不补持续时间。 */
    readonly statusStacks?: readonly StatusStack[];
    readonly innateProtection?: boolean;
    readonly resolveTested?: boolean;
    readonly resolveCardId?: string | null;
    readonly heroLevel?: number;
  };

export type BattleArea = {
  readonly riteOfTheChosen?: true;
  readonly riteOfTheChosenStygian?: { readonly stress: 2; readonly woundsPerNegativeQuirk: 5 };
  readonly evilGaze?: true;
  readonly evilGazeDisease?: true;
  readonly staringEyes?: true;
  readonly staringEyesStress?: 3;
  readonly hallOfAscension?: true;
  readonly hallOfAscensionStress?: 5;
  readonly hideAndHeal?: true;
  readonly hideAndHealStress?: 3;
  /** Cove Shambler's Room：v3 已签 11 面 C/I 绿区（祭坛）。 */
  readonly shamblerAltar?: true;
  readonly monsterAttackAccuracyBonus?: 1;
  readonly lootTheChest?: true;
  readonly lootTheChestStress?: 1;
  readonly invokerGoal?: true;
  readonly invokingAbyss?: true;
  readonly invokingAbyssStress?: 4;
  /** Templars Room 橙星尖刺坑（B/E/H/K/N）；仅英雄。 */
  readonly templarsSpikes?: true;
  readonly spikedPit?: true;
  readonly spikedPitHeroesOnly?: true;
  readonly circleOfPower?: true;
  readonly circleOfPowerHeal?: number;
  readonly feelingThePresence?: true;
  readonly feelingThePresenceStressPerNegativeQuirk?: 2;
  /** Pool of Rebirth房间卡限定的F区回合结束效果；不按星标外观推断。 */
  readonly poolOfRebirth?:
    | true
    | {
        readonly stressPerNegativeQuirk: number;
        readonly healPerNegativeQuirk: number;
      };
  readonly ancestorGlory?: true;
  readonly endTurnAncestorCleanse?: true;
  /** Toxic Vapors 站立 Acc −3。 */
  readonly toxicVapors?: true;
  readonly endTurnToxicBlight?: { readonly amount: 1; readonly duration: 3 };
  /** Infected Oak：Poisonous Roots 星标区。 */
  readonly poisonousRoots?: true;
  /** Cove p001：Area A 取样区（任务层标记，不依赖 geometryVerified）。 */
  readonly coveSampleAreaA?: true;
  /** Cove p005 / p015：无字母红星区。 */
  readonly coveRedStar?: true;
  /** Cove p014：绿星搜寻区（hash d5d738b619 语义，不并入其他 area_marker）。 */
  readonly coveSearchArea?: true;
  /** Eldritch Vault 饰品交互区。 */
  readonly eldritchVaultTrinkets?: true;
  readonly eldritchVaultPayBeforeDraw?: true;
  /** Eldritch Power Chamber 橙星区。 */
  readonly eldritchPower?: true;
  readonly eldritchPowerDamage?: 10;
  /** Teleporters 橙星区 A/C/F/H。 */
  readonly teleporter?: true;
  readonly teleporterStress?: 2;
  readonly healingForbidden?: true;
  /** 零容量区（Weald W-03 / Cove 规则书 Note）；须与对应包机制旗标一并启用回合结束限制。 */
  readonly zeroCapacity?: true;
  readonly endTurnWoundsPerHeroLevel?: number;
  readonly endTurnHeal?: 3;
  readonly endTurnHealPerHeroLevel?: 3;
  /** 已复核 Cornered；只接明确印刷值，不给未命名特殊标记补值。 */
  readonly endTurnStress?: 1 | 2 | -1;
  readonly endTurnStressName?:
    | "Cornered"
    | "Stressful Darkness"
    | "Beacon of Light"
    | "Healing Waters"
    | "Clearing"
    | "Cove Deep Pool"
    | "Cove Old Storage"
    | "Infectious Mucus";
  /** Cove Circle of Protection 星区（room:cove:01 B）。 */
  readonly coveCircleOfProtection?: true;
  /** Cove Deep Pool（room:cove:02）；含 Stygian 回合开始压力时为 1。 */
  readonly coveDeepPoolStress?: 0 | 1;
  readonly coveDeepPool?: true;
  readonly coveStash?: true;
  readonly coveUnearth?: true;
  readonly coveRunningWater?: true;
  readonly coveCursedIdol?: true;
  readonly coveBlessedIdol?: true;
  readonly coveSharpStones?: true;
  readonly coveHideout?: true;
  readonly coveOldStorage?: true;
  readonly coveSeaWaters?: true;
  readonly coveRiteOfTheDeep?: true;
  readonly coveEcho?: true;
  readonly warrensInfectiousMucus?: true;
  readonly warrensToxicSewage?: true;
  readonly warrensTrashSearch?: true;
  readonly warrensTrashSearchAction?: true;
  readonly warrensShiniesAction?: true;
  readonly warrensPutridSewerage?: true;
  readonly warrensShinies?: true;
  readonly warrensInfectedWeaponry?: true;
  readonly warrensRottenFoodStore?: true;
  readonly warrensBlightedWater?: true;
  readonly warrensCorruptingAura?: true;
  readonly id: string;
  /** 板块已核实的容量；未提供时位移解析器拒绝，不补默认值。 */
  readonly capacity?: number;
  readonly elevation: "low" | "normal" | "high";
  readonly adjacent: readonly string[];
};

export type PlayHeroSkillCommand = {
  readonly damageStoneWindow?: true;
  readonly type: "playHeroSkill";
  /** 新网页宣告启用 窗口；旧日志缺此字段时保留原来的直接结算。 */
  readonly trinketWindow?: HeroSkillTrinketWindow;
  readonly actorId: string;
  readonly targetId: string;
  readonly skillId: string;
  readonly face?: "front" | "back";
  readonly shuffleChoice?: "push" | "pull";
  /** Get Down! III 等「Push 1 or Push 2」自选距离。 */
  readonly shufflePushDistance?: number;
};

export type BattleSetup = {
  readonly trinkets?: import("../trinkets/trinket-acquisition").TrinketPool;
  readonly roomName?: string;
  /** Shrieker I 部署批的显式运行时停点，未接技能／威胁前拒绝战斗命令。 */
  readonly shriekerISetupHold?: true;
  readonly shriekerActionsThisRound?: number;
  /** 启用 W-03／W-04；须与出征 contentPacks 含 weald 一并判定。 */
  readonly wealdMechanics?: true;
  /** Cove 零容量等地点机制；须与出征 contentPacks 含 cove 一并判定。 */
  readonly coveMechanics?: true;
  /** Warrens 房间机制；须与出征 contentPacks 含 warrens 一并判定。 */
  readonly warrensMechanics?: true;
  readonly wealdPrecious?: true;
  readonly wealdOurs?: true;
  readonly wealdClearingMonsters?: true;
  readonly wealdAbyssalPuff?: true;
  readonly conditions?: ConditionPool;
  /** 只使用逐面获批属性；整卡其他图标的验证状态不因此改变。 */
  readonly heroStats?: readonly {
    readonly id: string;
    readonly rawId?: string;
    readonly face?: "front" | "back";
    readonly name: string;
    readonly life: number;
    readonly speed?: number | null;
    readonly attributesVerified: boolean;
    readonly level?: number;
    /** 英雄属性规则：防御 / 高等级防御 / Buff 抗性。 */
    readonly rules?: {
      readonly conditionDefence?: import("../../../../data/src/core/heroes/hero-stat").HeroConditionDefence;
      readonly higherConditionDefence?: import("../../../../data/src/core/heroes/hero-higher-defence").HigherHeroDefence;
      readonly buffDefence?: {
        readonly resistant: boolean;
        readonly immune: boolean;
        readonly source: "print_front";
      };
    };
  }[];
  readonly entities: readonly BattleEntity[];
  readonly areas: readonly BattleArea[];
  readonly skills: readonly HeroSkillCardView[];
  readonly monsters?: readonly MonsterCardView[];
  readonly light: number;
  readonly resolveCards?: readonly ResolveCard[];
  readonly lootAreas?: readonly string[];
  /** Collector Room 三箱所在逻辑区；仅由获批几何绑定。生产目录未批时留空，测试夹具显式传入。 */
  readonly collectorRoomLootAreaId?: string;
  readonly monsterStanceAreas?: Readonly<
    Partial<Record<"aggressive" | "defensive" | "ranged" | "support", string>>
  >;
  /** Collector 固定姿态对应的板块区域；显式逻辑区绑定，不从英雄当前位置推断几何。 */
  readonly collectorCollectedStanceAreas?: Readonly<
    Partial<Record<"defensive" | "ranged" | "support", string>>
  >;
  /** 下一房间可显式传回同地牢的有限池；回村另行重建。 */
  readonly lootPool?: LootState;
  readonly startingProvisions?: true;
  /** Prophet Room · 房间卡 d10 标记与战斗区域 id 绑定；Prophet 战由已核实布局提供（几何 hold 时测试夹具显式传入）。 */
  readonly prophetRoomD10AreaTable?: readonly {
    readonly marker: string;
    readonly areaId: string;
  }[];
  /** 显式保留先攻确定后、回合开始效果前的免费补给窗口。 */
  readonly provisionWindows?: true;
  readonly provisions?: readonly {
    readonly id: string;
    readonly face: "food" | "bandage" | "potion" | "torch" | "tool";
  }[];
};

export type OneBodyLifePool = {
  readonly life: number;
  readonly wounds: number;
};

export type BattleState = BattleSetup & {
  readonly vvulfBarrelAreaId?: string;
  readonly foulArsenalInfections?: readonly string[];
  readonly wealdLootFaces?: readonly import("../trinkets/loot").ProvisionFace[];
  /** 显式启用的 Whispering Woods 最近已结算轮；旧战斗省略。 */
  readonly whisperingWoodsRound?: number;
  readonly wealdElderActions?: number;
  readonly wealdOakIgnitedRound?: number;
  readonly wealdOakBurnt?: true;
  readonly wealdOakRefill?: {
    readonly placements: readonly import("../core/spawn").SpawnPlacement[];
    readonly index: number;
  };
  /** 炮击伤害归 Pounder，完成时结束触发者 Matchman 的回合。 */
  readonly pounderFire?: { readonly matchmanId: string; readonly pounderId: string };
  readonly trinketRuntime?: import("../trinkets/trinket-reactions").TrinketRuntime;
  /** 任一角色的新回合开始时清空；每件饰品各自计数。 */
  readonly usedTrinketIds?: readonly string[];
  readonly reanimationUsed?: true;
  readonly oneBodyPools?: Readonly<Record<string, OneBodyLifePool>>;
  readonly lootChestUsed?: true;
  readonly evilEyeDestroyed?: true;
  /** 本场战斗已在星区完成消毒。 */
  readonly infectedOakDisinfected?: true;
  /** Cove p005：本场战斗已净化 Eldritch Sign。 */
  readonly coveEldritchPurifiedThisBattle?: true;
  /** Eldritch Vault 本次抽出的 III 级饰品候选（未选饰品洗回牌堆）。 */
  readonly eldritchVaultOffer?: { readonly cardIds: readonly string[] };
  readonly eldritchVaultReward?: true;
  readonly warrensShiniesReward?: true;
  readonly warrensExperimentTarget?: { readonly round: number; readonly actorId: string };
  /** Prophet · Wooden Pew 区域标记（不占容量、非可选目标；room 代币）。 */
  readonly woodenPews?: readonly {
    readonly areaId: string;
    readonly pewIndex: 0 | 1 | 2 | 3;
  }[];
  readonly prophetCalamitousUsedThisRound?: true;
  /** Prophet I：本战斗轮内已完成的先知行动次数（Calamitous=1、Rubble=3 等边界）。 */
  readonly prophetActionsThisRound?: number;
  /** Hag I：本轮已完成的回合数，用于两次先攻配额；不限制入锅仅在首次。 */
  readonly hagActionsThisRound?: number;
  /** 同一次 Hag 回合在 Into the Pot 后仍须普通选招一次。 */
  readonly hagSecondSkillPending?: true;
  /** 棋子在锅卡上，离开战场；不保存原区域／姿态。 */
  readonly hagCauldron?: {
    readonly cauldronId: string;
    readonly hero: Omit<BattleEntity, "areaId" | "stance">;
  };
  /** Fanatic I：本战斗轮内已完成的 Fanatic 行动次数（G-05 / 先攻 3 张配合）。 */
  readonly fanaticActionsThisRound?: number;
  /** Siren I–III：本战斗轮内已完成的 Siren 行动次数（Song of Desire 在首次行动前触发）。 */
  readonly sirenActionsThisRound?: number;
  readonly drownedCrewActionsThisRound?: number;
  /** true 用于按原规则回放旧命令。 */
  readonly coveShanties?: true | "stance-tie";
  /** 最终战 Heart of Darkness · Impending Doom 当前落位 d10（1–10；boss_ability:p037）。 */
  readonly impendingDoomDie?: number;
  readonly skillPrefix?: SkillPrefix | null;
  readonly encounter?: EncounterState;
  readonly rngCursor: number;
  readonly resolveDecks?: Readonly<Partial<Record<"virtue" | "affliction", readonly string[]>>>;
  readonly choiceCursor: number;
  readonly startingProvisionsReady?: true;
  readonly loot?: LootState | undefined;
  /** 保存选招骰与目标；方向待选 / 攻击拒绝不能重新选招。 */
  readonly monsterAction: PreparedMonsterAction | null;
  readonly pending:
    | { readonly type: "shriekerTheft"; readonly choice: PendingChoice }
    | {
        readonly type: "hagRelease";
        readonly choice: PendingChoice;
        readonly resume?: import("../../weald/bosses/hag/hag-cauldron-runtime").HagReleaseResume;
      }
    | { readonly type: "allTrinkets"; readonly choice: PendingChoice }
    | {
        readonly type: "damageStone";
        readonly choice: PendingChoice;
        readonly prefix: SkillPrefix;
        readonly heroId: string;
        readonly consumeRoll: boolean;
      }
    | {
        readonly type: "heroAttackTrinkets";
        readonly choice: PendingChoice;
        readonly command: PlayHeroSkillCommand | PlayHeroSkillTargetsCommand;
        readonly roll: number;
        readonly selected: readonly HeroSkillTrinketId[];
        readonly offers: readonly {
          readonly cardId: HeroSkillTrinketId;
          readonly face: "upright" | "inverted";
        }[];
      }
    | {
        readonly type: "heroTrinket";
        readonly choice: PendingChoice;
        readonly command: PlayHeroSkillCommand | PlayHeroSkillTargetsCommand;
        readonly roll: number;
        readonly face: "upright" | "inverted";
      }
    | {
        readonly type: "collectorSummon";
        readonly actorId: string;
        readonly choice: PendingChoice;
        readonly part: import("../../core/bosses/types").CollectorCollectedPart;
        readonly displacements: Readonly<
          Partial<Record<import("../../core/bosses/types").CollectorCollectedPart, string>>
        >;
      }
    | {
        readonly type: "necromancerSummon";
        readonly choice: PendingChoice;
        readonly resolved: MonsterSkillResolvedEvent;
        readonly casualtyIds: readonly string[];
      }
    | {
        readonly type: "pounderReinforcements";
        readonly actorId: string;
        readonly remaining: readonly string[];
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "inventoryOverflow";
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "wealdOakRefill";
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "wealdSummon";
        readonly choice: PendingChoice;
        readonly resolved: MonsterSkillResolvedEvent;
        readonly casualtyIds: readonly string[];
      }
    | {
        readonly type: "rulebook31Summon";
        readonly finishDrownedCrewTurn?: string;
        readonly choice: PendingChoice;
        readonly cardId: string;
        readonly entityId: string;
        readonly targetAreaId?: string;
        readonly logLabel?: string;
        readonly chainEvents?: readonly import("../core/command").GameEvent[];
      }
    | {
        readonly type: "evilEyeQuirk";
        readonly destroyed: boolean;
        readonly afterDisease?: true;
        readonly actorId: string;
        readonly choice: PendingChoice;
        readonly events: readonly GameEvent[];
      }
    | {
        readonly type: "warrensRoom";
        readonly step:
          | "warrensTrashQuirk"
          | "warrensTrashProvision"
          | "warrensShiniesCost"
          | "warrensShiniesRewardLevel"
          | "warrensAuraQuirk";
        readonly actorId: string;
        readonly remaining: number;
        readonly rewardLevel?: 1 | 2 | 3;
        readonly choice: PendingChoice;
      }
    | { readonly type: "foulArsenalQuirk"; readonly choice: PendingChoice }
    | { readonly type: "hallAscension"; readonly actorId: string; readonly choice: PendingChoice }
    | { readonly type: "trinketReward"; readonly actorId: string; readonly choice: PendingChoice }
    | { readonly type: "invokerMove"; readonly actorId: string; readonly choice: PendingChoice }
    | {
        readonly type: "invokerDisplace";
        readonly actorId: string;
        readonly choice: PendingChoice;
        readonly to: string;
      }
    | {
        readonly type: "conditionReplace";
        readonly choice: PendingChoice;
        readonly resolved: MonsterSkillResolvedEvent;
        readonly events: readonly GameEvent[];
        readonly casualtyIds: readonly string[];
        readonly remainingInfections: readonly HeroSkillResolution[];
      }
    | {
        readonly type: "smallDisplace";
        readonly actorId: string;
        readonly events: readonly GameEvent[];
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "turnStartProvision";
        readonly actorId: string;
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "startingProvision";
        readonly choice: PendingChoice;
        readonly wilds: readonly import("../hamlet/starting-provisions").StartingWild[];
      }
    | {
        readonly type: "lootReward";
        readonly choice: PendingChoice;
        readonly actorId: string;
        readonly token: LootToken;
        readonly phase: "reward" | "face";
      }
    | {
        readonly type: "resolveProvision";
        readonly choice: PendingChoice;
        readonly actorId: string;
      }
    | {
        readonly type: "shuffleDirection";
        readonly choice: PendingChoice;
        readonly command:
          PlayHeroSkillCommand | PlayHeroSkillTargetsCommand | PlayMonsterSkillCommand;
        readonly shuffleTargetId?: string;
      }
    | {
        readonly type: "shufflePushDistance";
        readonly choice: PendingChoice;
        readonly command: PlayHeroSkillCommand;
      }
    | {
        readonly type: "monsterMove";
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "monsterDisplace";
        readonly choice: PendingChoice;
        readonly to: string;
      }
    | import("./battle-monster-retarget").MonsterRetargetPending
    | {
        readonly type: "shuffleReduction";
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "shuffleArea";
        readonly choice: PendingChoice;
        readonly path: readonly string[];
      }
    | {
        readonly type: "coveHideoutProvision";
        readonly actorId: string;
        readonly choice: PendingChoice;
      }
    | {
        readonly type: "coveOldStorageProvision";
        readonly actorId: string;
        readonly choice: PendingChoice;
      }
    | null;
  /** 自身意图先于目标意图；显式 resolveShuffles 命令完成位置应用。 */
  readonly shuffleIntents: readonly ShuffleIntent[];
  readonly shufflePassiveIds?: readonly string[];
  /** 位移完成后再记录行动 / 死亡补位，不能重复执行技能或重复扣行动。 */
  readonly shuffleContinuation:
    | MonsterSupportResolvedEvent
    | (HeroSkillEmptyAreaResolvedEvent & {
        readonly targetIds?: never;
        readonly casualtyIds?: readonly string[];
      })
    | (HeroSkillResolvedEvent & {
        readonly targetIds?: readonly string[];
        readonly casualtyIds?: readonly string[];
      })
    | (MonsterSkillResolvedEvent & {
        readonly targetIds?: readonly string[];
        readonly shuffleChooserId?: string;
        readonly casualtyIds?: readonly string[];
      })
    | null;
  /**
   * Templars 尖刺：本英雄回合内已结算过的场合键（含 reason + 路径等）。
   */
  readonly templarsSpikesResolvedThisTurn?: readonly string[];
  /** Impaler Body Slam 含 shuffle 意图：Pit Toss 延至 shuffle 完结后的 recordMonsterSkill。 */
  readonly deferTemplarsPitToss?: true;
  readonly wealdMechanics?: true;
  readonly coveMechanics?: true;
  readonly warrensMechanics?: true;
  readonly wealdPrecious?: true;
  readonly wealdOurs?: true;
  readonly wealdClearingMonsters?: true;
  readonly wealdAbyssalPuff?: true;
  /** Cove Stash：本场战斗已搜索。 */
  readonly coveStashUsed?: true;
  /** Cove Sea Rites：开战时英雄起始区域（Push 回退用）。 */
  readonly coveHeroStartAreas?: Readonly<Record<string, string>>;
};

export function createBattleState(seed: number, setup: BattleSetup): GameState {
  const unique = (ids: readonly string[]) =>
    ids.every((id) => id !== "") && new Set(ids).size === ids.length;
  if (
    !unique(setup.entities.map((entity) => entity.id)) ||
    !unique(setup.areas.map((area) => area.id)) ||
    !unique(setup.skills.map((skill) => skill.id)) ||
    !unique((setup.monsters ?? []).map((monster) => monster.id)) ||
    !unique((setup.heroStats ?? []).map((card) => card.id))
  ) {
    throw new Error("沙盒实体、区域与技能 id 必须非空且各自唯一");
  }
  if (
    setup.lootAreas &&
    setup.lootAreas.some((id) => !setup.areas.some((area) => area.id === id))
  ) {
    throw new Error("宝箱标记必须引用已知区域；同区可有多个独立代币");
  }
  if (
    !Number.isInteger(seed) ||
    !Number.isInteger(setup.light) ||
    setup.light < 0 ||
    setup.light > 5
  ) {
    throw new Error("种子必须是整数；光照必须是 0–5 的整数");
  }
  for (const area of setup.areas) {
    if (
      !["low", "normal", "high"].includes(area.elevation) ||
      (area.capacity !== undefined &&
        (!Number.isSafeInteger(area.capacity) || area.capacity < 0)) ||
      area.adjacent.some(
        (id) =>
          id === area.id ||
          !setup.areas.some((other) => other.id === id && other.adjacent.includes(area.id)),
      )
    ) {
      throw new Error("区域邻接必须连接已知区域且双向");
    }
  }
  for (const entity of setup.entities) {
    if (entity.statusStacks !== undefined) {
      const problem = statusStackProblem(entity.statusStacks);
      if (problem) throw new Error(problem);
    }
    if (entity.innateProtection !== undefined && typeof entity.innateProtection !== "boolean")
      throw new Error("内置防护必须明确为布尔值");
    if (entity.heroStatId !== undefined || (entity.side === "hero" && entity.life !== undefined)) {
      const card = setup.heroStats?.find((entry) => entry.id === entity.heroStatId);
      if (
        entity.side !== "hero" ||
        card?.attributesVerified !== true ||
        card.name !== entity.hero ||
        !Number.isSafeInteger(card.life) ||
        card.life <= 0 ||
        card.life !== entity.life ||
        entity.wounds > card.life
      )
        throw new Error("英雄 Life 必须关联匹配的已核实属性面，伤口不得超过 Life");
    }
    if (entity.monsterCardId !== undefined) {
      if (isAbsoluteNothingnessMonsterCardId(entity.monsterCardId)) {
        if (
          entity.side !== "monster" ||
          entity.life !== ABSOLUTE_NOTHINGNESS_LIFE ||
          entity.dodge !== ABSOLUTE_NOTHINGNESS_DODGE ||
          entity.untargetable !== true ||
          (entity.stanceSlots ?? 1) !== 1
        )
          throw new Error(
            "Absolute Nothingness 合成实体须符合区域棋子的存档属性、不可选中和单格占位",
          );
      } else if (entity.necroticFungus === true) {
        if (
          entity.monsterCardId !== NECROTIC_FUNGUS_MONSTER_CARD_ID ||
          entity.side !== "monster" ||
          entity.life !== 1 ||
          entity.dodge !== 0 ||
          entity.wounds > 1 ||
          entity.necroticFungus !== true
        )
          throw new Error("坏死真菌实体须 Dodge 0、Life 1、无压力");
        const card = setup.monsters?.find((entry) => entry.id === entity.monsterCardId);
        if (!card || card.life !== 1)
          throw new Error("坏死真菌须关联核准目录卡 weald:necrotic-fungus（W-04）");
      } else {
        const card = setup.monsters?.find((entry) => entry.id === entity.monsterCardId);
        if (entity.side !== "monster" || !card || card.life !== entity.life)
          throw new Error("怪物实体必须关联已知卡牌，Life 与规范化卡一致");
      }
    }
    const integer = (value: number) => Number.isInteger(value) && value >= 0;
    if (
      !integer(entity.wounds) ||
      !integer(entity.dodge) ||
      !["hero", "monster"].includes(entity.side) ||
      (entity.side === "monster" &&
        (entity.life === undefined ||
          !integer(entity.life) ||
          entity.life === 0 ||
          entity.stress !== undefined)) ||
      (entity.side === "hero" &&
        (entity.stress === undefined || !integer(entity.stress) || entity.stress > 10))
    ) {
      throw new Error("沙盒伤口 / Dodge / 压力无效，或怪物缺少已核实 Life");
    }
    if (
      !setup.areas.some((area) => area.id === entity.areaId) ||
      entity.skillIds.some((id) => !setup.skills.some((skill) => skill.id === id)) ||
      (entity.side === "hero" &&
        (entity.stance === undefined || entity.stress === undefined || entity.hero === null))
    ) {
      throw new Error("实体必须有已知区域 / 技能；英雄必须提供姿态、压力与英雄名");
    }
  }
  if (
    setup.entities.some((entry) => entry.side === "hero" && entry.life !== undefined) &&
    setup.entities.some((entry) => entry.side === "hero" && !entry.dead && entry.life === undefined)
  )
    throw new Error("生命沙盒中的存活英雄都须关联已核实 Life，不能混用无 Life 的旧沙盒");
  const { skills, heroStats, monsters, resolveCards, entities, ...room } = setup;
  // 牌堆、库存、持有人和待选项每战单独复制。只复用本次回放中已隔离的卡牌资料。
  const { trinkets, conditions } = room;
  const copy = structuredClone({
    ...room,
    ...(trinkets && { trinkets: { ...trinkets, cards: [] } }),
    ...(conditions && { conditions: { ...conditions, quirks: [], diseases: [] } }),
  });
  return {
    seed,
    notes: [],
    battle: {
      ...copy,
      ...(trinkets && { trinkets: { ...copy.trinkets!, cards: copyBattleCards(trinkets.cards) } }),
      ...(conditions && {
        conditions: {
          ...copy.conditions!,
          quirks: copyBattleCards(conditions.quirks),
          diseases: copyBattleCards(conditions.diseases),
        },
      }),
      skills: copyBattleCards(skills),
      ...(heroStats ? { heroStats: copyBattleCards(heroStats) } : {}),
      ...(monsters ? { monsters: copyBattleCards(monsters) } : {}),
      ...(resolveCards ? { resolveCards: copyBattleCards(resolveCards) } : {}),
      entities: structuredClone(
        clearAncestorConditions(
          setup.areas,
          entities.map((entity) =>
            entity.statusStacks === undefined
              ? entity
              : { ...entity, ...statusProjection(entity.statusStacks, entity.innateProtection) },
          ),
        ),
      ),
      rngCursor: 0,
      choiceCursor: 0,
      monsterAction: null,
      pending: null,
      shuffleIntents: [],
      shuffleContinuation: null,
    },
  };
}

export { rejectBattleCommand };

/** 区域邻接图最短距离；不把未知板块补成直线。 */
export function distance(areas: readonly BattleArea[], from: string, to: string): number | null {
  const queue = [{ id: from, steps: 0 }];
  const seen = new Set([from]);
  for (const current of queue) {
    if (current.id === to) return current.steps;
    for (const id of areas.find((area) => area.id === current.id)?.adjacent ?? []) {
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({ id, steps: current.steps + 1 });
      }
    }
  }
  return null;
}

export function playHeroSkill(
  state: GameState,
  command: PlayHeroSkillCommand,
  resume?: SkillPrefix,
  trinketAttack?: HeroTrinketAttack,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  const battle = resume?.original ?? state.battle;
  if (!battle) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  const turnProblem = encounterSkillProblem(battle, command.actorId, command.skillId);
  if (turnProblem) return rejectBattleCommand(state, turnProblem);
  const actor = battle.entities.find((entity) => entity.id === command.actorId);
  const target = battle.entities.find((entity) => entity.id === command.targetId);
  const skill = battle.skills.find((card) => card.id === command.skillId);
  if (!actor || actor.side !== "hero" || actor.dead || !target || target.dead || !skill) {
    return rejectBattleCommand(state, "使用者、目标或技能不存在 / 不可用");
  }
  const untargetable = absoluteNothingnessTargetRefusal(target);
  if (untargetable) return rejectBattleCommand(state, untargetable);
  if (!actor.skillIds.includes(skill.id) || (skill.hero !== null && actor.hero !== skill.hero)) {
    return rejectBattleCommand(state, "使用者没有装备这张英雄技能");
  }
  const areaDistance = distance(battle.areas, actor.areaId, target.areaId);
  const actorArea = battle.areas.find((area) => area.id === actor.areaId);
  const targetArea = battle.areas.find((area) => area.id === target.areaId);
  if (areaDistance === null || !actorArea || !targetArea) {
    return rejectBattleCommand(state, "区域不存在或目标区域不可达");
  }
  const elevations = { low: 0, normal: 1, high: 2 };
  const nearby = (areaId: string) =>
    battle.entities
      .filter(
        (entity) =>
          entity.side === "hero" &&
          !entity.dead &&
          entity.areaId === areaId &&
          entity.id !== actor.id &&
          entity.id !== target.id,
      )
      .map((entity) => ({ ...entity, stress: entity.stress! }));
  const sameArea = actor.areaId === target.areaId;
  const context: SkillCombatState = {
    allies: battle.entities
      .filter((e) => e.side === "hero" && !e.dead && e.id !== actor.id)
      .map((e) => ({ ...e, stress: e.stress! })),
    ...(battle.trinketRuntime ? { trinketHealingMetadata: true as const } : {}),
    ...((resume?.trinketAttack ?? trinketAttack)
      ? { trinketModifiers: (resume?.trinketAttack ?? trinketAttack)!.modifiers }
      : {}),
    ...{
      standingAccuracyPenalty:
        (actorArea.toxicVapors ? -3 : 0) + coveSeaWatersAccuracyPenalty(state, actor),
    },
    actor: actor.hero === "ABOMINATION" && !actor.form ? { ...actor, form: "human" } : actor,
    target: skillTargetView(target, battle),
    light: battle.light,
    targetAreaLower: elevations[actorArea.elevation] > elevations[targetArea.elevation],
    targetInActorArea: target.side === "hero" && target.id !== actor.id && sameArea,
    heroesBesideActor: nearby(actor.areaId),
    untargetedHeroesBesideTarget: sameArea ? [] : nearby(target.areaId),
    guardedEnemyOmitted: skillIgnoresGuard(skill)
      ? false
      : !target.guard &&
        battle.entities.some((entity) => entity.side === "monster" && !entity.dead && entity.guard),
    ...(command.face ? { face: command.face } : {}),
    ...(command.shuffleChoice ? { shuffleChoice: command.shuffleChoice } : {}),
    ...(command.shufflePushDistance !== undefined
      ? { shufflePushDistance: command.shufflePushDistance }
      : {}),
  };
  // 无 Acc 的自身效果不选目标区域；只有纯函数确认可直接结算才走此路径。
  const ownProbe = actor.id === target.id ? resolveHeroSkill(skill, context, 1) : null;
  const ownEffect = ownProbe?.outcome === null && ownProbe.status === "resolved";
  const combat = ownEffect ? context : { ...context, areaDistance, targetsInArea: 1 };
  const pushDistancePair =
    command.shufflePushDistance === undefined
      ? needsHeroSkillShufflePushDistance(skill, command.face)
      : null;
  const needsPushDistance = pushDistancePair !== null;
  const needsChoice =
    command.shuffleChoice === undefined && needsHeroSkillShuffleChoice(skill, command.face);
  // 先校验，拒绝或等待选择均不推进 RNG；方向/距离选择必须在掷骰之前完成。
  const probe = resolveHeroSkill(
    skill,
    {
      ...combat,
      ...(needsChoice ? { shuffleChoice: "push" as const } : {}),
      ...(needsPushDistance && pushDistancePair
        ? { shufflePushDistance: pushDistancePair[0] }
        : {}),
    },
    1,
  );
  if (probe.status === "refused") return rejectBattleCommand(state, probe.reason ?? "技能拒绝结算");
  if (
    (skill.rules?.statuses !== undefined || probe.targetShuffle !== null || needsChoice) &&
    probe.skipped.some((skip) => skip.code === "effect_lines")
  )
    return rejectBattleCommand(state, "已核实状态与同行效果尚未完整支持，整次拒绝");
  if (
    probe.effect === "heal" &&
    (healingForbidden(battle, actor.id) || healingForbidden(battle, target.id))
  )
    return rejectBattleCommand(state, healingForbiddenMessage(battle));
  const statusProbe = applyBattleSkillStatuses(battle, battle.entities, actor.id, [probe]);
  if (statusProbe.status === "refused") return rejectBattleCommand(state, statusProbe.reason);
  if (mode === "validate") return { state, events: [] };
  if (needsPushDistance && pushDistancePair) {
    const choice: PendingChoice = {
      id: `shufflePushDistance:${battle.choiceCursor}:${actor.id}:${skill.id}:${target.id}`,
      prompt: "选择自身 Push 距离",
      actorId: actor.id,
      options: [
        { id: String(pushDistancePair[0]), label: `Push ${pushDistancePair[0]}` },
        { id: String(pushDistancePair[1]), label: `Push ${pushDistancePair[1]}` },
      ],
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "shufflePushDistance", choice, command: { ...command } },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  if (needsChoice) {
    const choice: PendingChoice = {
      id: `shuffle:${battle.choiceCursor}:${actor.id}:${skill.id}:${target.id}`,
      prompt: "选择技能的位移方向",
      actorId: actor.id,
      options: [
        { id: "push", label: "推离 Push" },
        { id: "pull", label: "拉近 Pull" },
      ],
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "shuffleDirection", choice, command: { ...command } },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  let roll: number | null = null;
  let resolution = probe;
  if (probe.outcome !== null) {
    roll = resume
      ? resume.roll
      : (trinketAttack?.roll ?? nextBattleRoll(state.seed, battle.rngCursor));
    if (roll === null) return rejectBattleCommand(state, "技能续接缺少原骰面");
    resolution = resolveHeroSkill(skill, combat, roll);
  }
  if (resolution.status === "refused")
    return rejectBattleCommand(state, resolution.reason ?? "技能拒绝结算");
  if (trinketAttack?.preview)
    return {
      state,
      events: [
        { type: "heroSkillResolved", message: "饰品技能预览", actorId: actor.id, roll, resolution },
      ],
    };
  if (command.trinketWindow && !resume && !trinketAttack && roll !== null) {
    const window = beginHeroTrinketWindow(state, command, roll, skill, resolution);
    if (window) return window;
  }
  const current = resume ? state.battle! : battle;
  const effectCombat = {
    ...(resume ? afterHeroOwnCombat(combat, current) : combat),
    ...(state.skillLightBeforeCrit || !state.dungeon
      ? { deferLightCritRecovery: true as const }
      : {}),
  };
  let effects = resolveHeroSkillEffects(skill, effectCombat, roll ?? 1);
  resolution = effects.resolution;
  if (!resume) {
    const own = beginSkillOwnEffects(state, command, roll, effects, undefined, trinketAttack);
    if (own) return own;
  }
  if (current.trinketRuntime) {
    effects = resolveHeroSkillEffects(skill, { ...effectCombat, trinketScope: current }, roll ?? 1);
    resolution = effects.resolution;
  }
  const entities = current.entities.map((entity) =>
    writeResolution(
      entity,
      actor.id,
      target.id,
      resolution,
      heroSkillUsesSelfTarget(skill, command.face),
      effects.critRecoveryDeferred,
    ),
  );
  const damageStoneWindow = beginDamageStoneWindow(
    state,
    command,
    roll,
    effects.healthEffects,
    resume,
    trinketAttack,
  );
  if (damageStoneWindow) return damageStoneWindow;
  const health = applySkillHealth(
    current,
    entities,
    { ...effects, healthEffects: damageStoneHealthEffects(resume, effects.healthEffects) },
    state.seed,
    current.rngCursor + (resume || roll === null ? 0 : 1),
    actor.id,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  if (health.cancelled) return cancelSkillAfterRoll(state, actor.id, health);
  const pressure = beforeTargetShuffle(state, current, health, [resolution]);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const settled = finishHeroSkillStatuses(
    pressure,
    actor.id,
    [resolution],
    effects.critRecoveryDeferred === true,
  );
  if (settled.events.some((event) => event.type === "commandRefused")) return settled;
  const guardedEntities = withAncestor1ReflectionsGuardEntities(
    settled.state,
    settled.state.battle!.entities,
  );
  const syncedBattle = withFleshOneBodyPoolState(
    { ...settled.state.battle!, entities: guardedEntities },
    guardedEntities,
  );
  const casualtyIds = newlyDefeatedIds(battle, syncedBattle.entities);
  const shuffleIntents = [...current.shuffleIntents];
  if (resolution.actorShuffle)
    shuffleIntents.push({
      entityId: actor.id,
      relativeToId: target.id,
      move: resolution.actorShuffle,
    });
  if (resolution.targetShuffle)
    shuffleIntents.push({
      entityId: target.id,
      relativeToId: actor.id,
      move: resolution.targetShuffle,
    });
  const skillEvent: HeroSkillResolvedEvent = {
    ...(resume?.announced ? { phase: "afterOwn" as const } : {}),
    type: "heroSkillResolved",
    message: "英雄技能已结算",
    actorId: actor.id,
    roll,
    resolution,
  };
  const echoed = applyCoveEchoEntityDelta(
    { ...settled.state, battle: syncedBattle },
    battle.entities,
    syncedBattle.entities,
  );
  const result: ApplyResult = {
    state: {
      ...echoed,
      battle: {
        ...(echoed.battle ?? syncedBattle),
        shuffleIntents,
        pending: null,
        shuffleContinuation: shuffleIntents.length
          ? {
              ...skillEvent,
              casualtyIds,
            }
          : null,
      },
    },
    events: [skillEvent, ...settled.events],
  };
  const chained = chainGestatingHeartIchorAfterHeroSkill(
    chainSwinePrinceIEnragedDestructionAfterHeroSkill(result, battle.entities, actor.id),
    battle.entities,
    actor.id,
  );
  if (shuffleIntents.length) return chained;
  return recordEncounterSkill(
    chained,
    skillEvent,
    chained !== result || usesSwinePrinceRoomSetup(state)
      ? newlyDefeatedIds(battle, chained.state.battle!.entities)
      : casualtyIds,
  );
}

/** 旧技能视图只计算原始伤口；Life 由有序生命层处理，不能误判英雄为怪物死亡。 */
export function skillTargetView(entity: BattleEntity, battle?: BattleSetup): SkillTargetState {
  if (entity.side !== "hero") {
    if (!battle) return entity;
    const { monsterTypeTags: _tags, ...target } = entity;
    void _tags;
    const card = battle.monsters?.find((card) => card.id === entity.monsterCardId);
    return card && card.verification.unverified === false && card.type_position_tags
      ? {
          ...target,
          monsterTypeTags: card.type_position_tags.filter(
            (tag) => tag !== "Front" && tag !== "Back",
          ),
        }
      : target;
  }
  const { life: _life, ...target } = entity;
  void _life;
  const stat = battle?.heroStats?.find((card) => card.id === entity.heroStatId);
  if (stat && stat.level !== 1)
    return {
      ...target,
      shuffleResist: readHeroPassiveDefence(battle!, entity)?.shuffleResistant ?? false,
    };
  return target;
}

export function writeResolution(
  entity: BattleEntity,
  actorId: string,
  targetId: string,
  result: HeroSkillResolution,
  selfTarget: boolean,
  critRecoveryDeferred = false,
): BattleEntity {
  let updated = entity;
  if (entity.id === actorId)
    updated = {
      ...updated,
      wounds: result.actorWounds ?? updated.wounds,
      ...(result.actorForm === null ? {} : { form: result.actorForm }),
      bleed: result.actorBleedCleared ? [] : updated.bleed,
      blight: result.actorBlightCleared ? [] : updated.blight,
    };
  if (entity.id === targetId)
    updated = {
      ...updated,
      wounds: entity.id === actorId ? (result.actorWounds ?? result.wounds) : result.wounds,
      dead: result.targetDead,
      bleed: result.targetBleedCleared ? [] : updated.bleed,
      blight: result.targetBlightCleared ? [] : updated.blight,
    };
  // 非 Self 卡也能把自己选为友方目标；两份快照各自含自身 / 目标增量。
  if (entity.id === actorId && entity.id === targetId && !selfTarget) {
    updated = {
      ...updated,
      wounds: Math.max(0, (result.actorWounds ?? entity.wounds) + result.wounds - entity.wounds),
    };
  }
  const stress = resolveSkillStress(
    entity,
    actorId,
    targetId,
    result,
    selfTarget,
    critRecoveryDeferred,
  );
  if (updated.statusStacks !== undefined) {
    const removeBleed =
      (entity.id === actorId && result.actorBleedCleared) ||
      (entity.id === targetId && result.targetBleedCleared);
    const removeBlight =
      (entity.id === actorId && result.actorBlightCleared) ||
      (entity.id === targetId && result.targetBlightCleared);
    const removeStunMark =
      (entity.id === actorId && result.actorStunMarkCleared) ||
      (entity.id === targetId && result.targetStunMarkCleared);
    const statusStacks = updated.statusStacks.filter(
      (stack) =>
        !(removeBleed && stack.kind === "bleed") &&
        !(removeBlight && stack.kind === "blight") &&
        !(removeStunMark && (stack.kind === "stun" || stack.kind === "mark")),
    );
    updated = {
      ...updated,
      statusStacks,
      ...statusProjection(statusStacks, updated.innateProtection),
    };
  }
  return stress === undefined ? updated : { ...updated, stress };
}

/** 仅投影压力快照；位移续接不能重写生命、形态或状态。 */
export function resolveSkillStress(
  entity: BattleEntity,
  actorId: string,
  targetId: string,
  result: HeroSkillResolution,
  selfTarget: boolean,
  _critRecoveryDeferred = false,
): number | undefined {
  void _critRecoveryDeferred;
  let stress = entity.stress;
  if (entity.id === actorId) stress = result.actorStress ?? stress;
  if (entity.id === targetId && entity.id !== actorId) stress = result.targetStress ?? stress;
  if (entity.id === actorId && entity.id === targetId && !selfTarget && entity.stress !== undefined)
    stress = Math.max(
      0,
      Math.min(
        10,
        (result.actorStress ?? entity.stress) +
          (result.targetStress ?? entity.stress) -
          entity.stress,
      ),
    );
  const nearby = [
    ...(result.besideActorStress ?? []),
    ...(result.untargetedBesideTargetStress ?? []),
  ].find((hero) => hero.id === entity.id);
  return nearby?.stress ?? stress;
}
