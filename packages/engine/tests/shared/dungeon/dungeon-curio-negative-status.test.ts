import { questDistributionById } from "../../../../data/src/shared/quests/basic-quests";
import { expect, it } from "vitest";
import { questMapP001 as layout } from "../../../../data/tests/helpers/quest-map-p001";
import rawCurios from "../../../../data/normalized/corebox/curio.json";
import rawStats from "../../../../data/normalized/corebox/hero_stat.json";
import diseases from "../../../../data/normalized/corebox/disease.json";
import quirks from "../../../../data/normalized/corebox/quirk.json";
import resolveData from "../../../../data/normalized/corebox/virtue_affliction.json";
import type { ResolveCard } from "../../../src/shared/core/pressure";
import { curioFileSchema } from "../../../../data/src/shared/curios/curio";
import { normalizedHeroStatFileSchema } from "../../../../data/src/core/heroes/hero-stat";
import { diseaseFileSchema } from "../../../../data/src/core/hamlet/disease";
import { normalizedQuirkFileSchema } from "../../../../data/src/shared/schema";
import { createDungeonSandbox } from "../../../src/shared/dungeon/dungeon";
import type { DungeonBattleCatalog } from "../../../src/shared/dungeon/dungeon";
import { createConditionPool } from "../../../src/shared/core/conditions";
import { applyCommand } from "../../../src/shared/core/command";
import type { Command, GameState } from "../../../src/shared/core/command";
import { createLootState } from "../../../src/shared/trinkets/loot";
import { resolveSeededHeroHealth } from "../../../src/core/heroes/hero-health";
const distribution = questDistributionById("quest:p001");

const cards = curioFileSchema.parse(rawCurios).cards;
const stats = normalizedHeroStatFileSchema.parse(rawStats)
  .cards as DungeonBattleCatalog["heroStats"];
const diseaseCards = diseaseFileSchema.parse(diseases).cards;
const quirkCards = normalizedQuirkFileSchema.parse(quirks).cards;
const quirk = (name: string) => quirkCards.find((q) => q.name === name)!.id;
function setup(seed: number, firstHero = "CRUSADER"): GameState {
  const heroes = [firstHero, "HELLION", "HIGHWAYMAN", "VESTAL"].map((name, i) => {
    const stat = stats.find((s) => s.name === name && s.level === 1)!;
    return {
      id: `h${i}`,
      stance: (["aggressive", "defensive", "ranged", "support"] as const)[i]!,
      stress: 0,
      level: 1,
      life: stat.life,
      wounds: 0,
      heroStatId: stat.id,
      attributesVerified: true,
    };
  });
  const state = createDungeonSandbox(
    seed,
    layout,
    distribution,
    "standard",
    "G",
    heroes,
    [],
    { dungeonLevel: 1, light: 5, provisions: [{ id: "torch", face: "torch" }] },
    cards,
    undefined,
    undefined,
    { heroStats: stats, skills: [], monsters: [] },
  );
  return {
    ...state,
    dungeon: {
      ...state.dungeon!,
      conditions: createConditionPool(diseaseCards, quirkCards),
      lootPool: createLootState(),
    },
  };
}
function choose(state: GameState, optionId: string) {
  return applyCommand(state, {
    type: "resolveChoice",
    choiceId: state.dungeon!.pending!.id,
    optionId,
  });
}
function route(seed: number, firstHero?: string) {
  const state = setup(seed, firstHero);
  return choose(applyCommand(state, { type: "beginDungeonExploration" }).state, "D").state;
}
function drawn(protectedCard = false, seed = 46, firstHero?: string) {
  const rolled = applyCommand(route(seed, firstHero), { type: "rollDungeonExploration" }).state;
  const hazard = choose(rolled, "h0:1").state;
  return choose(hazard, protectedCard ? "use:torch" : "draw").state;
}
const resolve = (state: GameState) => applyCommand(state, { type: "resolveDungeonCurio" });
it.each(["HOUNDMASTER", "SHIELDBREAKER"])("%s I 未使用火把时能结清状态和疾病奇物", (name) => {
  for (const [seed, cardId] of [
    [46, "curio:p004"],
    [1237, "curio:p021"],
  ] as const) {
    const before = drawn(false, seed, name);
    expect(before.dungeon!.curio!.active).toMatchObject({ cardId, protected: false });
    const result = resolve(before);
    const d = result.state.dungeon!;
    expect(d.curio).toMatchObject({ active: null, discard: [cardId] });
    expect(d.phase).toBe("awaitingHazards");
    if (seed === 46) {
      expect(d.heroes[0]!.statusStacks).toEqual([
        { kind: "blight", amount: 1, remaining: 3 },
        { kind: "debuff", remaining: 2 },
      ]);
      expect(d.gold).toBe(5);
    } else {
      expect(result.events.filter((e) => e.type === "diseaseAcquired")).toHaveLength(1);
      expect(d.heroes[0]!.diseaseId).toBeTruthy();
    }
    expect(resolve(before)).toEqual(result);
    expect(resolve(result.state).state).toBe(result.state);
  }
});
it("seed46真实完整牌池抽p4：不使用Torch，四行一次提交、续接与完整回放", () => {
  const initial = setup(46),
    before = structuredClone(initial);
  let state: GameState = initial;
  const log: Command[] = [];
  const dispatch = (command: Command) => {
    log.push(command);
    state = applyCommand(state, command).state;
  };
  const pick = (optionId: string) =>
    dispatch({ type: "resolveChoice", choiceId: state.dungeon!.pending!.id, optionId });
  dispatch({ type: "beginDungeonExploration" });
  pick("D");
  dispatch({ type: "rollDungeonExploration" });
  pick("h0:1");
  pick("draw");
  expect(state.dungeon!.curio!.active).toMatchObject({ cardId: "curio:p004", protected: false });
  const cursor = state.dungeon!.cursor;
  const provisions = state.dungeon!.explorationSetup!.provisions;
  dispatch({ type: "resolveDungeonCurio" });
  expect(state.dungeon!.heroes[0]).toMatchObject({
    stress: 1,
    wounds: 0,
    statusStacks: [
      { kind: "blight", remaining: 3, amount: 1 },
      { kind: "debuff", remaining: 2 },
    ],
  });
  expect(state.dungeon!.heroes.slice(1)).toEqual(initial.dungeon!.heroes.slice(1));
  expect(state.dungeon!.gold).toBe(5);
  expect(state.dungeon!.lootPool!.gold).toBe(5);
  expect(state.dungeon!.curio!.discard).toEqual(["curio:p004"]);
  expect(state.dungeon!.curio!.active).toBeNull();
  expect(state.dungeon!.exploration!.rolls![0]!.resolved).toBe(true);
  expect(state.dungeon!.phase).toBe("awaitingHazards");
  expect(state.dungeon!.cursor).toBe(cursor);
  expect(state.dungeon!.explorationSetup!.provisions).toEqual(provisions);
  expect(resolve(state).state).toBe(state);
  expect(log.reduce((s, c) => applyCommand(s, c).state, initial)).toEqual(state);
  expect(initial).toEqual(before);
});
it("Torch仍只抑制三行负面，金币正常奖励，消耗一次Torch", () => {
  const initial = drawn(true),
    result = resolve(initial).state;
  expect(result.dungeon!.heroes).toEqual(initial.dungeon!.heroes);
  expect(result.dungeon!.gold).toBe(5);
  expect(result.dungeon!.lootPool!.gold).toBe(5);
  expect(result.dungeon!.explorationSetup!.provisions).toEqual([]);
});
it("保留已有状态；Thick Blooded与Thin Blooded按已有被动原语处理", () => {
  for (const name of ["Thick Blooded", "Thin Blooded"]) {
    const initial = drawn(),
      d = initial.dungeon!;
    const changed = {
      ...initial,
      dungeon: {
        ...d,
        heroes: d.heroes.map((h, i) =>
          i
            ? h
            : {
                ...h,
                quirkIds: [quirk(name)],
                statusStacks: [{ kind: "guard" as const, remaining: 2 }],
              },
        ),
      },
    };
    const result = resolve(changed).state;
    const stacks = result.dungeon!.heroes[0]!.statusStacks!;
    expect(stacks[0]).toEqual({ kind: "guard", remaining: 2 });
    expect(stacks.filter((s) => s.kind === "blight")).toEqual(
      name === "Thick Blooded"
        ? [{ kind: "blight", remaining: 2, amount: 1 }]
        : [
            { kind: "blight", remaining: 3, amount: 1 },
            { kind: "blight", remaining: 3, amount: 1 },
          ],
    );
    expect(stacks.at(-1)).toEqual({ kind: "debuff", remaining: 2 });
    expect(result.dungeon!.heroes[0]!.wounds).toBe(0);
  }
});
it("压力10保存已付行，补齐意志后续接；缺防御仍预检整卡", () => {
  const initial = drawn(),
    d = initial.dungeon!;
  const stressed = {
    ...initial,
    dungeon: { ...d, heroes: d.heroes.map((h, i) => (i ? h : { ...h, stress: 9 })) },
  };
  const paid = resolve(stressed);
  expect(paid.state.dungeon).toMatchObject({ phase: "blockedPressure", cursor: d.cursor, gold: 0 });
  expect(paid.state.dungeon!.heroes[0]).toMatchObject({ stress: 10, wounds: 0 });
  expect(paid.state.dungeon!.curio!.active).toMatchObject({ cardId: "curio:p004", effectIndex: 1 });
  const continued = applyCommand(
    {
      ...paid.state,
      dungeon: { ...paid.state.dungeon!, resolveCards: resolveData.cards as ResolveCard[] },
    },
    { type: "resolveDungeonPressure" },
  );
  const complete = resolve({
    ...stressed,
    dungeon: { ...stressed.dungeon, resolveCards: resolveData.cards as ResolveCard[] },
  });
  expect(continued.state).toEqual(complete.state);
  expect(continued.state.dungeon!.gold).toBe(5);
  expect(continued.state.dungeon!.heroes[0]).toMatchObject({ stress: 0, resolveTested: true });
  for (const changed of [
    { ...initial, dungeon: { ...d, battleCatalog: { heroStats: [], skills: [], monsters: [] } } },
  ]) {
    const result = resolve(changed).state;
    expect(result.dungeon!.curio!.active?.cardId).toBe("curio:p004");
    expect(result.dungeon!.heroes).toEqual(changed.dungeon!.heroes);
    expect(result.dungeon!.gold).toBe(0);
    expect(result.dungeon!.lootPool!.gold).toBe(0);
    expect(result.dungeon!.cursor).toBe(d.cursor);
    expect(result.dungeon!.curio!.discard).toEqual([]);
  }
  const missing = {
    ...initial,
    dungeon: { ...d, battleCatalog: { heroStats: [], skills: [], monsters: [] } },
  };
  const blocked = resolve(missing).state;
  expect(
    resolve({ ...blocked, dungeon: { ...blocked.dungeon!, battleCatalog: d.battleCatalog! } }).state
      .dungeon!.gold,
  ).toBe(5);
});
it("Black Plague追加伤口在状态行结算，存活继续Debuff与金币", () => {
  const initial = drawn(),
    d = initial.dungeon!;
  const changed = {
    ...initial,
    dungeon: {
      ...d,
      heroes: d.heroes.map((h, i) =>
        i
          ? h
          : {
              ...h,
              diseaseId: diseaseCards.find((c) => c.name === "Black Plague")!.id,
            },
      ),
    },
  };
  const before = structuredClone(changed);
  const result = resolve(changed);
  expect(result.state.dungeon!.heroes[0]).toMatchObject({
    wounds: 2,
    stress: 1,
    statusStacks: [
      { kind: "blight", remaining: 3, amount: 1 },
      { kind: "blight", remaining: 2, amount: 1 },
      { kind: "debuff", remaining: 2 },
    ],
  });
  expect(result.state.dungeon!.gold).toBe(5);
  expect(result.state.dungeon!.lootPool!.gold).toBe(5);
  expect(result.state.dungeon!.curio!.active).toBeNull();
  expect(result.events.filter((e) => e.type === "heroHealthResolved")).toHaveLength(1);
  expect(result).toEqual(resolve(changed));
  expect(changed).toEqual(before);
});

it("状态追加生命资料缺失只停本行，补齐后不重复先前压力或叠状态", () => {
  const initial = drawn(),
    d = initial.dungeon!;
  const diseaseId = diseaseCards.find((c) => c.name === "Black Plague")!.id;
  const { life: _life, ...withoutLife } = { ...d.heroes[0]!, diseaseId };
  void _life;
  const broken = { ...initial, dungeon: { ...d, heroes: [withoutLife, ...d.heroes.slice(1)] } };
  const stopped = resolve(broken);
  expect(stopped.state.dungeon!.curio!.active!.effectIndex).toBe(1);
  expect(stopped.state.dungeon!.heroes[0]!.stress).toBe(1);
  expect(stopped.state.dungeon!.heroes[0]!.statusStacks).toBeUndefined();
  expect(stopped.events.some((e) => e.message?.includes("blight 3t"))).toBe(false);
  const repaired = {
    ...stopped.state,
    dungeon: {
      ...stopped.state.dungeon!,
      heroes: stopped.state.dungeon!.heroes.map((h, i) =>
        i ? h : { ...h, life: d.heroes[0]!.life! },
      ),
    },
  };
  const completed = resolve(repaired);
  expect(completed.state.dungeon!.heroes[0]).toMatchObject({ stress: 1, wounds: 2 });
  expect(completed.state.dungeon!.heroes[0]!.statusStacks).toHaveLength(3);
  expect(completed.state.dungeon!.gold).toBe(5);
  expect(completed.state.dungeon!.curio!.discard).toEqual(["curio:p004"]);
});
it("压力被动导致死亡取消后续状态与金币，只支付一次死门并弃牌", () => {
  const initial = drawn(),
    d = initial.dungeon!,
    life = d.heroes[0]!.life!;
  const seed = Array.from({ length: 100 }, (_, i) => i).find((seed) => {
    const r = resolveSeededHeroHealth(
      { life, wounds: life, dead: false },
      { type: "wounds", amounts: [1] },
      seed,
      d.cursor,
    );
    return r.status === "resolved" && r.state.dead;
  })!;
  const changed = {
    ...initial,
    seed,
    dungeon: {
      ...d,
      heroes: d.heroes.map((h, i) =>
        i
          ? h
          : {
              ...h,
              wounds: life,
              quirkIds: [quirk("Soft")],
            },
      ),
    },
  };
  const result = resolve(changed);
  expect(result.state.dungeon).toMatchObject({
    phase: "awaitingReplacement",
    cursor: d.cursor + 1 + 17, // 一次死门骰负面怪癖洗回。
    gold: 0,
  });
  expect(result.state.dungeon!.heroes[0]).toMatchObject({ stress: 1, wounds: life, dead: true });
  expect(result.state.dungeon!.heroes[0]!.statusStacks).toBeUndefined();
  expect(result.state.dungeon!.curio!.discard).toEqual(["curio:p004"]);
  expect(result.state.dungeon!.curio!.active).toBeNull();
  expect(result.events.filter((e) => e.type === "heroHealthResolved")).toHaveLength(1);
  expect(result).toEqual(resolve(changed));
});
it("共享金币与战利品金币漂移时不提交Curio奖励", () => {
  const initial = drawn(),
    bad = { ...initial, dungeon: { ...initial.dungeon!, gold: 2 } };
  const result = resolve(bad).state;
  expect(result.dungeon!.heroes).toEqual(bad.dungeon!.heroes);
  expect(result.dungeon!.gold).toBe(2);
  expect(result.dungeon!.lootPool!.gold).toBe(0);
  expect(result.dungeon!.curio!.active?.cardId).toBe("curio:p004");
});
