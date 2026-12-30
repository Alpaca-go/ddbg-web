import { currentHamletHero, type GameState, type CampaignJournal } from "@ddbg/engine";
import { seatOwner, type TablePlayers } from "../shared/table-players";
import { partyName } from "../shared/hero-name";

export function responsibleHero(game: GameState) {
  const d = game.dungeon,
    b = game.battle;
  const urgent =
    game.trinketChoice?.choice ?? d?.deathTrinketChoice ?? d?.replacementPreparation?.choice;
  if (urgent) return urgent.actorId;
  if (b?.pending) return b.pending.choice.actorId;
  if (d?.pending) {
    const { id, actorId, options } = d.pending;
    if (actorId) return actorId;
    const unresolved = d.exploration?.rolls?.filter((roll) => !roll.resolved);
    if (id.startsWith("dungeon-hazard:"))
      return unresolved?.find((roll) => id.endsWith(":" + roll.id))?.heroId;
    if (id.startsWith("dungeon-die:"))
      return unresolved?.find((roll) => options.some((option) => option.id === roll.id))?.heroId;
    return;
  }
  if (b) {
    const turn = b.encounter?.turn;
    if (!b.shuffleIntents.length && turn?.type === "hero") return turn.actorId;
    return;
  }
  if (d?.hamlet?.phase === "heroActions") return currentHamletHero(game)?.id;
  return;
}

export function partySeats(game: GameState, journal: CampaignJournal) {
  return journal.seats ?? game.dungeon?.heroes.map((hero) => hero.id) ?? [];
}

export function handoff(game: GameState, journal: CampaignJournal, table: TablePlayers) {
  if (table.names.length <= 1) return;
  const ids = partySeats(game, journal);
  const id = responsibleHero(game);
  const actor = id && ids.includes(id) ? id : undefined;
  const owners = new Map(ids.map((id, i) => [id, seatOwner(table, i)]));
  const name = actor && owners.get(actor);
  return {
    owners,
    seats: ids,
    actor,
    text:
      name && actor
        ? name + " · " + partyName(game, actor)
        : game.battle?.pending?.type === "turnStartProvision"
          ? "全队 · 补给"
          : "全队协商",
  };
}
