import {
  isInvokingMonster,
  type BattleEntity,
  type BattleState,
  type Command,
  type MonsterSkillView,
  type PreparedMonsterAction,
} from "@ddbg/engine";
import { MonsterCardFace } from "../card-art/monster-card-face";
import { SkillCardText } from "./skill-card-text";

type DisplayMonsterCard = {
  readonly id: string;
  readonly level?: number | undefined;
  readonly skills: readonly (MonsterSkillView & { readonly name?: string | undefined })[];
};

export function BattleMonsterControls({
  battle,
  actor,
  action,
  frozen,
  monsterCard,
  monsterSkill,
  entityName,
  send,
}: {
  readonly battle: BattleState;
  readonly actor: BattleEntity | undefined;
  readonly action: PreparedMonsterAction | null | undefined;
  readonly frozen: boolean;
  readonly monsterCard: DisplayMonsterCard | undefined;
  readonly monsterSkill: (MonsterSkillView & { readonly name?: string | undefined }) | undefined;
  readonly entityName: (id: string) => string;
  readonly send: (command: Command) => void;
}) {
  return (
    <>
      {!frozen && actor && (
        <div className="monster-controls">
          {!isInvokingMonster(battle, actor.id) &&
            battle.monsters?.find((c) => c.id === actor.monsterCardId)?.stanceGroups && (
              <button
                onClick={() => send({ type: "autoMonsterTurn", actorId: actor.id })}
                title="按姿态 d10 自动选招、定位并结算；需要你选落点时会停下来"
              >
                {action ? "自动完成怪物回合" : "怪物自动回合"}
              </button>
            )}
          {!action && (
            <button onClick={() => send({ type: "prepareMonsterAction", actorId: actor.id })}>
              {isInvokingMonster(battle, actor.id)
                ? "按 The Invokers 移动"
                : battle.monsters
                      ?.find((c) => c.id === actor.monsterCardId)
                      ?.skills.some((s) => s.target === "Self")
                  ? "怪物选招／执行自身技能"
                  : "怪物选招与选目标"}
            </button>
          )}
          {action && (
            <>
              <p>
                技能 {action.skillSlot} → {entityName(action.targetId)}
              </p>
              {!action.positioned ? (
                <button onClick={() => send({ type: "moveMonsterToRange", actorId: actor.id })}>
                  怪物移动到射程
                </button>
              ) : (
                <button
                  onClick={() =>
                    send({
                      type: "playMonsterSkill",
                      toxicMushrooms: true,
                      damageStoneWindow: true,
                      actorId: actor.id,
                      targetId: action.targetId,
                      skillSlot: action.skillSlot,
                    })
                  }
                >
                  结算怪物技能
                </button>
              )}
            </>
          )}
        </div>
      )}
      {monsterCard && monsterSkill && (
        <>
          <MonsterCardFace monsterCardId={monsterCard.id} size="md" />
          <SkillCardText
            name={monsterSkill.name ?? `技能位 ${monsterSkill.slot}`}
            level={monsterCard.level ?? 1}
            lines={monsterSkill.lines ?? []}
          />
        </>
      )}
    </>
  );
}
