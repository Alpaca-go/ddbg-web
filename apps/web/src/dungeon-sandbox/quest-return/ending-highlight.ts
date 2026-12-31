import { readFinalFormSequence, type GameEvent, type GameState } from "@ddbg/engine";
import { heroSkillTitle } from "../player-event";
import { partyName } from "../../shared/hero-name";

export type EndingHighlight = {
  label: "战役败因" | "致胜一击" | "致胜结算";
  text: string;
};

/** 只把末形态确实造成击败的技能归给英雄。状态、反击等其他死因不借用之前的命中。 */
export function endingHighlight(
  game: GameState,
  events: readonly GameEvent[],
): EndingHighlight | undefined {
  const d = game.dungeon;
  if (d?.campaignFailure === "noWaitingHeroes") {
    const fallen = d.heroes.filter((h) => h.dead);
    const heart = [...events]
      .reverse()
      .find((e) => e.type === "heartAttack" && fallen.some((h) => h.id === e.entityId));
    if (heart?.type === "heartAttack")
      return {
        label: "战役败因",
        text: partyName(game, heart.entityId) + "压力达到 10，心脏病阵亡。驿站已无替补。",
      };
    if (fallen.length)
      return {
        label: "战役败因",
        text: fallen.map((h) => partyName(game, h.id)).join("、") + "阵亡，驿站已无替补。",
      };
  }
  if (!d?.campaignVictory) return;
  const last = readFinalFormSequence(game)?.forms.at(-1);
  if (!last || last.id !== "heartOfDarkness") return;
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]!;
    if (event.type === "turnStarted" || event.type === "roundStarted") break;
    if (event.type === "statusTurnStarted") {
      const target = event.battleLog?.units.find(
        (u) => u.id === event.entityId && u.monsterCardId === last.actor.cardId && u.to === 0,
      );
      const wounds = event.woundAmounts.reduce((sum, value) => sum + value, 0);
      if (
        target?.from &&
        wounds >= target.from &&
        events
          .slice(i + 1)
          .some((e) => e.type === "casualtyRemoved" && e.actorId === event.entityId)
      ) {
        return {
          label: "致胜结算",
          text: `Heart of Darkness 在回合开始时因状态效果受到 ${wounds} 点伤口，生命 ${target.from} → 0。`,
        };
      }
    }
    if (event.type !== "heroSkillResolved" && event.type !== "heroSkillTargetsResolved") continue;
    const rows = event.type === "heroSkillResolved" ? [event.resolution] : event.resolutions;
    for (const row of rows) {
      if (row.status === "refused" || !row.targetDead) continue;
      const target = event.battleLog?.units.find(
        (u) => u.id === row.targetId && u.monsterCardId === last.actor.cardId && u.to === 0,
      );
      if (!target) continue;
      const damage = row.damageDealt === null ? "" : `造成 ${row.damageDealt} 点伤害，`;
      return {
        label: "致胜一击",
        text: `${partyName(game, event.actorId)}用 ${heroSkillTitle(row.skillId)} ${damage}击败 Heart of Darkness。`,
      };
    }
  }
}
