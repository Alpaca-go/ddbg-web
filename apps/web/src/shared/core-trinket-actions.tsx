import { heroName } from "./hero-name";
import { coreTrinketFreeActions } from "@ddbg/engine";
import type { GameState, Command } from "@ddbg/engine";
export function CoreTrinketActions({
  game,
  send,
  foldUnavailable = false,
}: {
  readonly game: GameState;
  readonly foldUnavailable?: boolean;
  readonly send: (command: Command) => void;
}) {
  const actions = coreTrinketFreeActions(game);
  const name = (id: string) => {
    const hero = game.battle?.entities.find((e) => e.id === id);
    if (hero?.hero) return hero.hero;
    const h = game.dungeon?.heroes.find((h) => h.id === id);
    return game.dungeon?.battleCatalog?.heroStats.find((s) => s.id === h?.heroStatId)?.name ?? id;
  };
  if (!actions.length) return null;
  const unavailable = (!game.battle || foldUnavailable) && actions.every((a) => !!a.problem);
  const options = (
    <fieldset data-action-group="provisions" data-testid="core-trinket-actions">
      <legend>使用饰品</legend>
      {actions.map((a) => (
        <button
          key={a.cardId}
          disabled={!!a.problem}
          title={a.problem ?? undefined}
          onClick={() => send({ type: "useCoreTrinket", actorId: a.actorId, cardId: a.cardId })}
        >
          {heroName(name(a.actorId))} · {a.label}
          {unavailable && a.problem && <small> · {a.problem}</small>}
        </button>
      ))}
    </fieldset>
  );
  return unavailable ? (
    <details className="trinkets-unavailable">
      <summary>饰品 · 当前不可用（{actions.length}）</summary>
      {options}
    </details>
  ) : (
    options
  );
}
