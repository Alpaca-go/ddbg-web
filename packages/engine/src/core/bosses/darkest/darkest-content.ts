import source from "../../../../../data/normalized/corebox/darkest_boss_content.json";
import {
  darkestBossContentSchema,
  finalBattlePlanForQuest,
} from "../../../../../data/src/core/bosses/darkest/darkest-boss-content";
import type { GameState } from "../../../shared/core/command";
import type { DungeonState } from "../../../shared/dungeon/dungeon";

const content = darkestBossContentSchema.parse(source);
const plans = new Map<string, ReturnType<typeof finalBattlePlanForQuest>>();

export function isDarkestQuest(
  id: string | undefined,
): id is "quest:p016" | "quest:p017" | "quest:p018" {
  return ["quest:p016", "quest:p017", "quest:p018"].includes(id ?? "");
}

export function readDarkestBossEncounter(questId: string | undefined) {
  const encounter = content.encounters.find((e) => e.questId === questId);
  return encounter ? structuredClone(encounter) : undefined;
}

/** 高频的入场身份检查只返回卡号。目录中的行动和技能记录不向外暴露。 */
export function readDarkestMidBossRequiredCombatCardIds(questId: string): readonly string[] {
  const encounter = content.encounters.find((e) => e.questId === questId);
  return encounter?.actors.map((actor) => actor.cardId) ?? [];
}

/** 普通守卫战不算Boss胜利；Templars必须两只均已击败。 */
export function darkestBossVictoryAfterEncounter(state: GameState): boolean {
  const d = state.dungeon,
    b = state.battle;
  const encounter = content.encounters.find((e) => e.questId === d?.questDistribution?.questId);
  const turn = b?.encounter?.turn;
  if (!d?.darkest || !encounter || !b || turn?.type !== "finished" || turn.outcome !== "victory")
    return false;
  return encounter.actors.every((a) => {
    const entities = b.entities.filter((e) => e.side === "monster" && e.monsterCardId === a.cardId);
    return entities.length > 0 && entities.every((e) => e.dead);
  });
}

/** 只生成准备计划；不跳过回村、发XP或替玩家启动未接入的最终战。 */
export function readFinalBattlePlanAfterDarkestVictory(d: DungeonState) {
  if (
    !["inHamlet", "inBattle"].includes(d.phase) ||
    !d.darkest ||
    !d.bossQuestVictory ||
    !d.questSummary?.awarded ||
    d.hamletReturn?.phase !== "complete" ||
    d.questSummary.questId !== d.questDistribution?.questId
  )
    return undefined;
  const questId = d.questSummary.questId;
  if (!content.encounters.some((e) => e.questId === questId)) return undefined;
  let plan = plans.get(questId);
  if (!plan) {
    plan = finalBattlePlanForQuest(content, questId);
    plans.set(questId, plan);
  }
  return structuredClone(plan);
}
