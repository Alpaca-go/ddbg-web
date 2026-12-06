import type { ApplyResult, GameState } from "../../shared/core/command";
import { createBattleState, rejectBattleCommand } from "../../shared/battle/battle";
import { buildBossHeroEntities } from "../../core/bosses/hero-deploy";
import { resolveBossScriptIdForQuest } from "../../core/bosses/quest-bridge";
import { getBossScript } from "../../core/bosses/registry";
import { clearedBossThreatScriptIdAfterVictory } from "../../core/bosses/threat-campaign";
import type { BossScriptId } from "../../core/bosses/types";
import {
  dungeonMonsterPoolCatalogValid,
  restingMonsterPoolValid,
} from "../../shared/core/monster-pool-validation";
import { ensureCampaignBossScriptsRegistered } from "../../shared/core/registry";
import { dungeonCurioCatalogValid } from "../../shared/dungeon/dungeon-curio-catalog";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { isCampaignExpeditionMode } from "../../shared/hamlet/campaign-expedition-mode";
import { createLootState } from "../../shared/trinkets/loot";
import type { MonsterCardView } from "../../shared/core/monster-skill";
import { hagHigherContext } from "./hag/hag-higher";
import { WEALD_HAG_I_CONTENT } from "./hag/hag-i-content";
import { hagIInitialDeployment } from "./hag/hag-i-projection";
import { ensurePounderIBossScriptRegistered } from "./pounder/pounder-i";
import { WEALD_POUNDER_I_CONTENT } from "./pounder/pounder-i-content";
import { pounderIInitialDeployment } from "./pounder/pounder-i-projection";
import { pounderContextForLevel } from "./pounder/pounder-shared";
import { WEALD_SHRIEKER_I_CONTENT } from "./shrieker/shrieker-i-content";
import {
  buildShriekerICombatCatalog,
  shriekerIInitialDeployment,
} from "./shrieker/shrieker-i-projection";
import { shriekerContextForLevel } from "./shrieker/shrieker-shared";

type WealdBossLevel = 1 | 2 | 3;
type WealdBossDefeatIdentity = "hag" | "brigandPounder" | "shrieker";
type WealdBossSpec = {
  readonly family: "hag" | "pounder" | "shrieker";
  readonly level: WealdBossLevel;
  readonly scriptId: BossScriptId;
  readonly cardId: string;
  readonly descriptionId: string;
  readonly entityId: string;
  readonly defeatIdentity: WealdBossDefeatIdentity;
  readonly roomName: string;
  readonly label: string;
  readonly heroLabel: string;
  readonly tile:
    | (typeof WEALD_HAG_I_CONTENT)["tile"]
    | (typeof WEALD_POUNDER_I_CONTENT)["tile"]
    | (typeof WEALD_SHRIEKER_I_CONTENT)["tile"];
  readonly deployment:
    | ReturnType<typeof hagIInitialDeployment>
    | ReturnType<typeof pounderIInitialDeployment>
    | ReturnType<typeof shriekerIInitialDeployment>;
  readonly expectedEntry?: {
    readonly descriptionAbilityCardId: string;
    readonly combatAbilityCardId: string;
    readonly combatMonsterCardId: string;
    readonly printedInitiativeCards: number;
    readonly printedActionsPerRound: number;
  };
  readonly prepareReject: string;
  readonly prepareMessage: string;
  readonly deployReject: string;
  readonly probeReject: string;
  readonly deployErrorPrefix: string;
  readonly resolveMonsters?: (
    d: DungeonState,
    options: { readonly shriekerSkills?: true | undefined },
  ) => readonly MonsterCardView[];
  readonly deployMessage: (d: DungeonState) => string;
  readonly extraBattleFields?: (d: DungeonState) => Record<string, unknown>;
  readonly registerBeforePrepare: (d: DungeonState | undefined) => void;
  readonly prepareExtraBlocked: (d: DungeonState) => boolean;
  readonly deployExtraBlocked: (d: DungeonState) => boolean;
  readonly finishExtraBlocked: (d: DungeonState, b: NonNullable<GameState["battle"]>) => boolean;
  readonly requireQuestBridgeResolve: boolean;
};

const levelSuffix = (level: WealdBossLevel) => (level === 1 ? "I" : level === 2 ? "II" : "III");

function locationCatalogsValid(d: DungeonState): boolean {
  return (
    Boolean(d.bossLocationSources) &&
    d.bossExpeditionRegion === "weald" &&
    dungeonMonsterPoolCatalogValid(d) &&
    restingMonsterPoolValid(d) &&
    dungeonCurioCatalogValid(d)
  );
}

function hagDeploymentSpec(level: WealdBossLevel): WealdBossSpec {
  const initial = hagIInitialDeployment();
  const scriptId = `boss:weald:hag:${level}` as BossScriptId;
  const descriptionId = `boss_ability:weald:p0${12 + level}`;
  const context = level === 1 ? null : hagHigherContext(level);
  const deployment =
    context === null
      ? initial
      : {
          ...initial,
          monsters: context.catalog,
          entities: initial.entities.map((entity, index) => ({
            ...entity,
            monsterCardId: context.catalog[index]!.id,
            life: context.catalog[index]!.life,
            dodge: context.catalog[index]!.dodge!,
            innateProtection: context.catalog[index]!.innateProtection!,
            protection: context.catalog[index]!.innateProtection!,
          })),
        };
  const label = `Hag ${levelSuffix(level)}`;
  return {
    family: "hag",
    level,
    scriptId,
    cardId: context === null ? initial.monsters[0]!.id : context.hagId,
    descriptionId,
    entityId: "boss:hag",
    defeatIdentity: "hag",
    roomName: "Hag",
    label,
    heroLabel: label,
    tile: WEALD_HAG_I_CONTENT.tile,
    deployment,
    prepareReject: "需要 Weald I 级 Hag 实际威胁、出征计划和未清目标房",
    prepareMessage:
      level === 1
        ? "Hag 专属房已绑定；等待部署 Hag I，普通房间牌堆保持原样"
        : `${label} 专属房已绑定；等待部署，普通房间牌堆保持原样`,
    deployReject: "需要核准 Hag I 目标房、四英雄与有效地牢上下文",
    probeReject: "Hag I 威胁或出征计划不一致",
    deployErrorPrefix: "Hag I 部署无效：",
    deployMessage: () => `${label} 与 Empty 已部署；等待开始战斗并洗先攻`,
    registerBeforePrepare: (d) => {
      if (d?.contentPacks?.includes("weald")) ensureCampaignBossScriptsRegistered(d.contentPacks);
    },
    prepareExtraBlocked: () => false,
    deployExtraBlocked: () => false,
    finishExtraBlocked: (_d, b) => b.hagCauldron !== undefined,
    requireQuestBridgeResolve: true,
  };
}

function pounderDeploymentSpec(level: WealdBossLevel): WealdBossSpec {
  const context = pounderContextForLevel(level);
  const initial = pounderIInitialDeployment();
  const face = context.catalog[0]!;
  const deployment =
    level === 1
      ? initial
      : {
          ...initial,
          monsters: [...context.catalog, context.companion],
          entities: initial.entities.map((entity) => ({
            ...entity,
            monsterCardId: face.id,
            life: face.life,
            dodge: face.dodge!,
            innateProtection: face.innateProtection!,
            protection: face.innateProtection!,
          })),
        };
  const label = `Pounder ${levelSuffix(level)}`;
  return {
    family: "pounder",
    level,
    scriptId: context.scriptId,
    cardId: context.pounderCardId,
    descriptionId: context.description,
    entityId: "boss:pounder",
    defeatIdentity: "brigandPounder",
    roomName: "Pounder",
    label,
    heroLabel: "Pounder I",
    tile: WEALD_POUNDER_I_CONTENT.tile,
    deployment,
    expectedEntry: {
      descriptionAbilityCardId: context.description,
      combatAbilityCardId: context.ability,
      combatMonsterCardId: context.pounderCardId,
      printedInitiativeCards: 1,
      printedActionsPerRound: 1,
    },
    prepareReject: "需要 Weald I 级 Pounder 实际威胁、出征计划和未清目标房",
    prepareMessage:
      level === 1
        ? "Pounder 专属房已绑定；等待部署 Pounder I，普通房间牌堆保持原样"
        : "Pounder 高等级专属房已绑定，等待部署",
    deployReject: "需要核准 Pounder I 目标房、四英雄与有效地牢上下文",
    probeReject: "Pounder I 威胁或出征计划不一致",
    deployErrorPrefix: "Pounder I 部署无效：",
    deployMessage: () =>
      level === 1 ? "Pounder I 已部署；等待开始战斗并洗先攻" : `${label} 已部署，等待开始战斗`,
    registerBeforePrepare: (d) => {
      if (d?.pounderDungeonThreats && d.pounderHamletThreats && d.contentPacks?.includes("weald"))
        ensurePounderIBossScriptRegistered();
      if (level !== 1 && d?.contentPacks) ensureCampaignBossScriptsRegistered(d.contentPacks);
    },
    prepareExtraBlocked: (d) =>
      !d.pounderDungeonThreats || !d.pounderHamletThreats || !locationCatalogsValid(d),
    deployExtraBlocked: () => false,
    finishExtraBlocked: (d, b) =>
      b.pounderFire !== undefined ||
      b.monsterAction != null ||
      !d.pounderDungeonThreats ||
      !d.pounderHamletThreats ||
      !locationCatalogsValid(d),
    requireQuestBridgeResolve: true,
  };
}

function shriekerDeploymentSpec(level: WealdBossLevel): WealdBossSpec {
  const context = shriekerContextForLevel(level);
  const initial = shriekerIInitialDeployment();
  const deployment =
    level === 1
      ? initial
      : {
          ...initial,
          entities: initial.entities.map((entity, index) => ({
            ...entity,
            monsterCardId: context.faces[index]!.rawId,
            life: context.faces[index]!.life,
            dodge: context.faces[index]!.dodge,
          })),
        };
  const label = `Shrieker ${levelSuffix(level)}`;
  return {
    family: "shrieker",
    level,
    scriptId: context.scriptId,
    cardId: context.faces[0].rawId,
    descriptionId: context.abilities.descriptionCardId,
    entityId: "boss:shrieker",
    defeatIdentity: "shrieker",
    roomName: "Shrieker",
    label,
    heroLabel: "Shrieker I",
    tile: WEALD_SHRIEKER_I_CONTENT.tile,
    deployment,
    expectedEntry: {
      descriptionAbilityCardId: context.abilities.descriptionCardId,
      combatAbilityCardId: context.abilities.combatCardId,
      combatMonsterCardId: context.faces[0].rawId,
      printedInitiativeCards: 3,
      printedActionsPerRound: 3,
    },
    prepareReject: "需要 Weald I 级 Shrieker 实际威胁、出征计划和未清目标房",
    prepareMessage:
      level === 1
        ? "Shrieker 专属房已绑定；等待部署 Shrieker I，普通房间牌堆保持原样"
        : "Shrieker 高等级专属房已绑定，等待部署",
    deployReject: "需要核准 Shrieker I 目标房、四英雄与有效地牢上下文",
    probeReject: "Shrieker I 威胁或出征计划不一致",
    deployErrorPrefix: "Shrieker I 部署无效：",
    resolveMonsters: (d, options) =>
      level !== 1
        ? context.catalog(true)
        : options.shriekerSkills || d.shriekerBossBattles
          ? buildShriekerICombatCatalog({
              nestInPlay: true,
              ...(d.shriekerBossBattles ? { nestFlightApproved: true as const } : {}),
            })
          : WEALD_SHRIEKER_I_CONTENT.faces.map((face) => ({
              id: face.rawId,
              life: face.life,
              speed: face.speed,
              dodge: face.dodge,
              verification: { unverified: true },
              skills: [],
            })),
    deployMessage: (d) =>
      level !== 1
        ? `${label} 已部署，等待开始战斗`
        : d.shriekerBossBattles
          ? "Shrieker I 已部署，等待开始战斗"
          : "Shrieker I 已部署；技能与威胁未完成，停在开战前",
    extraBattleFields: (d) => (!d.shriekerBossBattles ? { shriekerISetupHold: true as const } : {}),
    registerBeforePrepare: (d) => {
      if (level !== 1 && d?.contentPacks) ensureCampaignBossScriptsRegistered(d.contentPacks);
    },
    prepareExtraBlocked: (d) =>
      !locationCatalogsValid(d) || (level !== 1 && !d.shriekerBossBattles),
    deployExtraBlocked: (d) => level !== 1 && !d.shriekerBossBattles,
    finishExtraBlocked: (d, b) =>
      b.shriekerISetupHold === true ||
      b.monsterAction != null ||
      !d.shriekerBossBattles ||
      !locationCatalogsValid(d),
    requireQuestBridgeResolve: level !== 1,
  };
}

function prepareWealdObjectiveRoom(state: GameState, spec: WealdBossSpec): ApplyResult {
  const d = state.dungeon;
  const room = d?.rooms.find((r) => r.id === d.position);
  const plan = d?.faceTheThreatEmbarkPlan;
  spec.registerBeforePrepare(d);
  const entry =
    spec.family === "shrieker" ? spec.expectedEntry : getBossScript(spec.scriptId)?.combatEntry;
  if (
    !d ||
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    !d.contentPacks?.includes("weald") ||
    spec.prepareExtraBlocked(d) ||
    !isCampaignExpeditionMode(d.mode) ||
    d.campaignLevel !== spec.level ||
    d.activeBossThreatScriptId !== spec.scriptId ||
    d.imminentThreatDescriptionCardId !== spec.descriptionId ||
    room?.kind !== "objective" ||
    !room.revealed ||
    room.cleared ||
    d.mustLeaveRoomId === d.position ||
    !d.roomCards ||
    d.roomCards.active ||
    d.questDistribution?.questId !== "quest:p019" ||
    plan?.questId !== "quest:p019" ||
    plan.roomPlacement !== "edgeRoomsR30" ||
    plan.resolvedScriptId !== spec.scriptId ||
    (spec.requireQuestBridgeResolve &&
      resolveBossScriptIdForQuest("quest:p019", d) !== spec.scriptId) ||
    !entry ||
    (Object.keys(entry) as (keyof typeof entry)[]).some(
      (key) => entry[key] !== plan.combatEntry[key],
    )
  )
    return rejectBattleCommand(state, spec.prepareReject);
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        roomCards: {
          ...d.roomCards,
          active: {
            roomId: room.id,
            cardId: spec.tile.roomId,
            blockedReason: spec.prepareMessage,
          },
        },
      },
    },
    events: [{ type: "dungeonUpdated", message: spec.prepareMessage }],
  };
}

function deployWealdBoss(
  state: GameState,
  spec: WealdBossSpec,
  options: { readonly shriekerSkills?: true | undefined } = {},
): ApplyResult {
  const d = state.dungeon;
  const active = d?.roomCards?.active;
  const room = d?.rooms.find((r) => r.id === d.position);
  const refuse = (message: string) => rejectBattleCommand(state, message);
  if (
    !d ||
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    !isCampaignExpeditionMode(d.mode) ||
    d.campaignLevel !== spec.level ||
    spec.deployExtraBlocked(d) ||
    !d.battleCatalog ||
    !d.explorationSetup ||
    d.explorationSetup.dungeonLevel !== spec.level ||
    d.monsterPool?.active ||
    active?.cardId !== spec.tile.roomId ||
    active.tileId !== undefined ||
    active.roomId !== d.position ||
    room?.kind !== "objective" ||
    !room.revealed ||
    room.cleared ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.decision) ||
    d.decision < 0 ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.id)).size !== 4 ||
    new Set(d.heroes.map((h) => h.stance)).size !== 4
  )
    return refuse(spec.deployReject);
  // 用同一入口复核实际威胁和计划；不修改输入，也不再次绑定房间。
  const probe = prepareWealdObjectiveRoom(
    {
      ...state,
      dungeon: { ...d, roomCards: { ...d.roomCards!, active: null } },
    },
    spec,
  );
  if (probe.events.some((e) => e.type === "commandRefused")) return refuse(spec.probeReject);
  const heroes = buildBossHeroEntities(state, refuse, spec.tile.deployment.heroes, spec.heroLabel);
  if (!Array.isArray(heroes)) return heroes;
  try {
    const monsters = spec.resolveMonsters ? spec.resolveMonsters(d, options) : undefined;
    const battle = createBattleState(state.seed, {
      ...spec.deployment,
      ...(monsters !== undefined ? { monsters } : {}),
      roomName: spec.roomName,
      entities: [...heroes, ...spec.deployment.entities],
      heroStats: d.battleCatalog.heroStats,
      skills: d.battleCatalog.skills,
      light: d.explorationSetup.light,
      provisions: d.explorationSetup.provisions,
      resolveCards: d.resolveCards,
      ...(d.conditions ? { conditions: d.conditions } : {}),
      ...(d.trinkets ? { trinkets: d.trinkets } : {}),
      lootPool: { ...(d.lootPool ?? createLootState()), gold: d.gold },
      provisionWindows: true,
    }).battle!;
    const message = spec.deployMessage(d);
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          phase: "inBattle",
          roomCards: {
            ...d.roomCards!,
            active: { ...active, tileId: spec.tile.id, blockedReason: message },
          },
        },
        battle: {
          ...battle,
          ...(spec.extraBattleFields ? spec.extraBattleFields(d) : {}),
          rngCursor: d.cursor,
          choiceCursor: d.decision,
          resolveDecks: d.resolveDecks,
        },
      },
      events: [{ type: "dungeonUpdated", message }],
    };
  } catch (error) {
    return refuse(
      `${spec.deployErrorPrefix}${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function wealdBossRealCombatActive(state: GameState, spec: WealdBossSpec): boolean {
  return (
    state.battle !== undefined &&
    state.dungeon?.phase === "inBattle" &&
    state.dungeon.activeBossThreatScriptId === spec.scriptId &&
    state.dungeon.roomCards?.active?.cardId === spec.tile.roomId &&
    state.dungeon.roomCards.active.tileId === spec.tile.id
  );
}

function finishWealdBossBattle(state: GameState, spec: WealdBossSpec): ApplyResult {
  const d = state.dungeon;
  const b = state.battle;
  const active = d?.roomCards?.active;
  const room = d?.rooms.find((r) => r.id === d.position);
  const plan = d?.faceTheThreatEmbarkPlan;
  const turn = b?.encounter?.turn;
  const loot = b?.loot ?? b?.lootPool;
  const wipedOut = turn?.type === "halted" && turn.reason === "heroesDefeated";
  const refuse = (message: string) => rejectBattleCommand(state, message);
  if (
    !d ||
    !d.contentPacks?.includes("weald") ||
    !isCampaignExpeditionMode(d.mode) ||
    !b ||
    spec.finishExtraBlocked(d, b) ||
    !wealdBossRealCombatActive(state, spec) ||
    d.campaignLevel !== spec.level ||
    d.questDistribution?.questId !== "quest:p019" ||
    d.activeBossThreatScriptId !== spec.scriptId ||
    d.bossCombatThreatCeased !== spec.scriptId ||
    d.imminentThreatDescriptionCardId !== spec.descriptionId ||
    plan?.resolvedScriptId !== spec.scriptId ||
    plan.roomPlacement !== "edgeRoomsR30" ||
    plan.combatEntry.combatMonsterCardId !== spec.cardId ||
    (spec.expectedEntry !== undefined &&
      Object.entries(spec.expectedEntry).some(
        ([key, value]) => plan.combatEntry[key as keyof typeof plan.combatEntry] !== value,
      )) ||
    active?.roomId !== d.position ||
    room?.kind !== "objective" ||
    room.cleared ||
    !room.revealed ||
    d.monsterPool?.active ||
    !d.explorationSetup ||
    d.explorationSetup.dungeonLevel !== spec.level ||
    (!wipedOut && (turn?.type !== "finished" || turn.outcome !== "victory")) ||
    d.pending ||
    b.pending ||
    state.trinketChoice ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !loot ||
    loot.placed.length ||
    !Number.isSafeInteger(loot.gold) ||
    loot.gold < 0
  )
    return refuse(
      `只有专属部署的 ${spec.label} 战斗获胜或英雄全灭，且待选和战利品都已处理，才能结算`,
    );
  const bosses = b.entities.filter((e) => e.side === "monster" && e.monsterCardId === spec.cardId);
  const heroes = b.entities.filter((e) => e.side === "hero");
  if (
    bosses.length !== 1 ||
    bosses[0]!.id !== spec.entityId ||
    heroes.length !== 4 ||
    d.heroes.length !== 4 ||
    new Set(heroes.map((h) => h.id)).size !== 4 ||
    !Number.isSafeInteger(b.rngCursor) ||
    b.rngCursor < d.cursor ||
    !Number.isSafeInteger(b.choiceCursor) ||
    b.choiceCursor < d.decision ||
    d.heroes.some(
      (h) =>
        !heroes.some(
          (e) =>
            e.id === h.id &&
            e.heroStatId === h.heroStatId &&
            e.life === h.life &&
            (e.stance || e.dead) &&
            Number.isSafeInteger(e.stress) &&
            e.stress! >= 0 &&
            e.stress! <= 10,
        ),
    )
  )
    return refuse(`${spec.label}身份、英雄或RNG交接不一致，不清理房间、不记录奖励`);
  if (wipedOut) {
    if (
      heroes.some((e) => !e.dead) ||
      !b.entities.some((e) => e.side === "monster" && !e.dead) ||
      turn.monstersDefeated === true ||
      d.bossQuestVictory
    )
      return refuse("英雄全灭事实不一致；双方全灭保留停点，不推定战役失败");
    return {
      state: { ...state, dungeon: { ...d, campaignFailure: "bossQuestHeroesDefeated" } },
      events: [
        {
          type: "dungeonUpdated",
          message: `${spec.label}战斗英雄全灭，战役失败；保留战场，不消耗替补、不清房、不发奖励`,
        },
      ],
    };
  }
  if (
    !bosses[0]!.dead ||
    b.entities.some((e) => e.side === "monster" && !e.dead) ||
    !heroes.some((e) => !e.dead) ||
    clearedBossThreatScriptIdAfterVictory(state) !== spec.scriptId
  )
    return refuse(`${spec.label}胜利事实不一致，不清理房间、不记录奖励`);
  const returned = d.heroes.map((hero) => {
    const e = heroes.find((h) => h.id === hero.id)!;
    return {
      ...hero,
      combat: e,
      wounds: e.wounds,
      stress: e.stress!,
      ...(e.stance === undefined ? {} : { stance: e.stance }),
      dead: e.dead,
      resolveTested: e.resolveTested,
      resolveCardId: e.resolveCardId ?? undefined,
      diseaseId: e.diseaseId ?? null,
      quirkIds: e.quirkIds ?? [],
      ...(e.deathReason ? { deathReason: e.deathReason } : {}),
      statusStacks: e.statusStacks ?? [],
    };
  });
  const { activeBossThreatScriptId: _threat, ...rest } = d;
  void _threat;
  const base = d.locationBossThreats
    ? {
        ...rest,
        defeatedWealdBossIdentities: [
          ...new Set([...(d.defeatedWealdBossIdentities ?? []), spec.defeatIdentity]),
        ],
      }
    : rest;
  const { battle: _battle, ...outside } = state;
  void _battle;
  return {
    state: {
      ...outside,
      dungeon: {
        ...base,
        heroes: returned,
        phase: returned.some((h) => h.dead) ? "awaitingReplacement" : "ready",
        ...(returned.some((h) => h.dead) ? { replacementResume: "ready" as const } : {}),
        cursor: b.rngCursor,
        decision: b.choiceCursor,
        gold: loot.gold,
        lootPool: loot,
        resolveDecks: b.resolveDecks ?? d.resolveDecks,
        ...(b.conditions ? { conditions: b.conditions } : {}),
        ...(b.trinkets ? { trinkets: b.trinkets } : {}),
        explorationSetup: { ...d.explorationSetup, light: b.light, provisions: b.provisions ?? [] },
        scoutBonus: false,
        mustLeaveRoomId: undefined,
        // 专属Boss房卡与召唤物不属于普通九房/怪物实例牌池，两个牌池保持原样。
        roomCards: { ...d.roomCards!, active: null },
        rooms: d.rooms.map((r) => (r.id === d.position ? { ...r, cleared: true } : r)),
        bossQuestVictory: true,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `${spec.label}胜利返回地图：清理目标房、清除迫近威胁并记录任务胜利；保留普通房间/怪物牌池，不额外洗牌或发XP`,
      },
    ],
  };
}

function higherWealdLevel(state: GameState): 2 | 3 | undefined {
  const level = state.dungeon?.campaignLevel;
  return state.dungeon?.wealdHigherBosses && (level === 2 || level === 3) ? level : undefined;
}

export function prepareHagIObjectiveRoom(state: GameState): ApplyResult {
  return prepareWealdObjectiveRoom(state, hagDeploymentSpec(1));
}
export function prepareHagHigherObjectiveRoom(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? prepareWealdObjectiveRoom(state, hagDeploymentSpec(level))
    : rejectBattleCommand(state, "高等级 Hag 需要显式版本及II／III级");
}
export function deployHagI(state: GameState): ApplyResult {
  return deployWealdBoss(state, hagDeploymentSpec(1));
}
export function deployHagHigher(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? deployWealdBoss(state, hagDeploymentSpec(level))
    : rejectBattleCommand(state, "高等级 Hag 需要显式版本及II／III级");
}
export function hagIRealCombatActive(state: GameState): boolean {
  return wealdBossRealCombatActive(state, hagDeploymentSpec(1));
}
export function hagHigherRealCombatActive(state: GameState): boolean {
  const level = higherWealdLevel(state);
  return level !== undefined && wealdBossRealCombatActive(state, hagDeploymentSpec(level));
}
export function finishHagIBattle(state: GameState): ApplyResult {
  return finishWealdBossBattle(state, hagDeploymentSpec(1));
}
export function finishHagHigherBattle(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? finishWealdBossBattle(state, hagDeploymentSpec(level))
    : rejectBattleCommand(state, "高等级 Hag 结算缺少版本或等级");
}

export function preparePounderIObjectiveRoom(state: GameState): ApplyResult {
  return prepareWealdObjectiveRoom(state, pounderDeploymentSpec(1));
}
export function preparePounderHigherObjectiveRoom(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? prepareWealdObjectiveRoom(state, pounderDeploymentSpec(level))
    : rejectBattleCommand(state, "高等级Pounder需要显式版本与II／III级");
}
export function deployPounderI(state: GameState): ApplyResult {
  return deployWealdBoss(state, pounderDeploymentSpec(1));
}
export function deployPounderHigher(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? deployWealdBoss(state, pounderDeploymentSpec(level))
    : rejectBattleCommand(state, "高等级Pounder需要显式版本与II／III级");
}
export function pounderIRealCombatActive(state: GameState): boolean {
  return wealdBossRealCombatActive(state, pounderDeploymentSpec(1));
}
export function pounderHigherRealCombatActive(state: GameState): boolean {
  const level = higherWealdLevel(state);
  return level !== undefined && wealdBossRealCombatActive(state, pounderDeploymentSpec(level));
}
export function finishPounderIBattle(state: GameState): ApplyResult {
  return finishWealdBossBattle(state, pounderDeploymentSpec(1));
}
export function finishPounderHigherBattle(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? finishWealdBossBattle(state, pounderDeploymentSpec(level))
    : rejectBattleCommand(state, "Pounder高等级结算版本不符");
}

export function prepareShriekerIObjectiveRoom(state: GameState): ApplyResult {
  return prepareWealdObjectiveRoom(state, shriekerDeploymentSpec(1));
}
export function prepareShriekerHigherObjectiveRoom(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? prepareWealdObjectiveRoom(state, shriekerDeploymentSpec(level))
    : rejectBattleCommand(state, "Shrieker II／III 需要显式版本");
}
export function deployShriekerI(
  state: GameState,
  options: { readonly shriekerSkills?: true | undefined } = {},
): ApplyResult {
  return deployWealdBoss(state, shriekerDeploymentSpec(1), options);
}
export function deployShriekerHigher(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? deployWealdBoss(state, shriekerDeploymentSpec(level))
    : rejectBattleCommand(state, "Shrieker II／III 需要显式版本");
}
export function shriekerIRealCombatActive(state: GameState): boolean {
  return wealdBossRealCombatActive(state, shriekerDeploymentSpec(1));
}
export function shriekerHigherRealCombatActive(state: GameState): boolean {
  const level = higherWealdLevel(state);
  return level !== undefined && wealdBossRealCombatActive(state, shriekerDeploymentSpec(level));
}
export function finishShriekerIBattle(state: GameState): ApplyResult {
  return finishWealdBossBattle(state, shriekerDeploymentSpec(1));
}
export function finishShriekerHigherBattle(state: GameState): ApplyResult {
  const level = higherWealdLevel(state);
  return level
    ? finishWealdBossBattle(state, shriekerDeploymentSpec(level))
    : rejectBattleCommand(state, "Shrieker 高等级结算版本不符");
}
