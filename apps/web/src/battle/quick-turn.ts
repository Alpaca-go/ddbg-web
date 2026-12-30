import {
  battleProvisionEffects,
  coreTrinketFreeActions,
  type ApplyResult,
  type Command,
  type GameState,
} from "@ddbg/engine";
import { monsterSkillOptions } from "./battle-command-options";

/** 只续接本次点击对应的操作。不看下一张先攻，不预掷，也不从读档或渲染中启动。 */
export function nextQuickStep(
  before: GameState,
  command: Command,
  { state, events, pendingChoice }: ApplyResult,
): Command | undefined {
  const { battle: b, dungeon: d } = state;
  const turn = b?.encounter?.turn;
  if (
    !b ||
    !turn ||
    (turn.type !== "hero" && turn.type !== "monster") ||
    events.some((e) => e.type === "commandRefused") ||
    d?.pending ||
    d?.campaignFailure ||
    d?.campaignVictory ||
    d?.deathTrinketChoice ||
    d?.replacementPreparation ||
    state.trinketChoice ||
    state.inventoryOverflowHold ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    b.skillPrefix
  )
    return;
  const supplies = b.provisions?.some((p) => battleProvisionEffects(p).length > 0);
  if (command.type === "drawInitiative") {
    // 唯一可以代为确认的窗口。即使补给主效果已满，仍可能主动使用并触发被动。
    const pending = b.pending;
    if (
      pending?.type !== "turnStartProvision" ||
      pending.actorId !== turn.actorId ||
      supplies ||
      !b.provisionWindows ||
      pendingChoice?.id !== pending.choice.id ||
      pending.choice.options.length !== 1 ||
      pending.choice.options[0]?.id !== "continue"
    )
      return;
    return { type: "resolveChoice", choiceId: pending.choice.id, optionId: "continue" };
  }
  if (b.pending || pendingChoice || turn.type !== "monster") return;
  const previous = before.battle?.encounter?.turn;
  if (
    previous?.type !== "monster" ||
    turn.actorId !== previous.actorId ||
    before.battle?.encounter?.round !== b.encounter?.round
  )
    return;
  const { actorId } = turn;
  const selected = b.monsterAction;
  if (command.type === "resolveChoice") {
    const window = before.battle?.pending;
    if (
      window?.type === "turnStartProvision" &&
      command.choiceId === window.choice.id &&
      command.optionId === "continue" &&
      !selected
    )
      return { type: "prepareMonsterAction", actorId };
    return;
  }
  if (
    (command.type !== "prepareMonsterAction" && command.type !== "moveMonsterToRange") ||
    command.actorId !== actorId ||
    selected?.actorId !== actorId
  )
    return;
  if (!selected.positioned)
    return command.type === "prepareMonsterAction"
      ? { type: "moveMonsterToRange", actorId }
      : undefined;
  if (supplies || coreTrinketFreeActions(state).some((action) => !action.problem)) return;
  return {
    type: "playMonsterSkill",
    ...monsterSkillOptions,
    actorId,
    targetId: selected.targetId,
    skillSlot: selected.skillSlot,
  };
}
