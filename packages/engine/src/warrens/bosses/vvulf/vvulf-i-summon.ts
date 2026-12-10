import {
  canVvulfSummonBrigand,
  vvulfIContent,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import { BARRICADES } from "../../../../../data/src/warrens/rooms/brigand-vvulf-room";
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
import { recordMonsterSkill } from "../../../shared/dungeon/encounter";

const GET_THEM = "Get Them!";

export function vvulfIRoomActive(state: GameState): boolean {
  const dungeon = state.dungeon;
  return (
    dungeon?.bossExpeditionRegion === "warrens" &&
    dungeon.campaignLevel === 1 &&
    dungeon.roomCards?.active?.cardId === BARRICADES.roomId &&
    dungeon.roomCards.active.tileId === BARRICADES.tileId
  );
}

export function summonVvulfIBrigand(
  state: GameState,
  cardId: string,
  options: Rulebook31SummonOptions,
): ApplyResult {
  if (!canVvulfSummonBrigand(cardId, vvulfIContent.faces[0].level)) {
    return { state, events: [...(options.chainEvents ?? [])] };
  }
  return summonMonsterRulebook31(state, cardId, options);
}

export function applyVvulfIGetThemSummon(result: ApplyResult, targetAreaId: string): ApplyResult {
  const { state } = result;
  const battle = state.battle!;
  const { fusilierCardId } = vvulfIContent.abilities.getThem;
  if (!battle.areas.some(({ id }) => id === targetAreaId))
    return rejectBattleCommand(state, "Get Them! 缺少选中的目标区域");

  const summoned = summonVvulfIBrigand(state, fusilierCardId, {
    entityId: `vvulf:fusilier:${battle.entities.length}`,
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

export function continueVvulfIGetThem(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
): ApplyResult | null {
  if (!vvulfIRoomActive(result.state) || resolved.skillSlot !== 1 || resolved.vvulfGetThemSettled)
    return null;
  const battle = result.state.battle!;
  const actor = battle.entities.find(({ id }) => id === resolved.actorId);
  if (actor?.monsterCardId !== vvulfIContent.faces[0].rawId) return null;
  if (actor.dead) return null;
  const areaId = battle.entities.find(({ id }) => id === resolved.resolution.targetId)?.areaId;
  if (!areaId) return rejectBattleCommand(result.state, "Get Them! 缺少选中的目标区域");
  const summoned = applyVvulfIGetThemSummon(result, areaId);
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
