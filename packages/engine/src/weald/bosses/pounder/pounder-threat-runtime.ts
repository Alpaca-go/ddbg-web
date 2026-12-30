import { rejectBattleCommand, type BattleEntity } from "../../../shared/battle/battle";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import type { ApplyResult, Command, GameState } from "../../../shared/core/command";
import { passiveDamageWounds } from "../../../shared/core/passive";
import { addStatusStack, statusProjection, type StatusStack } from "../../../shared/core/status";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { triggerDungeonPassive } from "../../../shared/dungeon/dungeon-passive";
import { resolveDungeonPressure } from "../../../shared/dungeon/dungeon-resolution";
import {
  buildingLevelsProblem,
  recoveryBuildingLevel,
  upgradableBuildings,
} from "../../../shared/hamlet/hamlet-buildings";
import { caretakerBuilding } from "../../../shared/hamlet/caretaker-building";
import { hamletBuildingForCommand } from "../../../core/bosses/ruins/higher-ruins-hamlet";
import {
  activeBossThreatMatchesDungeonLocation,
  readEffectiveBossThreatScriptId,
} from "../../../core/bosses/threat-campaign";
import { POUNDER_I_SCRIPT_ID } from "./pounder-i";
import { WEALD_POUNDER_I_CONTENT as content } from "./pounder-i-content";
import { pounderContextForLevel, pounderScriptId } from "./pounder-shared";

/** 命令接线层负责威胁权限及原子回滚；这里不读注册表、不隐式消耗 RNG。 */
export function resolvePounderIRangedEntry(
  input: {
    readonly side: BattleEntity["side"];
    readonly dead: boolean;
    readonly previousStance: BattleEntity["stance"] | undefined;
    readonly stance: BattleEntity["stance"];
    readonly statusStacks: readonly StatusStack[];
  },
  threat: { buffDuration: number; riposteDuration: number } = content.abilities.threats.dungeon,
) {
  if (
    input.dead ||
    input.side !== "monster" ||
    input.stance !== "ranged" ||
    input.previousStance === "ranged"
  )
    return { status: "resolved" as const, stacks: input.statusStacks };
  let stacks = input.statusStacks;
  for (const effect of [
    { kind: "buff" as const, duration: threat.buffDuration },
    { kind: "riposte" as const, duration: threat.riposteDuration },
  ]) {
    const result = addStatusStack(stacks, effect, "self", { resistances: [], immunities: [] });
    if (result.status === "refused") return result;
    stacks = result.stacks;
  }
  return { status: "resolved" as const, stacks };
}

type Building = NonNullable<ReturnType<typeof caretakerBuilding>>;
type BombardmentBuilding = { readonly level: 1 | 2 | 3; readonly heroId: string | null };
export type PounderBombardmentOutcome =
  | {
      readonly effect: "none";
      readonly building: Building;
      readonly reason: "caretaker" | "minimumLevel";
    }
  | {
      readonly effect: "damageHero";
      readonly building: Building;
      readonly heroId: string;
      readonly damage: number;
    }
  | { readonly effect: "downgradeBuilding"; readonly building: Building; readonly level: 1 | 2 };

/** 已掷 d10 的日末结算计划；英雄伤害、死亡待选与占用清除由后续命令适配器消费。 */
export function resolvePounderIBombardment(
  roll: number,
  caretaker: Building | null,
  buildings: Readonly<Record<Building, BombardmentBuilding>>,
  damage: number = content.abilities.threats.hamlet.heroDamage,
): PounderBombardmentOutcome {
  if (!Number.isInteger(roll) || roll < 1 || roll > 10)
    throw new Error("Pounder 轰炸需要合法 d10，不重掷或补默认值");
  const building = caretakerBuilding(roll)!;
  const target = buildings[building];
  if (!target || ![1, 2, 3].includes(target.level) || (target.heroId !== null && !target.heroId))
    throw new Error("Pounder 轰炸缺建筑等级或英雄占用记录");
  if (building === caretaker) return { effect: "none", building, reason: "caretaker" };
  if (target.heroId !== null)
    return {
      effect: "damageHero",
      building,
      heroId: target.heroId,
      damage,
    };
  if (target.level === 1) return { effect: "none", building, reason: "minimumLevel" };
  return { effect: "downgradeBuilding", building, level: target.level === 3 ? 2 : 1 };
}

export function readPounderThreatContext(state: GameState) {
  const d = state.dungeon;
  if (!d?.pounderDungeonThreats) return null;
  const active = readEffectiveBossThreatScriptId(d);
  if (active === POUNDER_I_SCRIPT_ID) return pounderContextForLevel(1);
  const level = d.campaignLevel;
  if (
    !d.wealdHigherBosses ||
    (level !== 2 && level !== 3) ||
    !d.contentPacks?.includes("weald") ||
    !["standard", "radiant", "stygian"].includes(d.mode)
  )
    return null;
  if (active !== pounderScriptId(level)) return null;
  const context = pounderContextForLevel(level);
  return d.imminentThreatDescriptionCardId === context.description ? context : null;
}

export function pounderDungeonThreatActive(state: GameState): boolean {
  return readPounderThreatContext(state) !== null;
}

/** 公开命令提交前消费姿态变化；失败沿外层事务回滚，不读取棋盘区域。 */
export function applyPounderIRangedEntry(before: GameState, result: ApplyResult): ApplyResult {
  const battle = result.state.battle;
  const d = result.state.dungeon;
  if (!battle || !d || !activeBossThreatMatchesDungeonLocation(d)) return result;
  const context = readPounderThreatContext(result.state);
  if (!context || result.events.some((e) => e.type === "commandRefused")) return result;
  const events = [...result.events];
  const entities = [];
  for (const entity of battle.entities) {
    const previous = before.battle?.entities.find((e) => e.id === entity.id);
    if (
      entity.side !== "monster" ||
      entity.dead ||
      entity.stance !== "ranged" ||
      previous?.stance === "ranged"
    ) {
      entities.push(entity);
      continue;
    }
    // 历史沙盒投影没有 duration，不能用空堆覆盖旧状态。
    if (
      !entity.statusStacks &&
      (entity.bleed.length ||
        entity.blight.length ||
        entity.buffStacks ||
        entity.debuffStacks ||
        entity.markStacks ||
        entity.guard ||
        entity.riposte ||
        (entity.protection && !entity.innateProtection))
    )
      return rejectBattleCommand(before, "Pounder 威胁缺完整状态持续时间");
    const applied = resolvePounderIRangedEntry(
      {
        ...entity,
        stance: entity.stance,
        previousStance: previous?.stance,
        statusStacks: entity.statusStacks ?? [],
      },
      context.threats.dungeon,
    );
    if (applied.status === "refused") return rejectBattleCommand(before, applied.reason);
    entities.push({
      ...entity,
      statusStacks: applied.stacks,
      ...statusProjection(applied.stacks, entity.innateProtection),
    });
    events.push({
      type: "dungeonUpdated" as const,
      message:
        context.level === 1
          ? `Bullseye Guillotine I：${entity.id} 进入 Ranged，增益2t＋反击1t`
          : `${context.threats.dungeon.name}：${entity.id} 进入 Ranged，增益${context.threats.dungeon.buffDuration}t＋反击${context.threats.dungeon.riposteDuration}t`,
    });
  }
  return { ...result, state: { ...result.state, battle: { ...battle, entities } }, events };
}

/** 统一公开命令收尾：记录付款后的占用，待选续接只消费一次日末。 */
export function applyPounderIHamletThreat(
  before: GameState,
  command: Command,
  result: ApplyResult,
): ApplyResult {
  const old = before.dungeon,
    h = old?.hamlet;
  let d = result.state.dungeon;
  if (
    !old?.pounderHamletThreats ||
    !pounderDungeonThreatActive(before) ||
    before.battle ||
    !h ||
    !d?.hamlet ||
    result.state === before ||
    result.events.some((e) => e.type === "commandRefused")
  )
    return result;
  let visits = { ...h.pounderBuildingHeroes };
  const building = hamletBuildingForCommand(before, command);
  if (building && "actorId" in command) visits = { ...visits, [building]: command.actorId };
  const ended =
    h.phase === "heroActions" &&
    (d.hamlet.phase === "awaitingCaretaker" || d.hamlet.phase === "preparationComplete");
  d = { ...d, hamlet: { ...d.hamlet, pounderBuildingHeroes: ended ? {} : visits } };
  if (!ended) return { ...result, state: { ...result.state, dungeon: d } };
  if (buildingLevelsProblem(d)) return rejectBattleCommand(before, "Pounder 轰炸建筑等级无效");
  const target = (id: NonNullable<ReturnType<typeof caretakerBuilding>>) => {
    const key = upgradableBuildings.find((b) => b === id);
    return {
      level: key ? recoveryBuildingLevel(d!, key) : (1 as const),
      heroId: d!.heroes.some((hero) => hero.id === visits[id] && !hero.dead) ? visits[id]! : null,
    };
  };
  if (!Number.isSafeInteger(d.cursor) || d.cursor < 0 || d.cursor === Number.MAX_SAFE_INTEGER)
    return rejectBattleCommand(before, "Pounder 轰炸缺有效 RNG 游标");
  const roll = nextBattleRoll(result.state.seed, d.cursor);
  const removedCaretaker = command.type === "useHamletSkill" && command.skill === "intimidate";
  const caretaker =
    removedCaretaker || h.caretaker === null
      ? null
      : Array.from({ length: 10 }, (_, i) => caretakerBuilding(i + 1)).find(
          (id) => id === h.caretaker,
        );
  if (caretaker === undefined) return rejectBattleCommand(before, "Pounder 轰炸缺有效看守人记录");
  const outcome = resolvePounderIBombardment(
    roll,
    caretaker,
    {
      survivalist: target("survivalist"),
      tavern: target("tavern"),
      sanitarium: target("sanitarium"),
      abbey: target("abbey"),
      graveyard: target("graveyard"),
      guild: target("guild"),
      blacksmith: target("blacksmith"),
      nomadWagon: target("nomadWagon"),
    },
    readPounderThreatContext(before)!.threats.hamlet.heroDamage,
  );
  d = { ...d, cursor: d.cursor + 1 };
  const events = [
    ...result.events,
    {
      type: "dungeonUpdated" as const,
      message: `Bombardment ${readPounderThreatContext(before)!.level === 1 ? "I" : readPounderThreatContext(before)!.level === 2 ? "II" : "III"}：d10 ${roll} → ${outcome.building}，${outcome.effect === "damageHero" ? `${outcome.heroId}受到${outcome.damage}伤害` : outcome.effect === "downgradeBuilding" ? `建筑降至${outcome.level}级` : outcome.reason === "caretaker" ? "看守人在场，轰炸无效" : "建筑已处于最低等级"}`,
    },
  ];
  if (outcome.effect === "downgradeBuilding") {
    const key = upgradableBuildings.find((b) => b === outcome.building);
    if (!key) return rejectBattleCommand(before, "Pounder 不能降低未定义等级的建筑");
    d = { ...d, buildingLevels: { ...d.buildingLevels, [key]: outcome.level } };
  }
  if (outcome.effect === "damageHero") {
    const victim = d.heroes.find((hero) => hero.id === outcome.heroId);
    if (!victim?.attributesVerified)
      return rejectBattleCommand(before, "Pounder 轰炸缺核准英雄属性");
    // 村庄轰炸直接伤害，无攻击掷骰；由统一生命处理保留死门骰与被动。
    const hurt = triggerDungeonPassive(d, result.state.seed, [outcome.heroId], {
      type: "stress",
      amount: 0,
      woundAmounts: [outcome.damage, ...passiveDamageWounds(victim)],
    });
    if (hurt.status === "refused") return rejectBattleCommand(before, hurt.reason);
    d = hurt.dungeon;
    events.push(...hurt.events);
    const passive = triggerDungeonPassive(d, result.state.seed, [outcome.heroId], "damageTaken");
    if (passive.status === "refused") return rejectBattleCommand(before, passive.reason);
    d = passive.dungeon;
    events.push(...passive.events);
    d = syncCombat(d, outcome.heroId);
    if (d.heroes.some((hero) => hero.dead || hero.stress === 10)) {
      const settled = resolveDungeonPressure({
        ...result.state,
        dungeon: { ...d, phase: "blockedPressure", pressureSource: "hamletThreat" },
      });
      return {
        ...settled,
        state: { ...settled.state, dungeon: syncCombat(settled.state.dungeon!, outcome.heroId) },
        events: [...events, ...settled.events],
      };
    }
  }
  return { ...result, state: { ...result.state, dungeon: d }, events };
}

function syncCombat(d: DungeonState, heroId: string): DungeonState {
  return {
    ...d,
    heroes: d.heroes.map((hero) =>
      hero.id === heroId && hero.combat
        ? {
            ...hero,
            combat: {
              ...hero.combat,
              wounds: hero.wounds!,
              stress: hero.stress,
              dead: hero.dead ?? false,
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
        : hero,
    ),
  };
}
