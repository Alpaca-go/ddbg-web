import { fixedDamageResolution } from "../../../shared/battle/battle-fixed-damage";
import {
  rejectBattleCommand,
  skillTargetView,
  type BattleEntity,
} from "../../../shared/battle/battle";
import { applySkillHealth } from "../../../shared/battle/battle-health";
import { applyBattleSkillStatuses } from "../../../shared/battle/battle-skill-status";
import { resolveAttackDamage } from "../../../shared/core/attack-damage";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { passiveDamageWounds } from "../../../shared/core/passive";
import { defenceTrinketReaction } from "../../../shared/trinkets/trinket-reactions";
import { SWINE_PRINCE_I_COMBAT_ABILITY_CARD_ID } from "./swine-prince-i";
import {
  swinePrinceIIContent,
  swinePrinceIIIContent,
} from "../../../../../data/src/warrens/bosses/swine-prince/swine-prince-higher";

/** Swine Prince 能力卡的自动命中伤害。 */
export function resolveSwinePrinceEnragedDestruction(
  state: GameState,
  prince: BattleEntity,
): ApplyResult {
  const battle = state.battle!;
  if (prince.life === undefined)
    return rejectBattleCommand(state, "Enraged Destruction 缺少 Prince 的生命值");
  const higherContent = [swinePrinceIIContent, swinePrinceIIIContent].find(
    ({ faces }) => faces[0].rawId === prince.monsterCardId,
  );
  const abilityId = higherContent?.abilities.combatCardId ?? SWINE_PRINCE_I_COMBAT_ABILITY_CARD_ID;
  const damageAmount = higherContent?.abilities.enragedDamage ?? 6;
  const targets = battle.entities.filter((entity) => entity.side === "hero" && !entity.dead);
  const hits = targets.map((target) => {
    const view = skillTargetView(target, battle);
    const defence = battle.trinketRuntime
      ? defenceTrinketReaction(battle, target.id, null, null, "hit")
      : { halve: false, statuses: [] };
    const damage = resolveAttackDamage(
      view,
      damageAmount,
      false,
      target.protection === true,
      defence.halve,
    );
    return {
      resolution: {
        ...fixedDamageResolution(target, abilityId),
        outcome: "hit" as const,
        effect: "damage" as const,
        printedAmount: damageAmount,
        damageDealt: damage.damageDealt,
        riposteDamage: target.riposte ? Math.ceil(damage.beforeProtection / 2) : 0,
        targetTrinketStatusEffects: defence.statuses,
      },
      health: {
        entityId: target.id,
        side: "hero" as const,
        source: "attack" as const,
        effect: {
          type: "wounds" as const,
          amounts: [
            damage.damageDealt,
            ...(damage.damageDealt > 0 ? passiveDamageWounds(view) : []),
          ],
        },
      },
    };
  });
  if (!hits.length) return { state, events: [] };
  const resolutions = hits.map(({ resolution }) => resolution);
  const reflected = resolutions.reduce((sum, resolution) => sum + resolution.riposteDamage, 0);
  const wounds = prince.wounds + reflected;
  const actorDead = wounds >= prince.life;
  const entities = battle.entities.map((entity) =>
    entity.id === prince.id ? { ...entity, wounds, dead: actorDead } : entity,
  );
  const health = applySkillHealth(
    battle,
    entities,
    { resolution: resolutions[0]!, healthEffects: hits.map(({ health }) => health) },
    state.seed,
    battle.rngCursor,
    prince.id,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  const statuses = applyBattleSkillStatuses(
    battle,
    health.entities,
    prince.id,
    resolutions,
    state.seed,
    health.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        entities: statuses.entities,
        rngCursor: statuses.rngCursor,
        light: statuses.light,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Enraged Destruction：全体英雄承受 ${damageAmount} 点基础伤害`,
      },
      ...health.events,
      ...statuses.events,
    ],
  };
}
