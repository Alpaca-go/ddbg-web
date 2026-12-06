import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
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

function killedCoveMonsterCasualtyIds(
  battle: NonNullable<GameState["battle"]>,
  casualtyIds: readonly string[],
): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const id of casualtyIds) {
    if (seen.has(id)) continue;
    const entity = battle.entities.find((e) => e.id === id);
    if (entity?.side !== "monster" || !entity.monsterCardId?.includes(":cove:")) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

/** quest Cove Unclean Waters：每次击杀 Cove 怪各结算一次腐蚀；hash 分键见 coveUncleanWaters。 */
export function applyCoveUncleanWatersHeroKills(
  result: ApplyResult,
  killerId: string,
  casualtyIds: readonly string[],
): ApplyResult {
  const rule = readUncleanRule(result.state.dungeon ?? {});
  if (!rule || !result.state.battle || casualtyIds.length === 0) return result;
  const kills = killedCoveMonsterCasualtyIds(result.state.battle, casualtyIds);
  if (!kills.length) return result;
  const killer = result.state.battle.entities.find((e) => e.id === killerId && e.side === "hero");
  if (!killer || killer.dead) return result;
  const b = result.state.battle;
  const resolutions = kills.map((casualtyId, index) => ({
    ...fixedDamageResolution(killer, `quest:cove:unclean:${casualtyId}:${index}`),
    targetStatusEffects: Array.from({ length: rule.stacks }, () => ({
      kind: "blight" as const,
      amount: 1,
      duration: rule.turns,
    })),
  }));
  const statuses = applyBattleSkillStatuses(
    b,
    b.entities,
    killerId,
    resolutions,
    result.state.seed,
    b.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(result.state, statuses.reason);
  const killEvents = kills.map((_, index) => ({
    type: "dungeonUpdated" as const,
    message: `Unclean Waters（${rule.iconHash}）：击杀 Cove 怪 ${index + 1}/${kills.length}，腐蚀 ${rule.stacks}/${rule.turns}t`,
  }));
  return {
    state: {
      ...result.state,
      battle: { ...b, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [...result.events, ...statuses.events, ...killEvents],
  };
}
