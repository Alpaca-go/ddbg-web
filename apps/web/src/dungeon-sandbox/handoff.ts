import { currentHamletHero, type GameState, type CampaignJournal } from "@ddbg/engine";
import { dungeonChoiceActor } from "../shared/dungeon-choice-actor";
import { seatOwner, type TablePlayers } from "../shared/table-players";
import { partyName, heroName } from "../shared/hero-name";

export function responsibleHero(game: GameState) {
  const d = game.dungeon,
    b = game.battle;
  const urgent =
    game.trinketChoice?.choice ?? d?.deathTrinketChoice ?? d?.replacementPreparation?.choice;
  if (urgent) return urgent.actorId;
  if (b?.pending) return b.pending.choice.actorId;
  if (d?.pending) return dungeonChoiceActor(d);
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

export function handoff(
  game: GameState,
  journal: CampaignJournal,
  table: TablePlayers,
  reviewingHero?: string,
) {
  if (table.names.length <= 1) return;
  const ids = partySeats(game, journal);
  const id = reviewingHero ?? responsibleHero(game);
  const actor = id && ids.includes(id) ? id : undefined;
  const owners = new Map(ids.map((id, i) => [id, seatOwner(table, i)]));
  const name = actor && owners.get(actor);
  const draft = game.dungeon?.replacementPreparation;
  const incoming =
    draft?.hero &&
    game.dungeon?.battleCatalog?.heroStats.find((h) => h.id === draft.hero?.heroStatId);
  return {
    owners,
    seats: ids,
    actor,
    owner: name,
    text:
      name && actor
        ? name +
          " · " +
          partyName(game, actor) +
          (incoming && draft?.deadHeroId === actor ? " → " + heroName(incoming.name) : "")
        : game.battle?.pending?.type === "turnStartProvision"
          ? "全队 · 补给"
          : "全队协商",
  };
}
