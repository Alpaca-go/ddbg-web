import {
  ANCESTOR_FIRST_FORM,
  ANCESTOR_REFLECTIONS,
} from "../../../../../data/src/core/bosses/ancestor/ancestor";
import type { ApplyResult } from "../../../shared/core/command";
import { IMPERFECT_REFLECTION_MONSTER_CARD_ID } from "./ancestor1-reflections-guard";
import { readFinalFormSequence } from "../final/final-form-sequence";

/** Imperfect Reflection 死亡时，仍存活的第一形态 Ancestor 承受伤口。 */
export function applyAncestor1ImperfectReflectionDeath(
  result: ApplyResult,
  ids: readonly string[],
): { readonly result: ApplyResult; readonly ids: readonly string[] } {
  const sequence = readFinalFormSequence(result.state);
  if (
    !sequence?.current ||
    sequence.current.id !== "ancestor1" ||
    sequence.progress.status !== "fighting"
  )
    return { result, ids };

  const battle = result.state.battle!;
  const killedImperfectCount = battle.entities.filter(
    (entity) =>
      entity.side === "monster" &&
      entity.monsterCardId === IMPERFECT_REFLECTION_MONSTER_CARD_ID &&
      entity.dead &&
      ids.includes(entity.id),
  ).length;
  if (!killedImperfectCount) return { result, ids };

  const ancestor = battle.entities.find(
    (entity) =>
      entity.side === "monster" &&
      entity.monsterCardId === ANCESTOR_FIRST_FORM.cardId &&
      !entity.dead,
  );
  if (!ancestor || ancestor.life === undefined) return { result, ids };

  const damage = ANCESTOR_REFLECTIONS.imperfectDeathWounds * killedImperfectCount;
  const wounds = ancestor.wounds + damage;
  if (!Number.isSafeInteger(wounds)) return { result, ids };
  const updated: typeof ancestor = {
    ...ancestor,
    wounds,
    dead: wounds >= ancestor.life,
  };

  return {
    ids: updated.dead ? [...ids, ancestor.id] : ids,
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...battle,
          entities: battle.entities.map((entity) => (entity.id === ancestor.id ? updated : entity)),
        },
      },
      events: [
        ...result.events,
        {
          type: "dungeonUpdated" as const,
          message: `Reflections：Imperfect Reflection 被消灭，Ancestor 1 承受 ${damage} 伤口`,
          detail: "boss_ability:p034",
        },
      ],
    },
  };
}
