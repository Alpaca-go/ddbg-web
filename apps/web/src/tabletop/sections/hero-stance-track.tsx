import { DUNGEON_HERO_STANCES, type BattleState } from "@ddbg/engine";
import { TokenFace } from "../../battle/battle-insight";
import { heroName } from "../../shared/hero-name";
import { stanceLabelZh } from "../tabletop-stance-label";

export function HeroStanceTrack({
  battle,
  onSelectHero,
}: {
  battle: BattleState;
  onSelectHero: (id: string) => void;
}) {
  const turn = battle.encounter?.turn;
  return (
    <section className="battle-stance-track" aria-label="姿态轨">
      <h3>姿态轨</h3>
      <ol>
        {DUNGEON_HERO_STANCES.map((stance) => {
          const heroes = battle.entities.filter(
            (e) => e.side === "hero" && !e.dead && e.stance === stance,
          );
          const label = stanceLabelZh(stance);
          return (
            <li key={stance}>
              <div>
                {heroes.length === 0 && <span className="muted">空</span>}
                {heroes.map((e) => {
                  const name = heroName(e.hero ?? e.id);
                  return (
                    <button
                      key={e.id}
                      data-stance-unit={e.id}
                      type="button"
                      title={name + " · " + label}
                      aria-label={label + " · " + name}
                      aria-current={turn?.type === "hero" && turn.actorId === e.id}
                      onClick={() => onSelectHero(e.id)}
                    >
                      <TokenFace e={e} fallback={name.slice(0, 1)} />
                    </button>
                  );
                })}
              </div>
              {label}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
