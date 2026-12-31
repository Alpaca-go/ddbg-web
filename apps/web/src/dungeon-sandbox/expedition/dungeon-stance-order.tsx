import { useState } from "react";
import { useDungeonStore } from "../store";
import { partySeats } from "../handoff";
import { HeroPortrait } from "../../card-art/hero-portrait";
import type { FormalHeroName } from "@ddbg/engine";
import { partyName } from "../../shared/hero-name";
import { canSetDungeonStances, canSetHamletStances, DUNGEON_HERO_STANCES } from "@ddbg/engine";
import type { Command, GameState } from "@ddbg/engine";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";

const labels = ["进攻", "防御", "远程", "支援"];
export function DungeonStanceOrder({
  game,
  dispatch,
}: {
  game: GameState;
  dispatch: (command: Command) => void;
}) {
  const [origin, select] = useState<{ game: GameState; index: number }>();
  const first = origin?.game === game ? origin.index : undefined;
  const d = game.dungeon;
  const seats = partySeats(
    game,
    useDungeonStore((s) => s.journal),
  );
  if (
    !d ||
    d.phase === "exited" ||
    (!!d.hamletReturn && d.hamletReturn.phase !== "complete") ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.stance)).size !== 4 ||
    d.heroes.some((h) => !DUNGEON_HERO_STANCES.includes(h.stance!))
  )
    return null;
  const heroes = [...d.heroes].sort(
    (a, b) => DUNGEON_HERO_STANCES.indexOf(a.stance!) - DUNGEON_HERO_STANCES.indexOf(b.stance!),
  );
  const village = d.phase === "inHamlet",
    prefix = village ? "hamlet" : "dungeon";
  const move = (index: number, target: number) => {
    const heroIds = heroes.map((h) => h.id);
    [heroIds[index], heroIds[target]] = [heroIds[target]!, heroIds[index]!];
    dispatch({ type: village ? "setHamletStances" : "setDungeonStances", heroIds });
  };
  return (
    <fieldset
      className="stance-order"
      data-compact={!village}
      disabled={!(village ? canSetHamletStances(game) : canSetDungeonStances(game))}
    >
      <legend>{village ? "村庄姿态" : "探索姿态"}</legend>
      <p>{village ? "可免费换位 · 依次点选两人互换姿态。" : "掷骰前可免费换位。"}</p>
      <ol data-testid={`${prefix}-stance-order`}>
        {heroes.map((hero, i) => {
          const name =
            d.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId)?.name ?? hero.id;
          return (
            <li key={hero.id} data-testid={`${prefix}-stance-${DUNGEON_HERO_STANCES[i]}`}>
              <span className="dungeon-stance-order__card">
                {!village && hero.heroStatId && name !== hero.id ? (
                  <HeroPortrait name={name as FormalHeroName} />
                ) : (
                  <HeroStatCardFace
                    {...(hero.heroStatId ? { heroStatId: hero.heroStatId } : {})}
                    label={name}
                    size="sm"
                    testId={`${prefix}-stance-stat-${hero.id}`}
                  />
                )}
              </span>
              <button
                type="button"
                className="swap-stance"
                aria-pressed={first === i}
                onClick={() => {
                  if (first === undefined) select({ game, index: i });
                  else {
                    select(undefined);
                    if (first !== i) move(first, i);
                  }
                }}
              >
                {labels[i]} · {partyName(game, hero.id)}{" "}
                <small>席 {seats.indexOf(hero.id) + 1}</small>
              </button>
              <button aria-label={`${name} 前移`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                前移
              </button>
              <button aria-label={`${name} 后移`} disabled={i === 3} onClick={() => move(i, i + 1)}>
                后移
              </button>
            </li>
          );
        })}
      </ol>
    </fieldset>
  );
}
