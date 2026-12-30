import { rejectBattleCommand } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { finishTurn } from "../../../shared/dungeon/encounter-turn-end";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import { applyDrownedCrewShantiesOnMonsterSpawn } from "./drowned-crew-shanties-runtime";
import {
  chooseRulebook31Summon,
  summonMonsterRulebook31,
  summonStanceAreaId,
} from "../../../shared/battle/battle-monster-summon";

const DROWNED_CREW_SCRIPT_IDS = new Set([
  "boss:cove:drowned-crew:1",
  "boss:cove:drowned-crew:2",
  "boss:cove:drowned-crew:3",
]);

const DROWNED_CREW_BOSS_CARD_IDS = new Set([
  "monster_large:cove:p009",
  "monster_large:cove:p010",
  "monster_large:cove:p011",
]);

const ANCHORMAN_CARD_IDS = new Set([
  "monster_medium:cove:p029",
  "monster_medium:cove:p030",
  "monster_medium:cove:p031",
]);

function drownedCrewBossEntityId(battle: GameState["battle"]) {
  return battle?.entities.find(
    (entity) =>
      entity.side === "monster" &&
      !entity.dead &&
      DROWNED_CREW_BOSS_CARD_IDS.has(entity.monsterCardId ?? ""),
  )?.id;
}

function anchormanInPlay(battle: NonNullable<GameState["battle"]>): boolean {
  return battle.entities.some(
    (entity) =>
      !entity.dead &&
      entity.side === "monster" &&
      ANCHORMAN_CARD_IDS.has(entity.monsterCardId ?? ""),
  );
}

function readSummonPlan(script: BossScriptDefinition): BossSummonOk["value"] | null {
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "allHandsOnDeck",
  });
  if (result.status !== "ok") return null;
  return result.value;
}

export function drownedCrewAllHandsShouldReplaceSkill(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  if (!battle?.encounter) return false;
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !DROWNED_CREW_SCRIPT_IDS.has(scriptId)) return false;
  if (anchormanInPlay(battle)) return false;
  const bossId = drownedCrewBossEntityId(battle);
  if (!bossId || bossId !== actorId) return false;
  const script = getBossScript(scriptId);
  if (!script) return false;
  return !!readSummonPlan(script);
}

/** 开战部署同级 Drowned Anchorman 到 Ranged 姿态区域；先攻由随后的首轮建牌一并纳入。 */
export function applyDrownedCrewBattleStart(state: GameState): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !DROWNED_CREW_SCRIPT_IDS.has(scriptId)) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  if (!drownedCrewBossEntityId(battle)) return { state, events: [] };
  if (anchormanInPlay(battle)) return { state, events: [] };
  const plan = readSummonPlan(script);
  if (!plan || plan.miniaturePlacement !== "stanceArea") return { state, events: [] };
  const rangedAreaId = summonStanceAreaId(battle, "ranged");
  return summonMonsterRulebook31(state, plan.summonMonsterCardId, {
    entityId: `boss:drowned-crew:summon:${battle.entities.length}`,
    ...(rangedAreaId ? { targetAreaId: rangedAreaId } : {}),
    logLabel: `Drowned Crew · 开战部署 Anchorman（${script.displayName}）`,
  });
}

/** boss_ability:p016–p018：无 Anchorman 时召唤同级 Anchorman，代替本回合 Skill。 */
export function applyDrownedCrewAllHandsSummon(state: GameState, actorId: string): ApplyResult {
  const battle = state.battle;
  if (!battle) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !DROWNED_CREW_SCRIPT_IDS.has(scriptId)) {
    return rejectBattleCommand(state, "All Hands On Deck 仅适用于 Drowned Crew Boss 战");
  }
  const turn = battle.encounter?.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId) {
    return rejectBattleCommand(state, "All Hands On Deck 须于 Drowned Crew 怪物回合执行");
  }
  const bossId = drownedCrewBossEntityId(battle);
  if (!bossId || bossId !== actorId) {
    return rejectBattleCommand(state, "仅 Drowned Crew 实体可执行 All Hands On Deck");
  }
  if (anchormanInPlay(battle)) {
    return rejectBattleCommand(
      state,
      "All Hands On Deck：场上已有 Drowned Anchorman，instead of using a Skill 不适用",
    );
  }
  const script = getBossScript(scriptId)!;
  const plan = readSummonPlan(script);
  if (!plan || plan.miniaturePlacement !== "stanceArea") {
    return rejectBattleCommand(state, "Drowned Crew 召唤计划未声明");
  }
  const summoned = summonMonsterRulebook31(state, plan.summonMonsterCardId, {
    entityId: `boss:drowned-crew:summon:${battle.entities.length}`,
    logLabel: `Drowned Crew · All Hands On Deck（${script.displayName}）`,
    withInitiative: true,
  });
  if (summoned.events.some((event) => event.type === "commandRefused")) return summoned;
  const pending = summoned.state.battle?.pending;
  if (pending?.type === "rulebook31Summon") {
    return {
      ...summoned,
      state: {
        ...summoned.state,
        battle: {
          ...summoned.state.battle!,
          monsterAction: null,
          pending: { ...pending, finishDrownedCrewTurn: actorId },
        },
      },
    };
  }
  return finishDrownedCrewSummon(state, summoned, actorId);
}

export function chooseDrownedCrewSummon(
  state: GameState,
  optionId: string,
  actorId: string,
): ApplyResult {
  const summoned = chooseRulebook31Summon(state, optionId);
  if (summoned.events.some((event) => event.type === "commandRefused")) return summoned;
  return finishDrownedCrewSummon(state, summoned, actorId);
}

function finishDrownedCrewSummon(before: GameState, summoned: ApplyResult, actorId: string) {
  const battle = summoned.state.battle!;
  const applied = applyDrownedCrewShantiesOnMonsterSpawn(before, {
    ...summoned,
    state: { ...summoned.state, battle: { ...battle, monsterAction: null } },
  });
  if (applied.events.some((event) => event.type === "commandRefused")) return applied;
  return finishTurn(applied.state, actorId, applied.events);
}
