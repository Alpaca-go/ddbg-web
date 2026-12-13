import { rejectBattleCommand } from "../../shared/battle/battle";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../shared/battle/battle-health";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { passiveDamageWounds } from "../../shared/core/passive";
import { readCompletedWarrensOrdinaryRule } from "./room-active-effect";
import { applyBlightToEntity } from "./room-effect-helpers";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function readPutridSewerageEntryRule(dungeon: GameState["dungeon"]) {
  return (
    readWarrensStygianRule(dungeon, "putridSewerage") ??
    readCompletedWarrensOrdinaryRule(dungeon, "putridSewerage")
  );
}

export function applyPutridSewerage(
  result: ApplyResult,
  entityId: string,
  rule: NonNullable<ReturnType<typeof readPutridSewerageEntryRule>>,
): ApplyResult {
  const { state, events } = result;
  const battle = state.battle!;
  const hero = battle.entities.find((e) => e.id === entityId);
  if (hero?.side !== "hero" || hero.dead) return result;
  const level = state.dungeon?.explorationSetup?.dungeonLevel;
  if ("enterDamagePerLevel" in rule && !level)
    return rejectBattleCommand(state, "Putrid Sewerage 需要地牢等级");
  const damage =
    "enterDamagePerLevel" in rule ? rule.enterDamagePerLevel * level! : rule.enterDamage;
  const health = applySkillHealth(
    battle,
    battle.entities,
    {
      resolution: fixedDamageResolution(hero, "area:warrensPutridSewerage"),
      healthEffects: [
        {
          entityId,
          side: "hero",
          source: "attack",
          effect: {
            type: "wounds",
            amounts: [damage, ...passiveDamageWounds(hero)],
          },
        },
      ],
    },
    state.seed,
    battle.rngCursor,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  return applyBlightToEntity(
    { ...state, battle: { ...battle, entities: health.entities, rngCursor: health.rngCursor } },
    entityId,
    rule.enterBlightStacks,
    rule.enterBlightDuration,
    "warrensPutridSewerage",
    [...events, ...health.events],
  );
}
