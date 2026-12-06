import { finishDeployedBossBattle } from "../../core/bosses/boss-finish";
import { buildBossHeroEntities } from "../../core/bosses/hero-deploy";
import {
  FACE_THE_THREAT_QUEST_ID,
  resolveBossScriptIdForQuest,
} from "../../core/bosses/quest-bridge";
import { ensureCampaignBossScriptsRegistered } from "../../shared/core/registry";
import { getBossScript } from "../../core/bosses/registry";
import { createBattleState, rejectBattleCommand } from "../../shared/battle/battle";
import { monsterShuffleResist } from "../../shared/core/monster-defence";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { isCampaignExpeditionMode } from "../../shared/hamlet/campaign-expedition-mode";
import { createLootState } from "../../shared/trinkets/loot";
import { covePackSelected, coveRoomTileBattleAreas } from "../mechanics";
import {
  buildCoveEmbarkMonsterCatalog,
  buildCoveHigherEmbarkMonsterCatalog,
} from "../monsters/embark-monster-catalog";
import { COVE_BOSS_ROOM_CARDS } from "../rooms/room-catalog";
import { COVE_ROOM_TILE_GEOMETRIES } from "../tiles/room-tile-catalog";
import { COVE_SIREN_I_CONTENT } from "./siren/siren-i-content";
import { COVE_SIREN_HIGHER_CONTENT } from "./siren/siren-higher-content";
import { projectSirenCombatFace } from "./siren/siren-i-projection";

import { COVE_SHAMBLER_I_CONTENT } from "./shambler/shambler-i-content";
import { COVE_SHAMBLER_HIGHER_CONTENT } from "./shambler/shambler-higher-content";
import { projectShamblerCombatFace } from "./shambler/shambler-i-projection";
import {
  assertShamblerAltarGeometry,
  COVE_SHAMBLER_ROOM_TILE_ID,
} from "./shambler/shambler-altar-geometry";

import { COVE_DROWNED_CREW_I_CONTENT } from "./drowned-crew/drowned-crew-i-content";
import { COVE_DROWNED_CREW_HIGHER_CONTENT } from "./drowned-crew/drowned-crew-higher-content";
import { projectDrownedCrewCombatFace } from "./drowned-crew/drowned-crew-i-projection";

type CoveBoss = "siren" | "shambler" | "drowned-crew";

function coveBossDeployment(family: CoveBoss, level: number | undefined) {
  if (level !== 1 && level !== 2 && level !== 3) return undefined;
  if (family === "shambler") {
    const content =
      level === 1 ? COVE_SHAMBLER_I_CONTENT : COVE_SHAMBLER_HIGHER_CONTENT.cards[level - 2]!;
    const [face, tentacle] = content.faces;
    return {
      level,
      face,
      script: `boss:cove:shambler:${level}`,
      card: face.rawId,
      description: content.abilities.descriptionCardId,
      room: COVE_SHAMBLER_I_CONTENT.roomId,
      tile: COVE_SHAMBLER_ROOM_TILE_ID,
      entity: `boss:shambler:${level}`,
      label: `Shambler ${["I", "II", "III"][level - 1]}`,
      ruling: "R30 / R38",
      project: () => [projectShamblerCombatFace(face), projectShamblerCombatFace(tentacle)],
    } as const;
  }

  if (family === "drowned-crew") {
    const content =
      level === 1
        ? COVE_DROWNED_CREW_I_CONTENT
        : COVE_DROWNED_CREW_HIGHER_CONTENT.cards[level - 2]!;
    const [face, anchorman] = content.faces;
    return {
      level,
      face,
      script: `boss:cove:drowned-crew:${level}`,
      card: face.rawId,
      description: content.abilities.descriptionCardId,
      room: COVE_DROWNED_CREW_I_CONTENT.roomId,
      tile: "room_tile:cove:12",
      entity: `boss:drowned-crew:${level}`,
      label: `Drowned Crew ${["I", "II", "III"][level - 1]}`,
      ruling: "R30 / R38",
      project: () => [projectDrownedCrewCombatFace(face), projectDrownedCrewCombatFace(anchorman)],
    } as const;
  }

  const content = level === 1 ? COVE_SIREN_I_CONTENT : COVE_SIREN_HIGHER_CONTENT.cards[level - 2]!;
  const face = content.faces[0];
  return {
    level,
    face,
    script: `boss:cove:siren:${level}`,
    card: face.rawId,
    description: content.abilities.descriptionCardId,
    room: COVE_SIREN_I_CONTENT.roomId,
    tile: "room_tile:cove:10",
    entity: `boss:siren:${level}`,
    label: `Siren ${level === 1 ? "I" : level === 2 ? "II" : "III"}`,
    ruling: "R30 / R38",
    project: () => {
      const ordinaryMonsters = [
        ...buildCoveEmbarkMonsterCatalog(),
        ...(level === 3 ? buildCoveHigherEmbarkMonsterCatalog(3) : []),
      ];
      const summons = [
        content.abilities.devourSummonCardId,
        content.abilities.pressureCrashSummonCardId,
      ];
      return [
        projectSirenCombatFace(face),
        ...ordinaryMonsters.filter((card) => summons.some((id) => id === card.id)),
      ];
    },
  } as const;
}

function coveBossObjectiveMatches(
  state: GameState,
  boss: NonNullable<ReturnType<typeof coveBossDeployment>>,
): boolean {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    !isCampaignExpeditionMode(d.mode) ||
    !covePackSelected(d.contentPacks) ||
    d.bossExpeditionRegion !== "cove" ||
    !d.bossLocationSources ||
    d.campaignLevel !== boss.level ||
    d.explorationSetup?.dungeonLevel !== boss.level ||
    d.activeBossThreatScriptId !== boss.script ||
    d.imminentThreatDescriptionCardId !== boss.description ||
    d.questDistribution?.questId !== FACE_THE_THREAT_QUEST_ID ||
    d.mustLeaveRoomId === d.position
  )
    return false;
  const room = d.rooms.find((entry) => entry.id === d.position);
  const plan = d.faceTheThreatEmbarkPlan;
  ensureCampaignBossScriptsRegistered(d.contentPacks);
  const script = resolveBossScriptIdForQuest(FACE_THE_THREAT_QUEST_ID, d);
  const entry = script ? getBossScript(script)?.combatEntry : undefined;
  return (
    room?.kind === "objective" &&
    room.revealed &&
    !room.cleared &&
    plan?.questId === FACE_THE_THREAT_QUEST_ID &&
    plan.roomPlacement === "edgeRoomsR30" &&
    script === boss.script &&
    plan.resolvedScriptId === boss.script &&
    entry !== undefined &&
    entry.combatMonsterCardId === boss.card &&
    entry.descriptionAbilityCardId === boss.description &&
    (Object.keys(entry) as (keyof typeof entry)[]).every(
      (key) => entry[key] === plan.combatEntry[key],
    )
  );
}

export function prepareCoveBossObjectiveRoom(state: GameState, family: CoveBoss): ApplyResult {
  const d = state.dungeon;
  const boss = coveBossDeployment(family, d?.campaignLevel);
  const room = COVE_BOSS_ROOM_CARDS.find((entry) => entry.id === boss?.room);
  if (
    !boss ||
    !d?.roomCards ||
    d.roomCards.active ||
    !room ||
    !coveBossObjectiveMatches(state, boss)
  )
    return rejectBattleCommand(state, "需要 Cove 实际迫近威胁及未清目标房（R30）");
  const message = `${room.name} 已绑定实际迫近威胁，保留普通房间牌堆（R30）`;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        roomCards: {
          ...d.roomCards,
          active: { roomId: d.position, cardId: boss.room, blockedReason: message },
        },
      },
    },
    events: [{ type: "dungeonUpdated", message }],
  };
}

export function deployCoveBoss(state: GameState, family: CoveBoss): ApplyResult {
  const d = state.dungeon;
  const boss = coveBossDeployment(family, d?.campaignLevel);
  if (!boss) return rejectBattleCommand(state, "Cove Boss 部署需要有效战役等级（R30）");
  const active = d?.roomCards?.active;
  const tile = COVE_ROOM_TILE_GEOMETRIES.find(
    (entry) => entry.id === boss.tile && entry.roomId === boss.room && entry.boss,
  );
  const refuse = (message: string) => rejectBattleCommand(state, message);
  if (
    !coveBossObjectiveMatches(state, boss) ||
    !d?.battleCatalog ||
    !d.explorationSetup ||
    d.monsterPool?.active ||
    !active ||
    active.cardId !== boss.room ||
    active.roomId !== d.position ||
    active.tileId !== undefined ||
    !tile?.geometryVerified ||
    tile.unresolvedMarkers.length ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.decision) ||
    d.decision < 0 ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((hero) => hero.id)).size !== 4 ||
    new Set(d.heroes.map((hero) => hero.stance)).size !== 4
  )
    return refuse(`${boss.label} 需要已绑定目标房、签署板块、四名英雄和有效出征状态（R30）`);

  const heroes = buildBossHeroEntities(state, refuse, tile.deployment.heroes, boss.label);
  if (!Array.isArray(heroes)) return heroes;
  if (family === "shambler") {
    const geometryHold = assertShamblerAltarGeometry();
    if (geometryHold) return refuse(geometryHold);
  }
  const monsters = boss.project();
  const card = monsters[0]!;
  if (
    card.dodge === undefined ||
    monsters.length !== (family === "siren" ? 3 : 2) ||
    monsters.some((entry) => entry.verification.unverified)
  )
    return refuse(`${boss.label} 缺少核准战斗卡或召唤战斗卡（R-048）`);

  try {
    const battle = createBattleState(state.seed, {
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
          areaId: tile.deployment.monsters.aggressive,
          stance: "aggressive",
          stanceSlots: boss.face.stanceSlots,
          shuffleResist: monsterShuffleResist(card),
          wounds: 0,
          skillIds: [],
          guard: false,
          dead: false,
          bleed: [],
          blight: [],
          ...(card.innateProtection === undefined
            ? {}
            : { innateProtection: card.innateProtection, protection: card.innateProtection }),
        },
      ],
      areas: coveRoomTileBattleAreas(tile, { coveMechanics: true }),
      monsterStanceAreas: tile.deployment.monsters,
      coveMechanics: true,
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
    }).battle!;
    const message = `${boss.label} 已部署，等待开始战斗洗入先攻（R30 / R38）`;
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          phase: "inBattle",
          roomCards: {
            ...d.roomCards!,
            active: { ...active, tileId: tile.id, blockedReason: message },
          },
        },
        battle: {
          ...battle,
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

export function readCoveDeployedCombatEntry(state: GameState, family: CoveBoss) {
  const d = state.dungeon;
  const boss = coveBossDeployment(family, d?.campaignLevel);
  if (
    boss &&
    state.battle &&
    d?.phase === "inBattle" &&
    d.activeBossThreatScriptId === boss.script &&
    d.roomCards?.active?.cardId === boss.room &&
    d.roomCards.active.tileId === boss.tile
  )
    return d.faceTheThreatEmbarkPlan?.combatEntry;
  return undefined;
}

export function finishCoveBossBattle(state: GameState, family: CoveBoss): ApplyResult {
  const boss = coveBossDeployment(family, state.dungeon?.campaignLevel);
  return boss
    ? finishDeployedBossBattle(state, boss, boss.level)
    : rejectBattleCommand(state, "Cove Boss 胜负交接需要有效战役等级（R30）");
}

export function finishActiveCoveBossBattle(state: GameState): ApplyResult | undefined {
  const family = (["siren", "shambler", "drowned-crew"] as const).find((entry) =>
    readCoveDeployedCombatEntry(state, entry),
  );
  return family ? finishCoveBossBattle(state, family) : undefined;
}
