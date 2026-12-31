import { dungeonThreatHint } from "./threat-brief";
import { useEffect, useRef } from "react";
import { focusNewDecision } from "./focus-new-decision";
import { initialThreatCommand } from "../campaign-options";
import { getBossScript } from "@ddbg/engine";
import type { ContentPackId, DungeonState } from "@ddbg/engine";
import type { DungeonDispatch } from "../view-props";
import { needsInitialThreat } from "../initial-threat";

function locationBossPoolBlurb(
  packs: readonly ContentPackId[] | undefined,
  warrensBosses: boolean,
): string {
  const parts = ["遗迹"];
  if (packs?.includes("weald")) parts.push("荒野");
  if (packs?.includes("cove")) parts.push("海湾");
  if (warrensBosses) parts.push("兽窟");
  return `将${parts.join("、")}的同级首领描述卡洗入同一堆，抽取本幕的迫近威胁。`;
}

export function ExpeditionStartActions({
  dungeon,
  formal,
  pending,
  dispatch,
}: {
  readonly dungeon: DungeonState;
  readonly formal: boolean;
  readonly pending: boolean;
  readonly dispatch: DungeonDispatch;
}) {
  const missing = formal && needsInitialThreat(dungeon);
  const start = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (formal && !pending) focusNewDecision(start.current);
  }, [formal, pending, missing]);
  const packs = dungeon.contentPacks;
  const command = initialThreatCommand(dungeon);
  const unavailable = dungeon.bossLocationSources && !!dungeon.unregisteredImminentThreatHold;
  const upgrades = dungeon.heroes.flatMap((h) =>
    (h.nextQuestSkillUpgrades ?? []).flatMap((u) => {
      const skill = dungeon.battleCatalog?.skills.find((s) => s.id === u.temporarySkillId);
      return skill && h.skillIds?.includes(skill.id)
        ? [skill.name + " " + (skill.level === 2 ? "II" : "III")]
        : [];
    }),
  );
  const threat = dungeon.activeBossThreatScriptId
    ? getBossScript(dungeon.activeBossThreatScriptId)
    : undefined;
  const hint = formal && threat && !unavailable ? dungeonThreatHint(dungeon) : undefined;
  const unavailableName =
    dungeon.imminentThreatDescriptionCardId === "boss_ability:weald:p001"
      ? "Shrieker I"
      : dungeon.imminentThreatDescriptionCardId === "boss_ability:weald:p007"
        ? "Brigand Pounder I"
        : "已确定";
  return (
    <div
      ref={start}
      data-testid="expedition-start-actions"
      data-waiting={pending}
      data-threat={missing}
      role="group"
      aria-label="领取开局补给"
      tabIndex={-1}
    >
      {missing && (
        <div data-testid="initial-threat-setup">
          <p>
            {command.locationBosses
              ? locationBossPoolBlurb(packs, !!command.warrensLevelOneBosses)
              : "从首领描述卡中抽取本幕威胁，查看它对任务的影响。"}
          </p>
          <button disabled={pending} onClick={() => dispatch(command)}>
            抽取迫近威胁
          </button>
        </div>
      )}
      {formal && dungeon.imminentThreatDescriptionCardId && (threat || unavailable) && (
        <p data-testid="initial-threat-result">
          迫近威胁：{threat?.displayName ?? unavailableName}
          {hint && <small>{hint}</small>}
        </p>
      )}
      {upgrades.length > 0 && <p>铁匠强化已装备 · {upgrades.join("、")}</p>}
      {unavailable && <p role="status">抽到的 Boss 尚未开放，已保留抽取结果，可保存战役。</p>}
      {!pending && (
        <button
          disabled={pending || missing || unavailable}
          onClick={() => dispatch({ type: "rollDungeonProvisions" })}
        >
          掷开局补给骰
        </button>
      )}
    </div>
  );
}
