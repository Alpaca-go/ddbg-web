import { foulArsenalQuest } from "../../../../data/src/warrens/quests/p013-foul-arsenal";
import { rejectBattleCommand, type BattleState } from "../../shared/battle/battle";
import { battleHeroCardHolders } from "../../shared/battle/battle-hero-card-holders";
import { readHeroPassiveDefence } from "../../shared/battle/battle-skill-status";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { gainDisease, replaceConditionQuirk } from "../../shared/core/conditions";
import { warrensLevelThreeQuestActive } from "./higher-lair";

export function settleFoulArsenalInfections(before: GameState, result: ApplyResult): ApplyResult {
  const d = result.state.dungeon;
  const battle = result.state.battle;
  if (
    !battle ||
    !before.battle ||
    !d ||
    !warrensLevelThreeQuestActive(d, foulArsenalQuest.id) ||
    d.roomCards?.active?.cardId !== foulArsenalQuest.setAsideRoomCardId ||
    !d.rooms.some(({ id, kind }) => id === d.position && kind === "objective") ||
    result.events.some(({ type }) => type === "commandRefused")
  )
    return result;

  const queued = [
    ...(battle.foulArsenalInfections ?? []),
    ...result.events.flatMap((event) =>
      event.type === "heroHealthResolved" &&
      event.resolution.enteredDeathDoor &&
      before.battle!.entities.some(
        ({ id, side, wounds, life }) =>
          id === event.entityId && side === "hero" && life !== undefined && wounds < life,
      )
        ? [event.entityId]
        : [],
    ),
  ];
  if (!queued.length) return result;
  let next: BattleState = { ...battle, foulArsenalInfections: queued };
  const events = [...result.events];
  while (!next.pending && queued.length) {
    const id = queued.shift()!;
    const hero = next.entities.find((entity) => entity.id === id && !entity.dead);
    if (!hero) continue;
    const defence = readHeroPassiveDefence(next, hero);
    if (!next.conditions || !defence)
      return rejectBattleCommand(before, "Foul Arsenal 需要疾病牌堆和核准的免疫栏");
    if (defence.diseaseImmune) {
      events.push({
        type: "passiveTriggered",
        entityId: id,
        trigger: "diseaseImmunity",
        message: "Foul Arsenal：免疫疾病",
      });
      continue;
    }
    const acquired = gainDisease(
      next.conditions,
      battleHeroCardHolders(next),
      id,
      before.seed,
      next.rngCursor,
      next,
    );
    if (acquired.status === "refused") return rejectBattleCommand(before, acquired.reason);
    next = {
      ...next,
      conditions: acquired.pool,
      rngCursor: acquired.cursor,
      entities: next.entities.map((entry) => ({
        ...entry,
        ...acquired.heroes.find((h) => h.id === entry.id),
      })),
    };
    events.push({
      type: "diseaseAcquired",
      entityId: id,
      diseaseId: acquired.diseaseId,
      ...(acquired.quirkId ? { quirkId: acquired.quirkId } : {}),
      message: "Foul Arsenal：进入死门，获得疾病",
    });
    if (acquired.replaceOptions?.length) {
      const choice = {
        id: `foul-arsenal-quirk:${next.choiceCursor}:${id}`,
        actorId: id,
        prompt: "Foul Arsenal：选择被替换的正面怪癖",
        options: acquired.replaceOptions.map((cardId) => ({
          id: cardId,
          label: acquired.pool.quirks.find((card) => card.id === cardId)!.name,
        })),
      };
      next = {
        ...next,
        choiceCursor: next.choiceCursor + 1,
        pending: { type: "foulArsenalQuirk", choice },
      };
    }
  }
  const { foulArsenalInfections: _infections, ...cleared } = next;
  void _infections;
  return {
    state: { ...result.state, battle: queued.length ? next : cleared },
    events,
    ...(next.pending ? { pendingChoice: next.pending.choice } : {}),
  };
}

export function chooseFoulArsenalQuirk(state: GameState, optionId: string): ApplyResult {
  const battle = state.battle!;
  if (!battle.conditions) return rejectBattleCommand(state, "缺少 Foul Arsenal 疾病 / 怪癖池");
  const applied = replaceConditionQuirk(battle.conditions, battleHeroCardHolders(battle), optionId);
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        pending: null,
        conditions: applied.pool,
        entities: battle.entities.map((entry) => ({
          ...entry,
          ...applied.heroes.find((hero) => hero.id === entry.id),
        })),
      },
    },
    events: [{ type: "dungeonUpdated", message: "Foul Arsenal：已替换怪癖" }],
  };
}
