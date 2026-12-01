import { readBasicQuest } from "../../../../data/src/core/quests/basic-quests";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { covePackSelected } from "../mechanics";

function readUncleanRule(d: { readonly contentPacks?: readonly string[]; readonly questDistribution?: { readonly questId: string } }) {
  if (!covePackSelected(d.contentPacks)) return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("coveUncleanWaters" in quest)) return undefined;
  return quest.coveUncleanWaters;
}

/** 击杀带 Cove 标签的怪物后施加腐蚀；hash 分键见 coveUncleanWaters。 */
export function applyCoveUncleanWatersKill(
  result: ApplyResult,
  killedMonsterCardIds: readonly string[],
): ApplyResult {
  const rule = readUncleanRule(result.state.dungeon ?? {});
  if (!rule || !result.state.battle || killedMonsterCardIds.length === 0) return result;
  const killers = result.state.battle.entities.filter(
    (e) => e.side === "hero" && !e.dead,
  );
  if (!killers.length) return result;
  const killedCove = killedMonsterCardIds.some((id) => id.includes(":cove:"));
  if (!killedCove) return result;
  const key = `Unclean Waters（${rule.iconHash}）：击杀 Cove 怪，腐蚀 ${rule.stacks}/${rule.turns}t`;
  if (result.events.some((e) => e.type === "dungeonUpdated" && e.message === key)) return result;
  const b = result.state.battle;
  const resolutions = killers.map((e) => ({
    ...fixedDamageResolution(e, "quest:cove:unclean"),
    targetStatusEffects: Array.from({ length: rule.stacks }, () => ({
      kind: "blight" as const,
      amount: rule.stacks,
      duration: rule.turns,
    })),
  }));
  const statuses = applyBattleSkillStatuses(
    b,
    b.entities,
    "",
    resolutions,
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