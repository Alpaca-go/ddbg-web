import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { finishTurn } from "../../../shared/dungeon/encounter";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import type { SkillStance } from "../../../core/heroes/hero-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import { COVE_DROWNED_CREW_I_CONTENT } from "./drowned-crew-i-content";
import { DROWNED_CREW_I_SCRIPT_ID } from "./drowned-crew-i-content";

const DROWNED_CREW_SCRIPT_IDS = new Set([
  DROWNED_CREW_I_SCRIPT_ID,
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

const PREFERRED_SUMMON_STANCES = COVE_DROWNED_CREW_I_CONTENT.anchormanSummonStances;

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function drownedCrewBossEntity(battle: BattleState): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) =>
    DROWNED_CREW_BOSS_CARD_IDS.has(entity.monsterCardId ?? ""),
  );
}

function anchormanInPlay(battle: BattleState): boolean {
  return livingMonsters(battle).some((entity) =>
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

function readMonsterCard(battle: BattleState, cardId: string): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === cardId);
  if (!card || card.verification.unverified) return null;
  if (!Number.isInteger(card.life) || card.life < 1) return null;
  return card;
}

function vacantAnchormanStances(battle: BattleState, cardId: string): SkillStance[] {
  const occupied = new Set(
    livingMonsters(battle)
      .filter((entity) => entity.monsterCardId === cardId)
      .map((entity) => entity.stance),
  );
  return PREFERRED_SUMMON_STANCES.filter((stance) => !occupied.has(stance));
}

function stanceAreaId(battle: BattleState, stance: SkillStance): string | null {
  const hero = battle.entities.find(
    (entity) => entity.side === "hero" && !entity.dead && entity.stance === stance,
  );
  return hero?.areaId ?? battle.entities.find((e) => e.side === "hero" && !e.dead)?.areaId ?? null;
}

export function drownedCrewAllHandsShouldReplaceSkill(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  if (!battle?.encounter) return false;
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !DROWNED_CREW_SCRIPT_IDS.has(scriptId)) return false;
  if (anchormanInPlay(battle)) return false;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  const boss = drownedCrewBossEntity(battle);
  if (!actor || !boss || actor.id !== boss.id || actor.dead) return false;
  const script = getBossScript(scriptId);
  if (!script) return false;
  return !!readSummonPlan(script);
}

/** boss_ability:p016–p018：无 Anchorman 时召唤同级 Anchorman，代替本回合 Skill。 */
export function applyDrownedCrewAllHandsSummon(state: GameState, actorId: string): ApplyResult {
  const battle = state.battle;
  if (!battle) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !DROWNED_CREW_SCRIPT_IDS.has(scriptId)) {
    return rejectBattleCommand(state, "All Hands On Deck 仅适用于 Drowned Crew Boss 战（R-048）");
  }
  const turn = battle.encounter?.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId) {
    return rejectBattleCommand(state, "All Hands On Deck 须于 Drowned Crew 怪物回合执行");
  }
  const boss = drownedCrewBossEntity(battle);
  if (!boss || boss.id !== actorId) {
    return rejectBattleCommand(state, "仅 Drowned Crew 实体可执行 All Hands On Deck（R-048）");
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
    return rejectBattleCommand(state, "Drowned Crew 召唤计划未声明（R-048）");
  }
  const card = readMonsterCard(battle, plan.summonMonsterCardId);
  if (!card) {
    return rejectBattleCommand(
      state,
      `Drowned Crew 缺少已核实 ${plan.summonMonsterCardId}（R-048）`,
    );
  }
  const vacant = vacantAnchormanStances(battle, plan.summonMonsterCardId);
  const fixedStance = vacant[0];
  if (!fixedStance) {
    return rejectBattleCommand(state, "All Hands On Deck：无可用怪物姿态占位（R-048）");
  }
  const areaId = stanceAreaId(battle, fixedStance);
  if (!areaId) {
    return rejectBattleCommand(state, "All Hands On Deck：召唤区域未解析（R-048）");
  }
  const dodge =
    (card as MonsterCardView & { readonly dodge?: number }).dodge ??
    (card as { readonly dodge?: number }).dodge ??
    0;
  const entity: BattleEntity = {
    id: `boss:drowned-crew:summon:${battle.entities.length}`,
    side: "monster",
    hero: null,
    monsterCardId: card.id,
    life: card.life,
    dodge,
    areaId,
    stance: fixedStance,
    stanceSlots: 1,
    shuffleResist: monsterShuffleResist(card),
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  };
  const nextBattle = {
    ...battle,
    entities: [...battle.entities, entity],
    monsterAction: null,
    monsters: battle.monsters?.some((entry) => entry.id === card.id)
      ? battle.monsters
      : [...(battle.monsters ?? []), card],
  };
  return finishTurn({ ...state, battle: nextBattle }, actorId, [
    {
      type: "dungeonUpdated",
      message: `Drowned Crew · All Hands On Deck：召唤 ${card.id} → ${fixedStance}（${script.displayName}）`,
    },
  ]);
}
