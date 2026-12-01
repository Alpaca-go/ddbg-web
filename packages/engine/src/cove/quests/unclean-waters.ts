import { readBasicQuest } from "../../../../data/src/core/quests/basic-quests";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { covePackSelected } from "../mechanics";

function readUncleanRule(d: {
  readonly contentPacks?: readonly string[];
  readonly questDistribution?: { readonly questId: string };
}) {
  if (!covePackSelected(d.contentPacks)) return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("coveUncleanWaters" in quest)) return undefined;
  return quest.coveUncleanWaters;
}

function killedCoveMonsterCardIds(
  battle: NonNullable<GameState["battle"]>,
  casualtyIds: readonly string[],
): string[] {
  const cardIds: string[] = [];
  for (const id of casualtyIds) {
    const entity = battle.entities.find((e) => e.id === id);
    if (entity?.side !== "monster" || !entity.monsterCardId?.includes(":cove:")) continue;
    cardIds.push(entity.monsterCardId);
  }
  return cardIds;
}

/** quest Cove Unclean Waters：英雄击杀 Cove 怪物后，由击杀者承受卡面腐蚀层数；hash 分键见 coveUncleanWaters。 */
export function applyCoveUncleanWatersHeroKills(
  result: ApplyResult,
  killerId: string,
  casualtyIds: readonly string[],
): ApplyResult {
  const rule = readUncleanRule(result.state.dungeon ?? {});
  if (!rule || !result.state.battle || casualtyIds.length === 0) return result;
  const killedCove = killedCoveMonsterCardIds(result.state.battle, casualtyIds);
  if (!killedCove.length) return result;
  const killer = result.state.battle.entities.find((e) => e.id === killerId && e.side === "hero");
  if (!killer || killer.dead) return result;
  const key = `Unclean Waters（${rule.iconHash}）：击杀 Cove 怪，腐蚀 ${rule.stacks}/${rule.turns}t`;
  if (result.events.some((e) => e.type === "dungeonUpdated" && e.message === key)) return result;
  const b = result.state.battle;
  const resolution = {
    ...fixedDamageResolution(killer, "quest:cove:unclean"),
    targetStatusEffects: Array.from({ length: rule.stacks }, () => ({
      kind: "blight" as const,
      amount: 1,
      duration: rule.turns,
    })),
  };
  const statuses = applyBattleSkillStatuses(
    b,
    b.entities,
    killerId,
    [resolution],
    result.state.seed,
    b.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(result.state, statuses.reason);
  return {
    state: {
      ...result.state,
      battle: { ...b, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [...result.events, ...statuses.events, { type: "dungeonUpdated", message: key }],
  };
}