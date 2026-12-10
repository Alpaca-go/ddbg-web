import rooms from "../../../../../data/normalized/extension/warrens/boss_rooms.json";
import tiles from "../../../../../data/normalized/extension/warrens/room_tile_geometry.json";
import { warrensBossRoomFileSchema } from "../../../../../data/src/warrens/rooms/room";
import { warrensRoomTileGeometryFileSchema } from "../../../../../data/src/warrens/tiles/room-tile-geometry";
import { finishDeployedBossBattle } from "../../../core/bosses/boss-finish";
import { buildBossHeroEntities } from "../../../core/bosses/hero-deploy";
import {
  FACE_THE_THREAT_QUEST_ID,
  resolveBossScriptIdForQuest,
} from "../../../core/bosses/quest-bridge";
import { createBattleState, rejectBattleCommand } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { ensureCampaignBossScriptsRegistered } from "../../../shared/core/registry";
import { sameJsonValue } from "../../../shared/core/stable-json";
import { isCampaignExpeditionMode } from "../../../shared/hamlet/campaign-expedition-mode";
import { createLootState } from "../../../shared/trinkets/loot";
import { warrensPackSelected, warrensRoomTileBattleAreas } from "../../mechanics";
import { buildFleshICombatCatalog } from "./flesh-i-catalog";
import {
  FLESH_I_COMBAT_MONSTER_CARD_ID,
  FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
  FLESH_I_SCRIPT_ID,
  fleshIBossScript,
  fleshOneBodyPartStance,
} from "./flesh-i";

const boss = {
  script: FLESH_I_SCRIPT_ID,
  card: FLESH_I_COMBAT_MONSTER_CARD_ID,
  description: FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
  room: "room:warrens:11",
  tile: "room_tile:warrens:11",
  entity: "flesh:head",
  label: "The Flesh I",
} as const;

const room = warrensBossRoomFileSchema.parse(rooms).cards.find((entry) => entry.id === boss.room);
const tile = warrensRoomTileGeometryFileSchema
  .parse(tiles)
  .tiles.find(
    (entry) => entry.id === boss.tile && entry.roomId === boss.room && entry.boss === true,
  );

/** 专属目标房部署 Head，开始战斗时 One Body 按板块补上其余部位。 */
export function deployFleshIObjectiveRoom(state: GameState): ApplyResult {
  const d = state.dungeon;
  const plan = d?.faceTheThreatEmbarkPlan;
  const objective = d?.rooms.find((entry) => entry.id === d.position);
  const refuse = (message: string) => rejectBattleCommand(state, message);
  ensureCampaignBossScriptsRegistered(d?.contentPacks);
  if (
    !d ||
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    !isCampaignExpeditionMode(d.mode) ||
    !warrensPackSelected(d.contentPacks) ||
    !d.bossLocationSources ||
    !d.locationBossThreats ||
    d.bossExpeditionRegion !== "warrens" ||
    d.campaignLevel !== 1 ||
    d.explorationSetup?.dungeonLevel !== 1 ||
    d.activeBossThreatScriptId !== boss.script ||
    d.imminentThreatDescriptionCardId !== boss.description ||
    d.questDistribution?.questId !== FACE_THE_THREAT_QUEST_ID ||
    resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, d) !== boss.script ||
    plan?.questId !== FACE_THE_THREAT_QUEST_ID ||
    plan.roomPlacement !== "edgeRooms" ||
    plan.resolvedScriptId !== boss.script ||
    !sameJsonValue(plan.combatEntry, fleshIBossScript.combatEntry) ||
    objective?.kind !== "objective" ||
    !objective.revealed ||
    objective.cleared ||
    d.mustLeaveRoomId === d.position ||
    !d.roomCards ||
    d.roomCards.active ||
    d.monsterPool?.active ||
    !d.battleCatalog ||
    !room ||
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
    return refuse("The Flesh I 需要匹配的迫近威胁、正式目标房、核准板块与四名英雄");

  const heroes = buildBossHeroEntities(state, refuse, tile.deployment.heroes, boss.label);
  if (!Array.isArray(heroes)) return heroes;
  const monsters = buildFleshICombatCatalog();
  const head = monsters.find((card) => card.id === boss.card);
  if (!head || head.dodge === undefined || head.verification.unverified)
    return refuse("The Flesh I 需要核准的 Head 战斗卡");
  const stance = fleshOneBodyPartStance("head");
  try {
    const { battle } = createBattleState(state.seed, {
      roomName: tile.name,
      entities: [
        ...heroes,
        {
          id: boss.entity,
          side: "monster",
          hero: null,
          monsterCardId: head.id,
          life: head.life,
          dodge: head.dodge,
          stance,
          stanceSlots: 1,
          areaId: tile.deployment.monsters[stance],
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
        },
      ],
      areas: warrensRoomTileBattleAreas(tile, { warrensMechanics: true }),
      monsterStanceAreas: tile.deployment.monsters,
      warrensMechanics: true,
      heroStats: d.battleCatalog.heroStats,
      skills: d.battleCatalog.skills,
      monsters,
      light: d.explorationSetup.light,
      provisions: d.explorationSetup.provisions,
      resolveCards: d.resolveCards,
      ...(d.conditions ? { conditions: d.conditions } : {}),
      ...(d.trinkets ? { trinkets: d.trinkets } : {}),
      lootAreas: tile.deployment.lootAreas,
      lootPool: { ...(d.lootPool ?? createLootState()), gold: d.gold },
      provisionWindows: true,
    });
    const message = "The Flesh I 已部署，等待开战布置其余部位和先攻";
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          phase: "inBattle",
          roomCards: {
            ...d.roomCards,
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

export function finishActiveFleshIBattle(state: GameState): ApplyResult | undefined {
  const d = state.dungeon;
  if (
    d?.bossExpeditionRegion !== "warrens" ||
    d.activeBossThreatScriptId !== boss.script ||
    d.roomCards?.active?.cardId !== boss.room ||
    d.roomCards.active.tileId !== boss.tile
  )
    return undefined;
  return finishDeployedBossBattle(state, boss, 1);
}
