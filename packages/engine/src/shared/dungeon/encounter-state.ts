import { readFinalFormSequence } from "../../core/bosses/final/final-form-sequence";
import type { BattleEntity, BattleState } from "../battle/battle";
import type { GameState } from "../core/command";
import type { SkillStance, SkillTargetSide } from "../../core/heroes/hero-skill";

export const STANCES: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

/** 单场遭遇的先攻、轮次和回合。战役的胜败由地牢流程判定。 */
export type EncounterState = {
  readonly round: number;
  readonly deck: readonly SkillTargetSide[];
  readonly actedIds: readonly string[];
  readonly darkestBossActions?: Readonly<Record<string, number>>;
  readonly swinePrinceActions?: number;
  readonly vvulfActions?: number;
  readonly turn:
    | { readonly type: "awaitingInitiative" }
    | {
        readonly type: "hero";
        readonly actorId: string;
        readonly actions: number;
        readonly usedSkillIds: readonly string[];
        /** 第一行动停在无空间区域后，下一行动必须移动离开。 */
        readonly mustMove?: boolean;
      }
    | { readonly type: "monster"; readonly actorId: string }
    /** 此处只记录单场全灭与同时全灭。 */
    | {
        readonly type: "halted";
        readonly reason: "heroesDefeated" | "mutualWipeout";
        readonly monstersDefeated: boolean;
      }
    | { readonly type: "finished"; readonly outcome: "victory" | "retreat" };
};

export type EncounterCommand =
  | {
      readonly type: "startBattle";
      readonly coveShanties?: BattleState["coveShanties"];
      readonly wealdUnprepared?: true;
      readonly wealdPrecious?: true;
      readonly wealdAbyssalPuff?: true;
      readonly wealdOurs?: true;
      readonly wealdClearingHeroes?: true;
      readonly wealdClearingMonsters?: true;
      readonly wealdWhisperingWoods?: true;
    }
  | { readonly type: "drawInitiative" }
  | {
      readonly type: "changeStance";
      readonly actorId: string;
      readonly direction: "forward" | "backward";
    }
  /** 沙盒手动确认回合边界，不代替尚未接入的怪物 AI。 */
  | { readonly type: "finishMonsterTurn"; readonly actorId: string };

/** 换姿态只移动姿态轨。减员后相邻格可以为空。 */
export function readStanceChange(battle: BattleState, direction: "forward" | "backward") {
  const turn = battle.encounter?.turn;
  if (
    turn?.type !== "hero" ||
    turn.mustMove ||
    turn.actions < 1 ||
    battle.pending ||
    battle.shuffleIntents.length
  )
    return;
  const actor = battle.entities.find((e) => e.id === turn.actorId && !e.dead);
  if (!actor?.stance) return;
  const stance = STANCES[STANCES.indexOf(actor.stance) + (direction === "forward" ? -1 : 1)];
  if (!stance) return;
  const other = battle.entities.find((e) => e.side === "hero" && !e.dead && e.stance === stance);
  return { actor, from: actor.stance, stance, other };
}

export type EncounterEvent = {
  readonly type:
    | "roundStarted"
    | "turnStarted"
    | "turnEnded"
    | "initiativeDiscarded"
    | "stanceChanged"
    | "casualtyRemoved"
    | "battleHalted"
    | "battleFinished";
  readonly message: string;
  readonly round: number;
  readonly actorId?: string;
  readonly stanceChange?: {
    readonly from: SkillStance;
    readonly to: SkillStance;
    readonly otherId?: string;
  };
  readonly side?: SkillTargetSide;
  readonly outcome?: "victory" | "retreat";
  readonly monstersDefeated?: boolean;
  readonly haltReason?: "heroesDefeated" | "mutualWipeout";
};

export function currentFinalActor(state: GameState) {
  return state.dungeon?.finalFormSequence?.status === "fighting"
    ? readFinalFormSequence(state)?.current?.actor
    : undefined;
}

export function encounterEvent(
  battle: BattleState,
  type: EncounterEvent["type"],
  message: string,
): EncounterEvent {
  return { type, message, round: battle.encounter!.round };
}

export function encounterSkillProblem(
  battle: BattleState,
  actorId: string,
  skillId: string,
): string | null {
  if (!battle.encounter) return null;
  if (battle.shuffleIntents.length > 0) return "位移意图尚未应用，不能继续遭遇战";
  const turn = battle.encounter.turn;
  if (turn.type !== "hero" || turn.actorId !== actorId || turn.actions <= 0)
    return "当前不是这名英雄的行动回合";
  if (turn.usedSkillIds.includes(skillId)) return "本回合已成功使用该技能";
  if (turn.mustMove) return "必须用下一行动离开无空间区域";
  return null;
}

/** 技能前后死亡差集；位移待选时保存，续接只应用一次。 */
export function newlyDefeatedIds(battle: BattleState, entities: readonly BattleEntity[]): string[] {
  return entities
    .filter(
      (entity) => entity.dead && !battle.entities.find((before) => before.id === entity.id)!.dead,
    )
    .map((entity) => entity.id);
}
