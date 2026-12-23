import rooms from "../../../../data/normalized/extension/warrens/room.json";
import tiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";
import {
  warrensRoomFileSchema,
  type WarrensBossRoomCard,
} from "../../../../data/src/warrens/rooms/room";
import { POISONOUS_WATERS } from "../../../../data/src/warrens/bosses/swine-prince/swine-prince-room";
import { BARRICADES } from "../../../../data/src/warrens/bosses/vvulf/vvulf-room";
import { vvulfIContent } from "../../../../data/src/warrens/bosses/vvulf/vvulf";
import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import { finishDeployedBossBattle } from "../../core/bosses/boss-finish";
import { buildBossHeroEntities } from "../../core/bosses/hero-deploy";
import { monsterShuffleResist } from "../../shared/core/monster-defence";
import {
  FACE_THE_THREAT_QUEST_ID,
  resolveBossScriptIdForQuest,
} from "../../core/bosses/quest-bridge";
import { createBattleState, rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { ensureCampaignBossScriptsRegistered } from "../../shared/core/registry";
import { sameJsonValue } from "../../shared/core/stable-json";
import { isCampaignExpeditionMode } from "../../shared/hamlet/campaign-expedition-mode";
import { createLootState } from "../../shared/trinkets/loot";
import { warrensPackSelected, warrensRoomTileBattleAreas } from "../mechanics";
import { fleshIIBossScript, fleshIIIBossScript } from "./flesh/flesh-higher";
import {
  buildFleshICombatCatalog,
  buildFleshIICombatCatalog,
  buildFleshIIICombatCatalog,
} from "./flesh/flesh-i-catalog";
import {
  FLESH_I_COMBAT_MONSTER_CARD_ID,
  FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
  FLESH_I_SCRIPT_ID,
  fleshIBossScript,
  fleshOneBodyPartStance,
} from "./flesh/flesh-i";
import {
  buildSwinePrinceICombatCatalog,
  buildSwinePrinceIICombatCatalog,
  buildSwinePrinceIIICombatCatalog,
} from "./swine-prince/swine-prince-i-catalog";
import {
  swinePrinceIIBossScript,
  swinePrinceIIIBossScript,
} from "./swine-prince/swine-prince-higher";
import {
  SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID,
  SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID,
  SWINE_PRINCE_I_SCRIPT_ID,
  swinePrinceIBossScript,
} from "./swine-prince/swine-prince-i";
import { buildVvulfICombatCatalog, vvulfIBossScript } from "./vvulf/vvulf-i";
import {
  buildVvulfIICombatCatalog,
  buildVvulfIIICombatCatalog,
  vvulfIIBossScript,
  vvulfIIIBossScript,
} from "./vvulf/vvulf-higher";

import type { WarrensBossIdentity } from "../catalog";

const bosses = () =>
  [
    ...[
      { level: 1 as const, script: vvulfIBossScript, buildCatalog: buildVvulfICombatCatalog },
      { level: 2 as const, script: vvulfIIBossScript, buildCatalog: buildVvulfIICombatCatalog },
      { level: 3 as const, script: vvulfIIIBossScript, buildCatalog: buildVvulfIIICombatCatalog },
    ].map(({ level, script, buildCatalog }) => ({
      family: "brigandVvulf" as WarrensBossIdentity,
      level,
      script: script.id,
      card: script.combatEntry.combatMonsterCardId,
      description: script.combatEntry.descriptionAbilityCardId,
      room: BARRICADES.roomId,
      tile: BARRICADES.tileId,
      entity: "vvulf",
      label: script.displayName,
      combatEntry: script.combatEntry,
      stance: vvulfIContent.setup.vvulfStance,
      stanceSlots: vvulfIContent.faces[0].stanceSlots,
      buildCatalog,
    })),
    {
      family: "flesh" as WarrensBossIdentity,
      level: 1,
      script: FLESH_I_SCRIPT_ID,
      card: FLESH_I_COMBAT_MONSTER_CARD_ID,
      description: FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
      room: "room:warrens:11",
      tile: "room_tile:warrens:11",
      entity: "flesh:head",
      label: "The Flesh I",
      combatEntry: fleshIBossScript.combatEntry,
      stance: fleshOneBodyPartStance("head"),
      stanceSlots: 1,
      buildCatalog: buildFleshICombatCatalog,
    },
    ...[
      { level: 2 as const, script: fleshIIBossScript, buildCatalog: buildFleshIICombatCatalog },
      { level: 3 as const, script: fleshIIIBossScript, buildCatalog: buildFleshIIICombatCatalog },
    ].map(({ level, script, buildCatalog }) => ({
      family: "flesh" as WarrensBossIdentity,
      level,
      script: script.id,
      card: script.combatEntry.combatMonsterCardId,
      description: script.combatEntry.descriptionAbilityCardId,
      room: "room:warrens:11",
      tile: "room_tile:warrens:11",
      entity: "flesh:head",
      label: script.displayName,
      combatEntry: script.combatEntry,
      stance: fleshOneBodyPartStance("head"),
      stanceSlots: 1 as const,
      buildCatalog,
    })),
    {
      family: "swinePrince" as WarrensBossIdentity,
      level: 1,
      script: SWINE_PRINCE_I_SCRIPT_ID,
      card: SWINE_PRINCE_I_COMBAT_MONSTER_CARD_ID,
      description: SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID,
      room: POISONOUS_WATERS.roomId,
      tile: POISONOUS_WATERS.tileId,
      entity: "swine-prince",
      label: "Swine Prince I",
      combatEntry: swinePrinceIBossScript.combatEntry,
      stance: "aggressive",
      stanceSlots: 2,
      buildCatalog: buildSwinePrinceICombatCatalog,
    },
    ...[
      {
        level: 2 as const,
        script: swinePrinceIIBossScript,
        buildCatalog: buildSwinePrinceIICombatCatalog,
      },
      {
        level: 3 as const,
        script: swinePrinceIIIBossScript,
        buildCatalog: buildSwinePrinceIIICombatCatalog,
      },
    ].map(({ level, script, buildCatalog }) => ({
      family: "swinePrince" as WarrensBossIdentity,
      level,
      script: script.id,
      card: script.combatEntry.combatMonsterCardId,
      description: script.combatEntry.descriptionAbilityCardId,
      room: POISONOUS_WATERS.roomId,
      tile: POISONOUS_WATERS.tileId,
      entity: "swine-prince",
      label: script.displayName,
      combatEntry: script.combatEntry,
      stance: "aggressive" as const,
      stanceSlots: 2 as const,
      buildCatalog,
    })),
  ] as const;
const roomCatalog = warrensRoomFileSchema
  .parse(rooms)
  .cards.filter((card): card is WarrensBossRoomCard => card.boss);
const tileCatalog = warrensRoomTileGeometryFileSchema.parse(tiles).tiles;

function warrensBossObjectiveMatches(
  state: GameState,
  boss: ReturnType<typeof bosses>[number],
): boolean {
  const d = state.dungeon;
  const plan = d?.faceTheThreatEmbarkPlan;
  const objective = d?.rooms.find((entry) => entry.id === d.position);
  ensureCampaignBossScriptsRegistered(d?.contentPacks);
  return Boolean(
    d &&
    !state.battle &&
    d.phase === "awaitingRoom" &&
    !d.pending &&
    isCampaignExpeditionMode(d.mode) &&
    warrensPackSelected(d.contentPacks) &&
    d.bossLocationSources &&
    d.locationBossThreats &&
    d.bossExpeditionRegion === "warrens" &&
    d.campaignLevel === boss.level &&
    d.explorationSetup?.dungeonLevel === boss.level &&
    d.activeBossThreatScriptId === boss.script &&
    d.imminentThreatDescriptionCardId === boss.description &&
    d.questDistribution?.questId === FACE_THE_THREAT_QUEST_ID &&
    resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, d) === boss.script &&
    plan?.questId === FACE_THE_THREAT_QUEST_ID &&
    plan.roomPlacement === "edgeRooms" &&
    plan.resolvedScriptId === boss.script &&
    sameJsonValue(plan.combatEntry, boss.combatEntry) &&
    objective?.kind === "objective" &&
    objective.revealed &&
    !objective.cleared &&
    d.mustLeaveRoomId !== d.position &&
    d.roomCards &&
    !d.monsterPool?.active &&
    d.battleCatalog,
  );
}

/** 两步流第一步：绑定 Warrens Boss 专属房卡（不直接建战），等待 deploySwinePrince / deployFlesh / deployVvulf。 */
export function prepareWarrensBossObjectiveRoom(state: GameState): ApplyResult {
  const d = state.dungeon;
  const boss = bosses().find((entry) => entry.script === d?.activeBossThreatScriptId);
  const room = roomCatalog.find((entry) => entry.id === boss?.room);
  if (
    !d ||
    !boss ||
    !room ||
    !d.roomCards ||
    d.roomCards.active ||
    !warrensBossObjectiveMatches(state, boss)
  )
    return rejectBattleCommand(state, "需要 Warrens 实际迫近威胁及未清目标房");
  const message = `${room.name} 已绑定实际迫近威胁，保留普通房间牌堆`;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        roomCards: {
          ...d.roomCards,
          active: { roomId: d.position, cardId: room.id, blockedReason: message },
        },
      },
    },
    events: [{ type: "dungeonUpdated", message }],
  };
}

function deployWarrensBossBattle(
  state: GameState,
  boss: ReturnType<typeof bosses>[number],
  requireBoundRoom: boolean,
): ApplyResult {
  const d = state.dungeon;
  const room = roomCatalog.find((entry) => entry.id === boss.room);
  const tile = tileCatalog.find(
    (entry) => entry.id === boss.tile && entry.roomId === boss.room && entry.boss === true,
  );
  const active = d?.roomCards?.active;
  const refuse = (message: string) => rejectBattleCommand(state, message);
  const activeValid = requireBoundRoom
    ? Boolean(
        active &&
        active.cardId === boss.room &&
        active.roomId === d?.position &&
        active.tileId === undefined,
      )
    : !active;
  if (
    !d ||
    !warrensBossObjectiveMatches(state, boss) ||
    !activeValid ||
    !room ||
    (boss.room !== "room:warrens:11" && !room.reviewedEffect?.runtimeReady) ||
    !tile?.geometryVerified ||
    tile.deployment.printReview !== "verified" ||
    tile.unresolvedMarkers.length ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.decision) ||
    d.decision < 0 ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((hero) => hero.id)).size !== 4 ||
    new Set(d.heroes.map((hero) => hero.stance)).size !== 4
  )
    return refuse("Warrens Boss 需要匹配的迫近威胁、正式目标房、核准板块与四名英雄");

  const heroes = buildBossHeroEntities(state, refuse, tile.deployment.heroes, boss.label);
  if (!Array.isArray(heroes)) return heroes;
  const monsters = boss.buildCatalog();
  const card = monsters.find((entry) => entry.id === boss.card);
  if (!card || card.dodge === undefined || card.verification.unverified)
    return refuse(`${boss.label} 需要核准的战斗卡`);
  const stance = boss.stance;
  try {
    const { battle } = createBattleState(state.seed, {
      roomName: tile.name,
      entities: [
        ...heroes,
        {
          id: boss.entity,
          side: "monster",
          hero: null,
          monsterCardId: card.id,
          life: card.life,
          dodge: card.dodge,
          stance,
          stanceSlots: boss.stanceSlots,
          areaId: tile.deployment.monsters[stance],
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          shuffleResist: monsterShuffleResist(card),
          bleed: [],
          blight: [],
        },
      ],
      areas: warrensRoomTileBattleAreas(tile, { warrensMechanics: true }),
      monsterStanceAreas: tile.deployment.monsters,
      warrensMechanics: true,
      heroStats: d.battleCatalog!.heroStats,
      skills: d.battleCatalog!.skills,
      monsters,
      light: d.explorationSetup!.light,
      provisions: d.explorationSetup!.provisions,
      resolveCards: d.resolveCards,
      ...(d.conditions ? { conditions: d.conditions } : {}),
      ...(d.trinkets ? { trinkets: d.trinkets } : {}),
      lootAreas: tile.deployment.lootAreas,
      lootPool: { ...(d.lootPool ?? createLootState()), gold: d.gold },
      provisionWindows: true,
    });
    const message =
      boss.room === BARRICADES.roomId
        ? `${boss.label} 已部署，等待开战洗入先攻`
        : boss.room === "room:warrens:11"
          ? `${boss.label} 已部署，等待开战布置其余部位和先攻`
          : `${boss.label} 已部署，等待开战布置 Wilbur 和先攻`;
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          phase: "inBattle",
          roomCards: {
            ...d.roomCards!,
            active: {
              roomId: d.position,
              cardId: room.id,
              tileId: tile.id,
              blockedReason: message,
            },
          },
        },
        battle: {
          ...battle!,
          rngCursor: d.cursor,
          choiceCursor: d.decision,
          resolveDecks: d.resolveDecks,
        },
      },
      events: [{ type: "dungeonUpdated", message }],
    };
  } catch (error) {
    return refuse(error instanceof Error ? error.message : String(error));
  }
}

/** 两步流第二步：与 Cove / Weald / Ruins 一致的专属 Boss 部署命令入口。 */
export function deployWarrensBoss(state: GameState, family: WarrensBossIdentity): ApplyResult {
  const d = state.dungeon;
  const boss = bosses().find(
    (entry) => entry.family === family && entry.level === d?.campaignLevel,
  );
  if (!boss) return rejectBattleCommand(state, "Warrens Boss 部署需要有效战役等级");
  return deployWarrensBossBattle(state, boss, true);
}

/** 一步流兼容入口：专属目标房直接部署主怪物，开战钩子补上其余部位或 Wilbur（保留旧档严格回放）。 */
export function deployWarrensBossObjectiveRoom(state: GameState): ApplyResult {
  const d = state.dungeon;
  const boss = bosses().find((entry) => entry.script === d?.activeBossThreatScriptId);
  if (!boss)
    return rejectBattleCommand(
      state,
      "Warrens Boss 需要匹配的迫近威胁、正式目标房、核准板块与四名英雄",
    );
  return deployWarrensBossBattle(state, boss, false);
}

export function finishActiveWarrensBossBattle(state: GameState): ApplyResult | undefined {
  const d = state.dungeon;
  const boss = bosses().find((entry) => entry.script === d?.activeBossThreatScriptId);
  if (
    d?.bossExpeditionRegion !== "warrens" ||
    !boss ||
    d.roomCards?.active?.cardId !== boss.room ||
    d.roomCards.active.tileId !== boss.tile
  )
    return undefined;
  return finishDeployedBossBattle(state, boss, boss.level);
}
