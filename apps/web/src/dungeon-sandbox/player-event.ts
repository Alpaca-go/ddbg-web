import type { GameEvent, GameState } from "@ddbg/engine";
import { battleData } from "virtual:quest-battle-data";
import { battleResultLine } from "../battle/battle-result-line";
import { heroName, partyName, playerText } from "../shared/hero-name";
import { monsterCardName, resolveMonsterSkillName } from "../shared/resolve-monster-skill-display";

/** 用本次操作当时的参战者，避免读档或下一场同号棋子串名。 */
export function playerEvent(game: GameState, event: GameEvent) {
  const log = event.battleLog;
  if (log && "actorId" in event) {
    const name = (id: string) => {
      const unit = log.units.find((u) => u.id === id);
      if (unit?.hero) return heroName(unit.hero);
      if (unit?.monsterCardId) {
        const label = monsterCardName(unit.monsterCardId);
        return (
          (unit.number ? unit.number + " · " : "") + (label === unit.monsterCardId ? "怪物" : label)
        );
      }
      return partyName(game, id);
    };
    const skill = (id: string) => {
      const card = log.units[0]?.monsterCardId;
      if (card && "skillSlot" in event) return resolveMonsterSkillName(card, event.skillSlot);
      return battleData.skills.find((s) => s.id === id)?.name ?? "技能";
    };
    if (event.type === "monsterActionPrepared")
      return name(event.actorId) + " · 选用 " + skill(event.skillId) + " → " + name(event.targetId);
    if (event.type === "monsterSelfSkillResolved")
      return name(event.actorId) + " · " + skill(event.skillId) + " · 对自身生效";
    const result = battleResultLine([event], name, skill);
    if (result) return result;
  }
  const text =
    event.type === "resolveTested"
      ? `${event.entityId} · d10 ${event.roll} · ${event.message}`
      : event.message;
  return playerText(game, text);
}
