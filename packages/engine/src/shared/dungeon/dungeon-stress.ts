import { resolveHolders } from "../hamlet/stagecoach-holdings";
import { crownTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { resolvePressure } from "../core/resolve-test";
import { createRng, rollD10 } from "../core/rng";
import { passiveVirtueThreshold } from "../core/passive";
import { triggerDungeonPassive } from "./dungeon-passive";

/** 单独结算压力时整笔拒绝。带续接的行动如遇阻断，保持已经支付的压力并停在原节点。 */
export function settleDungeonStress(
  state: GameState,
  resume?: (settled: GameState) => ApplyResult,
): ApplyResult {
  let d = state.dungeon!;
  const events: GameEvent[] = [];
  const blocked = (message: string): ApplyResult => ({
    state,
    events: [{ type: resume ? "dungeonUpdated" : "commandRefused", message }],
  });
  const catalog = d.resolveCards;
  if (
    catalog.length !== 10 ||
    new Set(catalog.map((c) => c.id)).size !== 10 ||
    catalog.some((c) => c.verification.unverified) ||
    ["virtue", "affliction"].some((role) => catalog.filter((c) => c.role === role).length !== 5)
  )
    return blocked("压力已支付；等待完整获批五美德 / 五苦难牌堆，未掷骰");
  const assigned = resolveHolders(d, d.heroes).flatMap((h) =>
    h.resolveCardId ? [h.resolveCardId] : [],
  );
  if (
    new Set(assigned).size !== assigned.length ||
    assigned.some((id) => !catalog.some((c) => c.id === id))
  )
    return blocked("英雄意志卡重复或未核实，保持停点");
  for (const role of ["virtue", "affliction"] as const) {
    const deck = d.resolveDecks[role];
    const available = catalog
      .filter((c) => c.role === role && !assigned.includes(c.id))
      .map((c) => c.id);
    if (
      deck &&
      (deck.length !== available.length ||
        new Set(deck).size !== deck.length ||
        deck.some((id) => !available.includes(id)))
    )
      return blocked("意志牌堆与已分配卡不一致，保持停点");
  }
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const stanceOrder = ["aggressive", "defensive", "ranged", "support"];
  const orderedHeroes = [...d.heroes].sort((a, b) => {
    const ai = a.stance ? stanceOrder.indexOf(a.stance) : 99;
    const bi = b.stance ? stanceOrder.indexOf(b.stance) : 99;
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
  for (const hero of orderedHeroes) {
    if (hero.dead || hero.stress !== 10) continue;
    let decision = resolvePressure(
      hero.stress,
      hero.resolveTested ?? false,
      hero.resolveCardId ?? null,
    );
    if (decision.type === "refused") return blocked(decision.reason);
    if (decision.type === "heartAttack") {
      d = { ...d, heroes: d.heroes.map((h) => (h.id === hero.id ? { ...h, dead: true } : h)) };
      events.push({
        type: "heartAttack",
        entityId: hero.id,
        message: "探索压力 10：已有美德 / 苦难，心脏病死亡",
      });
      continue;
    }
    if (decision.type !== "needsRoll") return blocked("意志检定状态无效");
    const roll = rollD10(rng);
    const rollCursor = d.cursor + 1;
    d = { ...d, cursor: rollCursor };
    if (roll === 1 || roll === 10) {
      const passive = triggerDungeonPassive(
        d,
        state.seed,
        [hero.id],
        roll === 10 ? "rolledTen" : "rolledOne",
      );
      if (passive.status === "refused") return blocked(passive.reason);
      d = passive.dungeon;
      events.push(...passive.events);
      for (let i = rollCursor; i < d.cursor; i++) rng.next();
      if (d.heroes.find((h) => h.id === hero.id)!.dead) continue;
    }
    let cursor = d.cursor;
    decision = resolvePressure(
      10,
      false,
      null,
      roll,
      crownTrinketReaction(
        d,
        hero.id,
        roll,
        passiveVirtueThreshold(hero),
        d.explorationSetup?.light ?? 5,
      ),
    );
    if (decision.type !== "draw") return blocked("意志骰结果无效");
    const role = decision.role;
    const existing = d.resolveDecks[role];
    const deck = existing
      ? [...existing]
      : catalog
          .filter(
            (c) =>
              c.role === role && !resolveHolders(d, d.heroes).some((h) => h.resolveCardId === c.id),
          )
          .map((c) => c.id);
    if (!existing)
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        [deck[i], deck[j]] = [deck[j]!, deck[i]!];
        cursor++;
      }
    const cardId = deck.shift();
    if (!cardId) return blocked("意志牌堆耗尽，拒绝补牌");
    d = {
      ...d,
      cursor,
      resolveDecks: { ...d.resolveDecks, [role]: deck },
      heroes: d.heroes.map((h) =>
        h.id === hero.id ? { ...h, stress: 0, resolveTested: true, resolveCardId: cardId } : h,
      ),
    };
    events.push({
      type: "resolveTested",
      entityId: hero.id,
      roll,
      cardId,
      message: "探索首次意志检定：抽取意志卡，压力归零；不触发战斗回合效果",
    });
  }
  const settled = { ...state, dungeon: d };
  if (!resume) return { state: settled, events };
  const continued = resume(settled);
  return { ...continued, events: [...events, ...continued.events] };
}
