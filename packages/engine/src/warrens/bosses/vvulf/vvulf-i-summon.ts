import {
  vvulfIIContent,
  vvulfIIIContent,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import {
  canVvulfSummonBrigand,
  vvulfIContent,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import { BARRICADES } from "../../../../../data/src/warrens/bosses/vvulf/vvulf-room";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import {
  summonMonsterRulebook31,
  type Rulebook31SummonOptions,
} from "../../../shared/battle/battle-monster-summon";
import type {
  ApplyResult,
  GameState,
  MonsterSkillResolvedEvent,
} from "../../../shared/core/command";
import { recordMonsterSkill } from "../../../shared/dungeon/encounter-skills";

const GET_THEM = "Get Them!";

export function readVvulfRoomContent(state: GameState) {
  const dungeon = state.dungeon;
  if (
    dungeon?.bossExpeditionRegion !== "warrens" ||
    dungeon.roomCards?.active?.cardId !== BARRICADES.roomId ||
    dungeon.roomCards.active.tileId !== BARRICADES.tileId
  )
    return undefined;
  if (dungeon.campaignLevel === 1) return vvulfIContent;
  if (dungeon.campaignLevel === 2 && dungeon.warrensVvulfII) return vvulfIIContent;
  if (dungeon.campaignLevel === 3 && dungeon.warrensVvulfIII) return vvulfIIIContent;
  return undefined;
}

export function vvulfSummonEntityId(level: 1 | 2 | 3, entityCount: number): string {
  return `vvulf:${level === 1 ? "fusilier" : level === 2 ? "cutthroat" : "raider"}:${entityCount}`;
}

export function summonVvulfBrigand(
  state: GameState,
  level: 1 | 2 | 3,
  cardId: string,
  options: Rulebook31SummonOptions,
): ApplyResult {
  if (!canVvulfSummonBrigand(cardId, level)) {
    return { state, events: [...(options.chainEvents ?? [])] };
  }
  return summonMonsterRulebook31(state, cardId, options);
}

export function applyVvulfGetThemSummon(
  result: ApplyResult,
  targetAreaId: string,
  level: 1 | 2 | 3,
): ApplyResult {
  const { state } = result;
  const battle = state.battle!;
  const cardId =
    level === 3
      ? vvulfIIIContent.abilities.summonCardId
      : level === 2
        ? vvulfIIContent.abilities.summonCardId
        : vvulfIContent.abilities.getThem.fusilierCardId;
  if (!battle.areas.some(({ id }) => id === targetAreaId))
    return rejectBattleCommand(state, "Get Them! 缺少选中的目标区域");

  const summoned = summonVvulfBrigand(state, level, cardId, {
    entityId: vvulfSummonEntityId(level, battle.entities.length),
    targetAreaId,
    chainCrowding: true,
    withInitiative: true,
    chainEvents: result.events,
    logLabel: GET_THEM,
  });
  if (summoned.events.some(({ type }) => type === "commandRefused")) return summoned;
  const next = summoned.state.battle!;
  const barrelArea = next.vvulfBarrelAreaId;
  return {
    state: barrelArea
      ? summoned.state
      : { ...summoned.state, battle: { ...next, vvulfBarrelAreaId: targetAreaId } },
    events: [
      ...summoned.events,
      {
        type: "dungeonUpdated",
        message: barrelArea
          ? "Get Them!：保留在场的炸药桶"
          : `Get Them!：炸药桶放在 ${targetAreaId}`,
      },
    ],
  };
}

export function continueVvulfGetThem(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
): ApplyResult | null {
  const face = readVvulfRoomContent(result.state)?.faces[0];
  if (!face || resolved.skillSlot !== 1 || resolved.vvulfGetThemSettled) return null;
  const battle = result.state.battle!;
  const actor = battle.entities.find(({ id }) => id === resolved.actorId);
  if (actor?.monsterCardId !== face.rawId) return null;
  if (actor.dead) return null;
  const areaId = battle.entities.find(({ id }) => id === resolved.resolution.targetId)?.areaId;
  if (!areaId) return rejectBattleCommand(result.state, "Get Them! 缺少选中的目标区域");
  const summoned = applyVvulfGetThemSummon(result, areaId, face.level);
  if (summoned.events.some(({ type }) => type === "commandRefused")) return summoned;
  const casualties = summoned.state
    .battle!.entities.filter(
      (entity) => entity.dead && battle.entities.some(({ id, dead }) => id === entity.id && !dead),
    )
    .map(({ id }) => id);
  return recordMonsterSkill(summoned, { ...resolved, vvulfGetThemSettled: true }, [
    ...new Set([...casualtyIds, ...casualties]),
  ]);
}
