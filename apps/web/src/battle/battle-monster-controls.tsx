import { monsterSkillOptions } from "./battle-command-options";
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
  formal,
  battle,
  actor,
  action,
  frozen,
  quickBattle,
  optionalActions,
  monsterCard,
  monsterSkill,
  intended,
  planVisible,
  entityName,
  send,
}: {
  readonly formal: boolean;
  readonly battle: BattleState;
  readonly actor: BattleEntity | undefined;
  readonly action: PreparedMonsterAction | null | undefined;
  readonly frozen: boolean;
  readonly quickBattle: boolean;
  readonly optionalActions: readonly string[];
  readonly monsterCard: DisplayMonsterCard | undefined;
  readonly monsterSkill: (MonsterSkillView & { readonly name?: string | undefined }) | undefined;
  readonly planVisible: boolean;
  readonly intended?: readonly string[] | undefined;
  readonly entityName: (id: string) => string;
  readonly send: (command: Command) => void;
}) {
  const rule = monsterSkill?.rules;
  const attack = rule?.coreAttack ?? rule?.wealdAttack ?? rule?.warrensAttack;
  const target = action && battle.entities.find((e) => e.id === action.targetId);
  return (
    <>
      {actor && (!formal || !frozen) && battle.pending?.type !== "turnStartProvision" && (
        <div className="monster-plan" aria-label="怪物行动进度">
          <ol>
            {["选招与目标", "定位", "结算"].map((label, i) => (
              <li
                key={label}
                aria-current={i === (!action ? 0 : action.positioned ? 2 : 1) ? "step" : undefined}
              >
                {label}
              </li>
            ))}
          </ol>
          {formal && action && !frozen && !!optionalActions.length && (
            <span className="optional-actions">掷骰前可用{optionalActions.join("、")}</span>
          )}
          {action &&
            !planVisible &&
            (formal ? (
              <div className="monster-roll">
                <b>{monsterSkill?.name ?? "技能 " + action.skillSlot}</b>
                <span>
                  {" "}
                  →{" "}
                  {intended?.length
                    ? intended.map(entityName).join("、")
                    : entityName(action.targetId)}
                </span>
              </div>
            ) : (
              <span>
                {attack && "damage" in attack && attack.damage !== undefined && (
                  <strong>
                    卡面伤害 {attack.damage} / 暴击 {attack.criticalDamage} · 未计修正 ·
                  </strong>
                )}
                {action.selectionRoll === null ? "固定技能" : "选招 d10 = " + action.selectionRoll}
                {" · "}技能 {action.skillSlot} → {!action.positioned ? "待定位，可能波及 " : ""}
                {intended?.length
                  ? intended.map(entityName).join("、")
                  : entityName(action.targetId)}
                {monsterSkill?.name && " · " + monsterSkill.name}
                {" · "}
                自身 {actor.areaId} 区
                {target && target.id !== actor.id && " · 目标 " + target.areaId + " 区"}
                {action.positioned && " · 已定位"}
                {!frozen && !!optionalActions.length && (
                  <strong className="optional-actions">
                    {" "}
                    · 掷骰前可用{optionalActions.join("、")}
                  </strong>
                )}
              </span>
            ))}
        </div>
      )}
      {!frozen && actor && (
        <div className="monster-controls">
          {!quickBattle &&
            !isInvokingMonster(battle, actor.id) &&
            battle.monsters?.find((c) => c.id === actor.monsterCardId)?.stanceGroups && (
              <button
                onClick={() => send({ type: "autoMonsterTurn", actorId: actor.id })}
                title="按姿态 d10 自动选招、定位并结算；需要你选落点时会停下来"
              >
                {action ? "自动完成怪物回合" : "怪物自动回合"}
              </button>
            )}
          {!formal && <MonsterStep actor={actor} battle={battle} action={action} send={send} />}
        </div>
      )}
      {monsterCard && monsterSkill && (
        <details
          className="monster-skill-reference"
          key={actor?.id + "-" + monsterSkill.slot}
          open={!formal}
          onToggle={(event) => {
            if (formal && event.currentTarget.open)
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
          }}
        >
          <summary>查看怪物原卡与技能</summary>
          {formal && action && (
            <small>
              {action.selectionRoll === null ? "固定技能" : "选招 d10 · " + action.selectionRoll}
              {attack && "damage" in attack && attack.damage !== undefined && (
                <>
                  {" "}
                  · 卡面伤害 {attack.damage} / 暴击 {attack.criticalDamage}（未计修正）
                </>
              )}
            </small>
          )}
          <div>
            <MonsterCardFace monsterCardId={monsterCard.id} size="md" />
            <SkillCardText
              name={monsterSkill.name ?? `技能位 ${monsterSkill.slot}`}
              level={monsterCard.level ?? 1}
              lines={monsterSkill.lines ?? []}
            />
          </div>
        </details>
      )}
    </>
  );
}

export function MonsterStep({
  actor,
  battle,
  action,
  send,
}: {
  actor: BattleEntity;
  battle: BattleState;
  action: PreparedMonsterAction | null | undefined;
  send: (command: Command) => void;
}) {
  if (!action)
    return (
      <button onClick={() => send({ type: "prepareMonsterAction", actorId: actor.id })}>
        {isInvokingMonster(battle, actor.id)
          ? "按 The Invokers 移动"
          : battle.monsters
                ?.find((c) => c.id === actor.monsterCardId)
                ?.skills.some((s) => s.target === "Self")
            ? "怪物选招／执行自身技能"
            : "怪物选招与选目标"}
      </button>
    );
  return !action.positioned ? (
    <button onClick={() => send({ type: "moveMonsterToRange", actorId: actor.id })}>
      怪物移动到射程
    </button>
  ) : (
    <button
      onClick={() =>
        send({
          type: "playMonsterSkill",
          ...monsterSkillOptions,
          actorId: actor.id,
          targetId: action.targetId,
          skillSlot: action.skillSlot,
        })
      }
    >
      结算怪物技能
    </button>
  );
}
