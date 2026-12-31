import type { GameState } from "@ddbg/engine";

// 最终战与首领战全灭不会回传到地牢英雄。按队伍顺序读取本场的即时状态。
export function campaignParty(game: GameState) {
  const battle = game.battle;
  return (game.dungeon?.heroes ?? []).map((hero) => {
    const active = battle?.entities.find((e) => e.side === "hero" && e.id === hero.id);
    const current =
      active ?? (battle?.hagCauldron?.hero.id === hero.id ? battle.hagCauldron.hero : undefined);
    return {
      id: hero.id,
      stance: current ? active?.stance : hero.stance,
      name:
        current?.hero ??
        game.dungeon?.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId)?.name,
      dead: current?.dead ?? hero.dead ?? false,
      life: current?.life ?? hero.life,
      wounds: current?.wounds ?? hero.wounds ?? 0,
      stress: current?.stress ?? hero.stress,
    };
  });
}
