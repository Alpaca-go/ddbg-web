import type { FormalHeroName, GameState } from "@ddbg/engine";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { partyName } from "../../shared/hero-name";
import { byStance } from "../../shared/party-order";
import { ResourceTrack } from "../../shared/resource-track";

/** 英雄行使用结算当下的数值，尚未发放的经验只在任务摘要里显示。 */
export function ReturnParty({ game }: { game: GameState }) {
  const d = game.dungeon!;
  return (
    <details className="return-heroes" open>
      <summary>英雄伤情、意志与饰品</summary>
      <div>
        {byStance(d.heroes).map((h) => {
          const items = d.trinkets?.held
            .filter((t) => t.heroId === h.id)
            .map((t) => d.trinkets?.cards.find((c) => c.id === t.cardId)?.name)
            .filter(Boolean);
          const stat = d.battleCatalog?.heroStats.find((s) => s.id === h.heroStatId);
          const resolve = d.resolveCards.find((c) => c.id === h.resolveCardId)?.name;
          const hp = h.life === undefined ? undefined : Math.max(0, h.life - (h.wounds ?? 0));
          return (
            <article key={h.id} data-dead={h.dead} data-hurt={!!h.wounds}>
              <header>
                {stat?.name && <HeroPortrait name={stat.name as FormalHeroName} />}
                <strong>
                  {partyName(game, h.id)} {h.level ? ["I", "II", "III"][h.level - 1] : ""}
                </strong>
                <span>{h.dead ? "阵亡" : (h.xp ?? 0) + " XP"}</span>
              </header>
              <div className="return-vitals">
                <div>
                  生命 {hp ?? "—"}/{h.life ?? "—"}
                  {hp !== undefined && h.life !== undefined && (
                    <ResourceTrack kind="life" value={hp} limit={h.life} />
                  )}
                </div>
                <div>
                  压力 {h.stress}/10
                  <ResourceTrack kind="stress" value={h.stress} limit={10} />
                </div>
              </div>
              <p className="return-condition">
                {h.deathReason === "madness"
                  ? "第四张负面怪癖，发疯阵亡"
                  : "伤口 " + (h.wounds ?? 0)}
                {resolve && " · " + resolve}
                {h.diseaseId && " · 患病，可在村庄查看疗养院"}
              </p>
              {!!items?.length && <p>饰品 · {items.join("、")}</p>}
            </article>
          );
        })}
      </div>
    </details>
  );
}
