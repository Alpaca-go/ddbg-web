import trinketFile from "../../../../data/normalized/corebox/trinket.json";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import { resolveHeroHealth, resolveSeededHeroHealth } from "../../core/heroes/hero-health";
import { rejectBattleCommand } from "../battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { conditionPoolProblem, gainPositiveQuirk } from "../core/conditions";
import { passiveHeal, passiveStress } from "../core/passive";
import { applyPassiveStatus } from "../core/passive-runtime";
import { createRng, rollD10 } from "../core/rng";
import { statusProjection } from "../core/status";
import type { DungeonState } from "../dungeon/dungeon";
import {
  chooseTrinket,
  setTrinketDeck,
  trinketDeck,
  trinketOptions,
  trinketPoolProblem,
  type TrinketPool,
} from "../trinkets/trinket-acquisition";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import { finishHamletAction, readHeroBuffDefence } from "./hamlet-actions";
import { settleWarrensHamletDay } from "./hamlet-actions";

type Hero = DungeonState["heroes"][number];
const trinketCatalog = normalizedTrinketFileSchema.parse(trinketFile).cards;

export type WoundCareMode = "disease" | "quirk" | "stress" | "heal";

export type HamletTrinketScroungeState = {
  readonly actorId: string;
  readonly level: 1 | 2 | 3;
  readonly drawnIds: readonly string[];
  readonly keepCount: 1 | 2;
  readonly remainingToEquip?: readonly string[];
};

function sync(hero: Hero): Hero {
  return hero.combat
    ? {
        ...hero,
        combat: {
          ...hero.combat,
          wounds: hero.wounds!,
          stress: hero.stress,
          diseaseId: hero.diseaseId ?? null,
          dead: hero.dead ?? false,
          resolveTested: hero.resolveTested ?? false,
          resolveCardId: hero.resolveCardId ?? null,
          ...(hero.statusStacks
            ? {
                statusStacks: hero.statusStacks,
                ...statusProjection(
                  hero.statusStacks,
                  hero.innateProtection ?? hero.combat.innateProtection,
                ),
              }
            : {}),
        },
      }
    : hero;
}

function recoverStress(hero: Hero, amount: number): Hero {
  if (amount <= 0) return hero;
  const stress = Math.max(0, hero.stress + passiveStress(hero, -amount, 5).amount);
  return sync({ ...hero, stress });
}

function applySelfWoundsInHamlet(
  state: GameState,
  actor: Hero,
  woundsAmount: number,
  cursor: number,
):
  | { readonly status: "refused"; readonly reason: string }
  | {
      readonly status: "resolved";
      readonly hero: Hero;
      readonly cursor: number;
      readonly died: boolean;
      readonly events: readonly GameEvent[];
    } {
  if (
    !actor.attributesVerified ||
    !Number.isSafeInteger(actor.life) ||
    !Number.isSafeInteger(actor.wounds) ||
    actor.wounds! < 0 ||
    actor.wounds! > actor.life!
  ) {
    return { status: "refused", reason: "英雄缺少已核实 Life / 伤口" };
  }
  const baseHp = { life: actor.life!, wounds: actor.wounds!, dead: false };
  const effect = { type: "wounds" as const, amounts: [woundsAmount] };
  const health = resolveSeededHeroHealth(baseHp, effect, state.seed, cursor);
  if (health.status !== "resolved") {
    return { status: "refused", reason: "自伤生命结算状态无效" };
  }
  const events: GameEvent[] = health.face
    ? [
        {
          type: "dungeonUpdated",
          message: `${actor.id} 死门骰：${health.face === "skull" ? "骷髅（阵亡）" : "空白（生还）"}`,
        },
      ]
    : [];
  const updated = sync({
    ...actor,
    wounds: health.state.wounds,
    dead: health.state.dead,
  });
  return {
    status: "resolved",
    hero: updated,
    cursor: health.rngCursor,
    died: health.state.dead,
    events,
  };
}

/**
 * Leper — Quarantine：
 * 自身承受 6 / 8 / 11 点伤口（按 HL I/II/III），全体存活英雄恢复 4 点压力。
 */
export function useQuarantine(state: GameState, actor: Hero): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "LEPER" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level ||
    actor.life !== stat.life
  ) {
    return rejectBattleCommand(state, "Quarantine 需要已核实麻风病人及 Life");
  }
  const selfWounds = ([6, 8, 11] as const)[stat.level - 1]!;
  const wounded = applySelfWoundsInHamlet(state, actor, selfWounds, d.cursor);
  if (wounded.status === "refused") return rejectBattleCommand(state, wounded.reason);

  const heroes = d.heroes.map((h) => {
    const base = h.id === actor.id ? wounded.hero : h;
    return base.dead ? base : recoverStress(base, 4);
  });
  const advanced = finishHamletAction({ ...d, cursor: wounded.cursor, heroes }, actor.id, false);
  const events: GameEvent[] = [
    ...wounded.events,
    {
      type: "dungeonUpdated",
      message: `Quarantine：${actor.id} 自损 ${selfWounds} 伤口，全体存活英雄恢复 4 压力`,
    },
  ];
  if (wounded.died) {
    return {
      state: {
        ...state,
        dungeon: {
          ...advanced,
          hamletReturn: { ...d.hamletReturn!, phase: "awaitingReplacement" },
          replacementResume: "hamletThreat",
        },
      },
      events,
    };
  }
  return { state: { ...state, dungeon: advanced }, events };
}

/**
 * Shieldbreaker — Snake Skin & Eyes：
 * 自身获得 Protection 4t 与 Buff 4t；全体其余存活英雄获得 Buff 2t。
 */
export function useSnakeSkinAndEyes(state: GameState, actor: Hero): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "SHIELDBREAKER" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level
  ) {
    return rejectBattleCommand(state, "Snake Skin & Eyes 需要已核实破盾者");
  }
  const heroes: Hero[] = [];
  for (const target of d.heroes) {
    if (target.id === actor.id) {
      const withProt = applyPassiveStatus(target, { kind: "protection", duration: 4 }, "self");
      if (withProt.status === "refused") return rejectBattleCommand(state, withProt.reason);
      const withBuff = applyPassiveStatus(withProt.hero, { kind: "buff", duration: 4 }, "self");
      if (withBuff.status === "refused") return rejectBattleCommand(state, withBuff.reason);
      heroes.push(sync(withBuff.hero));
      continue;
    }
    const targetStat = d.battleCatalog?.heroStats.find((s) => s.id === target.heroStatId);
    const buff = readHeroBuffDefence(targetStat);
    if (
      !target.attributesVerified ||
      !targetStat?.attributesVerified ||
      ![1, 2, 3].includes(targetStat.level) ||
      !buff
    ) {
      return rejectBattleCommand(state, "Snake Skin & Eyes 目标缺少获批 Buff 防御");
    }
    const withBuff = applyPassiveStatus(target, { kind: "buff", duration: 2 }, "target", {
      resistances: buff.resistant ? ["buff"] : [],
      immunities: buff.immune ? ["buff"] : [],
    });
    if (withBuff.status === "refused") return rejectBattleCommand(state, withBuff.reason);
    heroes.push(sync(withBuff.hero));
  }
  const next = finishHamletAction({ ...d, heroes }, actor.id, false);
  return {
    state: { ...state, dungeon: next },
    events: [
      {
        type: "dungeonUpdated",
        message: "Snake Skin & Eyes：自身 Protection 4t、Buff 4t，其余存活英雄 Buff 2t",
      },
    ],
  };
}

/**
 * Man-at-Arms — Wound Care：
 * 自身获得 Debuff 4t，并在「移除疾病 / 移除 1 张怪癖 / 压力 −5 / 治疗 10」中任选一项。
 */
export function useWoundCare(
  state: GameState,
  actor: Hero,
  mode: WoundCareMode | undefined,
  quirkId: string | undefined,
): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "MAN-AT-ARMS" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level ||
    !mode
  ) {
    return rejectBattleCommand(state, "Wound Care 需要已核实老兵并指定一项治疗/净化模式");
  }
  const debuffed = applyPassiveStatus(actor, { kind: "debuff", duration: 4 }, "self");
  if (debuffed.status === "refused") return rejectBattleCommand(state, debuffed.reason);

  let nextDungeon = d;
  let updated = sync(debuffed.hero);
  let detail: string;

  if (mode === "disease") {
    const pool = d.conditions;
    const problem = pool ? conditionPoolProblem(pool, d.heroes) : "缺疾病 / 怪癖池";
    if (problem || !pool || !actor.diseaseId) {
      return rejectBattleCommand(state, problem ?? "Wound Care 移除疾病需要自身已患疾病");
    }
    updated = sync({ ...updated, diseaseId: null });
    nextDungeon = {
      ...d,
      conditions: { ...pool, diseaseDiscard: [...pool.diseaseDiscard, actor.diseaseId] },
    };
    detail = "移除疾病";
  } else if (mode === "quirk") {
    const pool = d.conditions;
    const problem = pool ? conditionPoolProblem(pool, d.heroes) : "缺疾病 / 怪癖池";
    if (problem || !pool || !quirkId || !actor.quirkIds?.includes(quirkId)) {
      return rejectBattleCommand(state, problem ?? "Wound Care 移除怪癖需要指定自身持有的怪癖");
    }
    updated = sync({ ...updated, quirkIds: actor.quirkIds.filter((id) => id !== quirkId) });
    nextDungeon = {
      ...d,
      conditions: { ...pool, quirkDiscard: [...pool.quirkDiscard, quirkId] },
    };
    const quirkName = pool.quirks.find((q) => q.id === quirkId)?.name ?? quirkId;
    detail = `移除怪癖 ${quirkName}`;
  } else if (mode === "stress") {
    updated = recoverStress(updated, 5);
    detail = "压力 −5";
  } else if (mode === "heal") {
    if (
      !Number.isSafeInteger(actor.life) ||
      actor.life !== stat.life ||
      !Number.isSafeInteger(actor.wounds) ||
      actor.wounds! < 0 ||
      actor.wounds! > actor.life!
    ) {
      return rejectBattleCommand(state, "Wound Care 治疗缺少已核实 Life / 伤口");
    }
    const amount = passiveHeal(updated, healingTrinketReaction(d, actor.id, actor.id, 10));
    const health = resolveHeroHealth(
      { life: actor.life!, wounds: actor.wounds!, dead: false },
      { type: "heal", amount },
    );
    if (health.status !== "resolved") return rejectBattleCommand(state, "Wound Care 治疗状态无效");
    updated = sync({ ...updated, wounds: health.state.wounds });
    detail = `治疗 ${amount}`;
  } else {
    return rejectBattleCommand(state, "Wound Care 模式无效");
  }

  const finished = finishHamletAction(
    {
      ...nextDungeon,
      heroes: nextDungeon.heroes.map((h) => (h.id === actor.id ? updated : h)),
    },
    actor.id,
    false,
  );
  return {
    state: { ...state, dungeon: finished },
    events: [{ type: "dungeonUpdated", message: `Wound Care：自身 Debuff 4t，${detail}` }],
  };
}

/**
 * Flagellant — Lashe's Solace：
 * 自身承受 8 / 11 / 15 点伤口（按 HL I/II/III），恢复 3 点压力，并获得 1 张正面怪癖。
 */
export function useLashesSolace(state: GameState, actor: Hero): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "FLAGELLANT" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level ||
    actor.life !== stat.life
  ) {
    return rejectBattleCommand(state, "Lashe's Solace 需要已核实苦修者及 Life");
  }
  const pool = d.conditions;
  const poolProblem = pool ? conditionPoolProblem(pool, d.heroes) : "缺疾病 / 怪癖池";
  if (poolProblem || !pool) return rejectBattleCommand(state, poolProblem!);

  const selfWounds = ([8, 11, 15] as const)[stat.level - 1]!;
  const wounded = applySelfWoundsInHamlet(state, actor, selfWounds, d.cursor);
  if (wounded.status === "refused") return rejectBattleCommand(state, wounded.reason);

  if (wounded.died) {
    const deadHeroes = d.heroes.map((h) => (h.id === actor.id ? wounded.hero : h));
    const advanced = finishHamletAction(
      { ...d, cursor: wounded.cursor, heroes: deadHeroes },
      actor.id,
      false,
    );
    return {
      state: {
        ...state,
        dungeon: {
          ...advanced,
          hamletReturn: { ...d.hamletReturn!, phase: "awaitingReplacement" },
          replacementResume: "hamletThreat",
        },
      },
      events: [
        ...wounded.events,
        {
          type: "dungeonUpdated",
          message: `Lashe's Solace：${actor.id} 自损 ${selfWounds} 伤口后在死门阵亡，等待替补入队`,
        },
      ],
    };
  }

  const calmedHero = recoverStress(wounded.hero, 3);
  const preQuirkHeroes = d.heroes.map((h) => (h.id === actor.id ? calmedHero : h));
  const gained = gainPositiveQuirk(pool, preQuirkHeroes, actor.id, state.seed, wounded.cursor);
  if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);

  const finalHeroes = preQuirkHeroes.map((h) =>
    h.id === actor.id
      ? sync({
          ...h,
          quirkIds: gained.heroes.find((g) => g.id === actor.id)!.quirkIds ?? [],
        })
      : h,
  );
  const finished = finishHamletAction(
    {
      ...d,
      conditions: gained.pool,
      cursor: gained.cursor,
      heroes: finalHeroes,
    },
    actor.id,
    false,
  );
  return {
    state: { ...state, dungeon: finished },
    events: [
      ...wounded.events,
      {
        type: "dungeonUpdated",
        message: `Lashe's Solace：${actor.id} 自损 ${selfWounds} 伤口、压力 −3，并获得 1 张正面怪癖`,
      },
    ],
  };
}

function prepareLevelTrinketDeck(
  pool: TrinketPool,
  level: 1 | 2 | 3,
  seed: number,
  cursor: number,
  need: number,
):
  | { readonly status: "refused"; readonly reason: string }
  | { readonly status: "ok"; readonly pool: TrinketPool; readonly cursor: number } {
  let nextPool = pool;
  let nextCursor = cursor;
  if (!trinketDeck(nextPool, level)) {
    nextPool = {
      ...nextPool,
      cards: [
        ...nextPool.cards,
        ...trinketCatalog.filter(
          (c) => c.level === level && !nextPool.cards.some((old) => old.id === c.id),
        ),
      ],
      inactive: [...(nextPool.inactive ?? []), { level, deck: null, discard: [] }],
    };
  }
  const partition = trinketDeck(nextPool, level)!;
  let deck = [...partition.deck];
  let discard = [...partition.discard];
  let recycled = false;
  const rng = createRng(seed);
  for (let i = 0; i < nextCursor; i++) rng.next();
  if (deck.length < need && discard.length > 0) {
    deck = [...deck, ...discard];
    discard = [];
    recycled = true;
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      nextCursor += 1;
    }
  }
  if (deck.length < need) {
    return { status: "refused", reason: `第 ${level} 级饰品牌堆不足 ${need} 张，无法搜刮` };
  }
  if (!recycled && partition.unshuffled) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      nextCursor += 1;
    }
  }
  nextPool = setTrinketDeck(nextPool, level, deck, recycled ? discard : undefined);
  return { status: "ok", pool: nextPool, cursor: nextCursor };
}

function trinketScroungeEquipPrompt(
  state: GameState,
  d: DungeonState,
  scrounge: HamletTrinketScroungeState,
  message: string,
): ApplyResult {
  const pool = d.trinkets!;
  const options = trinketOptions(pool, d.heroes).map(({ id, label }) => ({ id, label }));
  const cardName =
    pool.cards.find((c) => c.id === pool.incoming?.cardId)?.name ?? pool.incoming?.cardId;
  const pending = {
    id: `hamlet-trinket-scrounge:equip:${d.decision}`,
    actorId: scrounge.actorId,
    prompt: `Trinket Scrounge：选择如何处置获得的饰品 ${cardName}`,
    options,
  };
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        decision: d.decision + 1,
        pending,
        hamlet: { ...d.hamlet!, trinketScrounge: scrounge },
      },
    },
    events: [{ type: "dungeonUpdated", message }],
    pendingChoice: pending,
  };
}

/**
 * Antiquarian — Trinket Scrounge：
 * 支付 5 金币并掷 d10：
 * L1/L2：1–5 抽 2 张同级饰品选 1；6–10 抽 2 张高一级饰品选 1；
 * L3：1–5 抽 2 张 III 级饰品选 1；6–10 抽 2 张 III 级饰品全部保留。
 */
export function useTrinketScrounge(state: GameState, actor: Hero): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "ANTIQUARIAN" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level
  ) {
    return rejectBattleCommand(state, "Trinket Scrounge 需要已核实古董商人");
  }
  if (d.gold < 5) return rejectBattleCommand(state, "Trinket Scrounge 需要 5 金币");
  const poolProblem = d.trinkets ? trinketPoolProblem(d.trinkets, d.heroes) : "缺少饰品牌池";
  if (poolProblem || !d.trinkets) return rejectBattleCommand(state, poolProblem!);

  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const roll = rollD10(rng);
  const cursorAfterRoll = d.cursor + 1;

  const targetLevel = (stat.level === 3 ? 3 : roll <= 5 ? stat.level : stat.level + 1) as 1 | 2 | 3;
  const keepCount: 1 | 2 = stat.level === 3 && roll >= 6 ? 2 : 1;

  const prepared = prepareLevelTrinketDeck(d.trinkets, targetLevel, state.seed, cursorAfterRoll, 2);
  if (prepared.status === "refused") return rejectBattleCommand(state, prepared.reason);

  const deck = trinketDeck(prepared.pool, targetLevel)!.deck;
  const drawnIds = [deck[0]!, deck[1]!];

  if (keepCount === 2) {
    // 保留全部 2 张：先将第 1 张移入 incoming，第 2 张暂留牌堆顶待下一拍装备，全程保持饰品池守恒。
    const [first, second] = drawnIds;
    const poolAfterFirst: TrinketPool = {
      ...setTrinketDeck(prepared.pool, targetLevel, deck.slice(1)),
      incoming: { cardId: first!, actorId: actor.id },
    };
    const nextDungeon: DungeonState = {
      ...d,
      gold: d.gold - 5,
      cursor: prepared.cursor,
      trinkets: poolAfterFirst,
    };
    return trinketScroungeEquipPrompt(
      state,
      nextDungeon,
      {
        actorId: actor.id,
        level: targetLevel,
        drawnIds,
        keepCount: 2,
        remainingToEquip: [second!],
      },
      `Trinket Scrounge：支付 5 金，d10=${roll}（保留两张 III 级饰品）`,
    );
  }

  const scrounge: HamletTrinketScroungeState = {
    actorId: actor.id,
    level: targetLevel,
    drawnIds,
    keepCount: 1,
  };
  const pending = {
    id: `hamlet-trinket-scrounge:pick:${d.decision}`,
    actorId: actor.id,
    prompt: `Trinket Scrounge（d10=${roll}，${["I", "II", "III"][targetLevel - 1]} 级）：从抽出的 2 张饰品中选择 1 张保留`,
    options: drawnIds.map((cardId) => ({
      id: `pick:${cardId}`,
      label: `保留 ${prepared.pool.cards.find((c) => c.id === cardId)?.name ?? cardId}`,
    })),
  };
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        gold: d.gold - 5,
        cursor: prepared.cursor,
        decision: d.decision + 1,
        trinkets: prepared.pool,
        pending,
        hamlet: { ...d.hamlet!, trinketScrounge: scrounge },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Trinket Scrounge：支付 5 金，d10=${roll}，抽出 2 张 ${["I", "II", "III"][targetLevel - 1]} 级饰品待选`,
      },
    ],
    pendingChoice: pending,
  };
}

export function resolveTrinketScroungeChoice(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  const p = d?.pending;
  const scrounge = d?.hamlet?.trinketScrounge;
  if (
    !d ||
    !p ||
    p.id !== choiceId ||
    !p.id.startsWith("hamlet-trinket-scrounge:") ||
    !scrounge ||
    !d.trinkets ||
    !p.options.some((o) => o.id === optionId)
  ) {
    return rejectBattleCommand(state, "Trinket Scrounge 选择无效");
  }

  if (p.id.startsWith("hamlet-trinket-scrounge:pick:")) {
    const pickedId = optionId.replace(/^pick:/, "");
    if (!scrounge.drawnIds.includes(pickedId)) {
      return rejectBattleCommand(state, "所选饰品不在本次抽出列表中");
    }
    const discardedId = scrounge.drawnIds.find((id) => id !== pickedId)!;
    const partition = trinketDeck(d.trinkets, scrounge.level)!;
    const remainingDeck = partition.deck.filter((id) => id !== pickedId && id !== discardedId);
    const nextPool: TrinketPool = {
      ...setTrinketDeck(d.trinkets, scrounge.level, remainingDeck, [
        ...partition.discard,
        discardedId,
      ]),
      incoming: { cardId: pickedId, actorId: scrounge.actorId },
    };
    return trinketScroungeEquipPrompt(
      state,
      { ...d, trinkets: nextPool, pending: null },
      scrounge,
      `Trinket Scrounge：已选择 ${nextPool.cards.find((c) => c.id === pickedId)?.name ?? pickedId}，弃置另一张`,
    );
  }

  if (!d.trinkets.incoming) {
    return rejectBattleCommand(state, "Trinket Scrounge 缺少待装备饰品");
  }
  const chosen = chooseTrinket(d.trinkets, d.heroes, optionId);
  if (chosen.status === "refused") return rejectBattleCommand(state, chosen.reason);

  const rest = scrounge.remainingToEquip ?? [];
  if (rest.length > 0) {
    const [nextCardId, ...after] = rest;
    const partition = trinketDeck(chosen.pool, scrounge.level)!;
    const nextPool: TrinketPool = {
      ...setTrinketDeck(
        chosen.pool,
        scrounge.level,
        partition.deck.filter((id) => id !== nextCardId),
      ),
      incoming: { cardId: nextCardId!, actorId: scrounge.actorId },
    };
    return trinketScroungeEquipPrompt(
      state,
      { ...d, trinkets: nextPool, pending: null },
      { ...scrounge, remainingToEquip: after },
      "Trinket Scrounge：第 1 张饰品已处置，继续处置第 2 张饰品",
    );
  }

  const { trinketScrounge: _cleared, ...hamletRest } = d.hamlet!;
  void _cleared;
  const finished = finishHamletAction(
    {
      ...d,
      trinkets: chosen.pool,
      pending: null,
      hamlet: hamletRest,
    },
    scrounge.actorId,
    false,
  );
  return settleWarrensHamletDay(state, {
    state: { ...state, dungeon: finished },
    events: [{ type: "dungeonUpdated", message: "Trinket Scrounge：饰品处置完成，结束当天行动" }],
  });
}

/**
 * Houndmaster — Release the Hound：
 * 下一次出征抽取地牢板块（QuestMap）时，多抽 1 张并二选一。
 */
export function useReleaseTheHound(state: GameState, actor: Hero): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "HOUNDMASTER" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level
  ) {
    return rejectBattleCommand(state, "Release the Hound 需要已核实训犬师");
  }
  const finished = finishHamletAction(
    {
      ...d,
      hamlet: {
        ...d.hamlet!,
        releaseTheHound: true,
      },
    },
    actor.id,
    false,
  );
  return {
    state: { ...state, dungeon: finished },
    events: [
      {
        type: "dungeonUpdated",
        message: "Release the Hound：下一次出征抽取地牢板块时可多抽 1 张并二选一",
      },
    ],
  };
}
