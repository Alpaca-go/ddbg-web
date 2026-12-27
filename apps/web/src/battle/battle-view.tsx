import { CoreTrinketActions } from "../shared/core-trinket-actions";
import { InfectedOakAction } from "./infected-oak-action";
import { useState } from "react";
import {
  ABOMINATION_DOUBLE_FACED_SKILL_IDS,
  encounterForcesRetreatAfterRound,
  heroSkillUsesSelfTarget,
  heroMovePathLimit,
  isBossQuestId,
  readFinalFormSequence,
  readPrintedTargets,
  PROVISION_EFFECTS,
  HERO_SKILL_TRINKET_IDS,
  readCoveSampleAction,
  readCovePurifySignAction,
  readCoveShipwreckSearchAction,
  readCoveCleanseTaintedTrinketAction,
} from "@ddbg/engine";
import type { Command, SkillStance, ProvisionEffect, GameState, GameEvent } from "@ddbg/engine";
import { battleData } from "virtual:battle-data";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import type { SandboxLayout } from "./battle-store";
import { battleStep } from "./battle-step";
import { HeroSkillCardFace } from "../card-art/hero-skill-card-face";
import { SkillCardText } from "./skill-card-text";
import { SkillRequirements } from "./skill-requirements";
import { humanizeChoiceOptionLabel } from "../shared/choice-display-label";
import { provisionLabels, provisionEffectLabels } from "../shared/provision-labels";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import { BattleActionsSurface } from "../tabletop/sections/battle-actions-surface";
import { resolveBattleRoomTileId } from "./resolve-battle-room-tile-id";
import { BattleAreaBoard } from "./battle-area-board";
import { BattleMonsterControls } from "./battle-monster-controls";
import { BattleEventLog } from "./battle-event-log";

import {
  coveBossDisplayCards,
  type MonsterDisplayEntry,
} from "../shared/resolve-monster-skill-display";

const stances: SkillStance[] = ["aggressive", "defensive", "ranged", "support"];
export function BattleView({
  game,
  dispatch,
  reset = () => {},
  layout,
  events,
  commands,
  notice,
  formal = false,
}: {
  game: GameState;
  dispatch: (command: Command) => void;
  reset?: (seed: number, layout: SandboxLayout) => void;
  layout: SandboxLayout | "dungeon";
  events: readonly GameEvent[];
  commands: readonly Command[];
  notice: string;
  formal?: boolean;
}) {
  const [seed, setSeed] = useState("1");
  const [selectedLayout, setSelectedLayout] = useState<SandboxLayout>("basic");
  const [skillId, setSkillId] = useState("");
  const [targetId, setTargetId] = useState("soldier");
  const [targetAreaId, setTargetAreaId] = useState("");
  const [emptyAreaMode, setEmptyAreaMode] = useState(false);
  const [emptyAreaId, setEmptyAreaId] = useState("");
  const [selection, setSelection] = useState({ context: "", ids: [] as string[] });
  const [path, setPath] = useState<string[]>([]);
  const [provisionId, setProvisionId] = useState("");
  const [provisionTargetId, setProvisionTargetId] = useState("hero-0");
  const [provisionEffect, setProvisionEffect] = useState<ProvisionEffect>("heal");
  const battle = game.battle!;
  const formalUi = useTabletopFormalUi();
  const collectorLootPending = game.dungeon?.roomCards?.active?.tileId === "room_tile:ruins:12";
  const displayData = formal ? questBattleData : battleData;
  const displayMonsters: readonly MonsterDisplayEntry[] = [
    ...displayData.monsters,
    ...(displayData.bossMonsters ?? []),
    ...coveBossDisplayCards,
    ...(battle.monsters ?? []),
  ];
  const livingHeroes = battle.entities.filter((entity) => entity.side === "hero" && !entity.dead);
  const activeProvisionTargetId = livingHeroes.some((entity) => entity.id === provisionTargetId)
    ? provisionTargetId
    : (livingHeroes[0]?.id ?? "");
  const roomTileId = resolveBattleRoomTileId(game, battle.roomName ?? displayData.tileName);
  const turn = battle.encounter?.turn;
  const finalSequence = readFinalFormSequence(game);
  const bossQuestActive = Boolean(
    finalSequence ||
    (game.dungeon?.questDistribution?.questId &&
      isBossQuestId(game.dungeon.questDistribution.questId)),
  );
  const step = game.dungeon?.campaignFailure
    ? {
        label: "战役失败",
        hint:
          game.dungeon.campaignFailure === "bossQuestHeroesDefeated"
            ? "Boss 任务英雄全灭，战役结束。"
            : "驿站等待英雄不足，无法补齐队伍。",
      }
    : layout === "dungeon" && turn?.type === "halted"
      ? turn.reason === "heroesDefeated"
        ? {
            label: "英雄全灭",
            hint: bossQuestActive
              ? "先处置死者饰品，再点击「结算英雄全灭」结束战役。"
              : "先处置死者饰品，再点击「结算英雄全灭」检查驿站人数。",
          }
        : { label: "双方全灭", hint: "单场停止，无胜利或撤退奖励；保留双方全灭停点。" }
      : battleStep(battle);
  const actor =
    turn && "actorId" in turn ? battle.entities.find((e) => e.id === turn.actorId) : undefined;
  const actorArea = battle.areas.find((area) => area.id === actor?.areaId);
  const dungeonChoice = game.dungeon?.pending;
  const pending =
    game.dungeon?.deathTrinketChoice ??
    game.dungeon?.replacementPreparation?.choice ??
    battle.pending?.choice ??
    (dungeonChoice?.id.startsWith("cove-shipwreck-provision:") ? dungeonChoice : undefined);
  const pendingArea =
    battle.pending?.type === "shuffleArea" || battle.pending?.type === "monsterMove";
  const shuffled = battle.shuffleIntents[0];
  const frozen = !!pending || battle.shuffleIntents.length > 0;
  const actorSkills = displayData.skills
    .filter((s) => actor?.skillIds.includes(s.id) && battle.skills.some((c) => c.id === s.id))
    .map((s) => ({ ...s, ...battle.skills.find((c) => c.id === s.id)! }));
  const skill = actorSkills.find((s) => s.id === skillId) ?? actorSkills[0];
  const skillBack =
    actor?.form === "beast" &&
    skill &&
    Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(skill.id)
      ? skill.back_face_skill
      : null;
  const printedTargets = skill ? readPrintedTargets(skill) : undefined;
  const maxTargets = printedTargets?.kind === "exact" ? printedTargets.max : 1;
  const multiTarget = maxTargets > 1;
  const selfTarget = skill ? heroSkillUsesSelfTarget(skill) : false;
  const selectedTargetId =
    formal && !battle.entities.some((e) => !e.dead && e.id === targetId)
      ? (battle.entities.find((e) => !e.dead)?.id ?? "")
      : targetId;
  const emptyAreaSelection = emptyAreaMode && !selfTarget;
  const emptyAreas = battle.areas.filter(
    (a) => !battle.entities.some((e) => !e.dead && e.areaId === a.id),
  );
  const selectedEmptyArea = emptyAreas.find((a) => a.id === emptyAreaId) ?? emptyAreas[0];
  const selectedArea = targetAreaId || actor?.areaId || battle.areas[0]!.id;
  const selectionContext = `${battle.encounter?.round}:${actor?.id}:${skill?.id}:${selectedArea}`;
  const areaTargets = battle.entities.filter((e) => !e.dead && e.areaId === selectedArea);
  const selectedIds =
    selection.context === selectionContext
      ? selection.ids.filter((id) => areaTargets.some((e) => e.id === id))
      : [];
  const heroTurn = turn?.type === "hero" && !frozen;
  const coveQuestActions = [
    { label: "取水样（2 行动）", action: readCoveSampleAction(game) },
    { label: "净化异界印记（弃置 1 枚药水）", action: readCovePurifySignAction(game) },
    { label: "搜寻沉船（1 行动）", action: readCoveShipwreckSearchAction(game) },
    { label: "净化污染饰品（1 行动）", action: readCoveCleanseTaintedTrinketAction(game) },
  ].flatMap(({ label, action }) => (action ? [{ label, ...action }] : []));
  const altarSection = actor?.areaId === "C" || actor?.areaId === "I" ? actor.areaId : undefined;
  const canChangeStance = (direction: "forward" | "backward") => {
    const index = stances.indexOf(actor?.stance as SkillStance);
    const neighbor = stances[index + (direction === "forward" ? -1 : 1)];
    return (
      !!neighbor &&
      battle.entities.some((e) => e.side === "hero" && !e.dead && e.stance === neighbor)
    );
  };
  const action = battle.monsterAction;
  const monsterCard =
    displayMonsters.find((m) => m.id === actor?.monsterCardId && m.name) ??
    displayMonsters.find((m) => m.id === actor?.monsterCardId);
  const monsterSkill = monsterCard?.skills?.find((s) => s.slot === action?.skillSlot);
  const entityName = (id: string) => {
    const entity = battle.entities.find((e) => e.id === id);
    const duplicates = battle.entities.filter(
      (other) => other.monsterCardId && other.monsterCardId === entity?.monsterCardId,
    );
    const instance =
      duplicates.length > 1 ? ` #${duplicates.findIndex((other) => other.id === id) + 1}` : "";
    const matchedName = displayMonsters.find((m) => m.id === entity?.monsterCardId && m.name)?.name;
    return entity?.hero ?? (matchedName ? `${matchedName}${instance}` : id);
  };
  const send = (command: Command) => {
    dispatch(command);
    setPath([]);
  };
  const skillName = (id: string) =>
    displayData.skills.find((s) => s.id === id)?.name ??
    displayMonsters
      .flatMap((m) =>
        (m.skills ?? []).map((s) => ({
          id: `${m.id}:skill${s.slot}`,
          name: s.name ?? `技能位 ${s.slot}`,
        })),
      )
      .find((s) => s.id === id)?.name ??
    id;
  const turnText = !turn
    ? "尚未开始"
    : turn.type === "hero"
      ? `${entityName(turn.actorId)} · 剩余 ${turn.actions} 行动${turn.mustMove ? " · 必须移动离开" : ""}`
      : turn.type === "monster"
        ? `${entityName(turn.actorId)} · 怪物回合`
        : turn.type === "finished"
          ? turn.outcome === "victory"
            ? "胜利"
            : "第 4 轮结束：撤退"
          : turn.type === "halted"
            ? turn.reason === "mutualWipeout"
              ? "双方同次全灭：单场停止，无胜利／撤退奖励"
              : "英雄全灭：单场停止，真实任务请结算驿站人数"
            : "等待抽取先攻";
  const endpoint = path.at(-1) ?? actor?.areaId;
  const adjacent = battle.areas.find((a) => a.id === endpoint)?.adjacent ?? [];
  const stat = displayData.heroStats.find((s) => s.id === actor?.heroStatId);
  const provision =
    battle.provisions?.find((item) => item.id === provisionId) ??
    battle.provisions?.find((item) => item.face !== "tool") ??
    battle.provisions?.[0];
  const provisionEffects: readonly ProvisionEffect[] = provision
    ? PROVISION_EFFECTS[provision.face]
    : [];
  const effect = provisionEffects.includes(provisionEffect) ? provisionEffect : provisionEffects[0];
  const provisionWindow = battle.pending?.type === "turnStartProvision";
  const canUseProvision =
    !!turn &&
    (provisionWindow ||
      (!frozen &&
        (turn.type === "awaitingInitiative" ||
          turn.type === "hero" ||
          (turn.type === "monster" && !!action?.positioned))));

  return (
    <main className={`shell ${formal ? "shell--formal-battle" : ""}`}>
      <header className="topbar" hidden={formal}>
        <div>
          <p className="eyebrow">DDBG · {layout === "dungeon" ? "PHASE 3" : "PHASE 2"}</p>
          <h1>暗黑地牢桌游</h1>
          <p className="muted">
            {layout === "dungeon" ? "地牢房间战斗" : "单场战斗沙盒"} · 1–4 人轮流操作
          </p>
          {layout !== "dungeon" && (
            <>
              <a href="/?phase=3&play=1">开始地牢任务</a>{" "}
              <a href="/?phase=3">打开 Phase 3 布局与侦察沙盒</a>
            </>
          )}
        </div>
        {layout !== "dungeon" && (
          <form
            className="seed-form"
            onSubmit={(e) => {
              e.preventDefault();
              const value = Number(seed);
              if (seed.trim() && Number.isSafeInteger(value)) {
                reset(value, selectedLayout);
                setPath([]);
                setSkillId("");
                setTargetId("soldier");
                setTargetAreaId("");
                setEmptyAreaMode(false);
                setEmptyAreaId("");
                setSelection({ context: "", ids: [] });
              }
            }}
          >
            <label>
              测试布置
              <select
                aria-label="测试布置"
                value={selectedLayout}
                onChange={(e) => setSelectedLayout(e.target.value as SandboxLayout)}
              >
                <option value="basic">基础战斗</option>
                <option value="shuffle">位移选择</option>
                <option value="heal">多目标治疗</option>
                <option value="pair">Soldier + Rabble</option>
                <option value="trio">Courtier + Soldier + Rabble</option>
                <option value="formalSoldier">正式部署：3 Soldier + Rabble</option>
                <option value="formalMixed">正式部署：2 Soldier + 2 Rabble</option>
                <option value="formalBack">正式部署：2 Courtier + Soldier + Rabble</option>
              </select>
            </label>
            <label>
              种子
              <input
                aria-label="种子"
                type="number"
                step="1"
                required
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
              />
            </label>
            <button type="submit">重新布置</button>
          </form>
        )}
      </header>
      {layout === "dungeon" &&
        (!formal || turn?.type === "finished" || turn?.type === "halted") && (
          <p className="sandbox-note">
            {!formal && "真实房间部署 · 每名英雄装备三个 I 级技能；战后保留状态与补给。"}
            {(turn?.type === "finished" ||
              (turn?.type === "halted" && turn.reason === "heroesDefeated")) &&
              !game.dungeon?.campaignFailure &&
              (finalSequence?.progress.status === "awaitingDeployment" ? (
                <button onClick={() => send({ type: "deployFinalBattleForm", startBattle: true })}>
                  部署并迎战下一形态
                </button>
              ) : (
                <button onClick={() => send({ type: "finishDungeonBattle" })}>
                  {turn.type === "halted"
                    ? "结算英雄全灭"
                    : finalSequence?.progress.status === "fighting"
                      ? finalSequence.current?.id === "heartOfDarkness"
                        ? "确认最终战胜利"
                        : "确认击败当前形态"
                      : "返回地牢地图"}
                </button>
              ))}
          </p>
        )}
      {layout !== "dungeon" && (
        <p className="sandbox-note">
          {layout.startsWith("formal")
            ? "已复核起点：英雄 H/C，怪物按 Front / Back 生成；C/H 为 Cornered。测试技能选择沿用四英雄。"
            : "手动布置："}
          {layout.startsWith("formal")
            ? ""
            : layout === "heal"
              ? "Vestal 在防御位 / A，其余英雄在 B，Bone Soldier 在 C；四英雄初始伤口均为 5。种子 5 下，Crusader 移动到 A 再返回 B，抽取下一张先攻即可试用 Divine Comfort。"
              : layout === "shuffle"
                ? "Highwayman 在进攻位 / A，与 Bone Soldier 同区；Crusader / Hellion / Vestal 分别在 B / C / D。种子 5 可直接试用 Point Blank Shot。"
                : layout === "pair" || layout === "trio"
                  ? `四英雄在 A，Hellion 在远程位可试用 Breakthrough；B 区怪物为 ${layout === "pair" ? "Soldier + Rabble" : "Courtier + Soldier + Rabble"}，按列表顺序站进攻至远程位。`
                  : "四英雄在 A，Bone Soldier 在 B。"}
          光照 5。使用获批几何与卡牌；
          {!layout.startsWith("formal") && "初始位置为测试布置，不代表正式房间部署。"}
          {layout.startsWith("formal")
            ? "宝箱奖励与补给已接入；战役结算待后续阶段。"
            : "此测试布局不生成宝箱；战役结算待后续阶段。"}
        </p>
      )}
      <section className="statusbar" aria-label="战斗状态">
        {battle.infectedOakDisinfected && (
          <span data-testid="infected-oak-completed">本场橡树已消毒</span>
        )}
        <span>
          {encounterForcesRetreatAfterRound(game, 4)
            ? `第 ${battle.encounter?.round ?? "—"} 轮 / 4`
            : `第 ${battle.encounter?.round ?? "—"} 轮`}
        </span>
        {!formal && <span>光照 {battle.light}</span>}
        <strong data-testid="turn-status">{turnText}</strong>
        {frozen && (
          <span data-testid="pending-status">
            {step.label} ·{provisionWindow ? "可免费使用补给；其他行动暂不可用" : "其他行动已冻结"}
          </span>
        )}
        {formal && <span role="status">{notice}</span>}
      </section>
      {!formal && (
        <>
          <p className="step-hint" data-testid="step-hint">
            <strong>{step.label}</strong> · {step.hint}
          </p>
          <p className="notice" role="status">
            {notice}
          </p>
        </>
      )}
      <div className="workspace">
        <BattleAreaBoard
          battle={battle}
          tileName={displayData.tileName}
          roomTileId={roomTileId}
          formal={formal}
          actorId={actor?.id}
          actorAreaId={actor?.areaId}
          pending={pending}
          pendingArea={!!pendingArea}
          collectorLootPending={collectorLootPending}
          entityName={entityName}
          onSelectEntity={formalUi?.selectBattleEntity}
        />
        <BattleActionsSurface
          formal={formal}
          actorKey={`${battle.encounter?.round}:${actor?.id}`}
          heroTurn={turn?.type === "hero"}
          caption={turnText}
        >
          <h2>行动面板</h2>
          <fieldset data-action-group="provisions" disabled={!canUseProvision}>
            <legend>免费补给 · {battle.provisions?.length ?? 0}/16</legend>
            <label>
              补给
              <select
                aria-label="补给"
                value={provision?.id ?? ""}
                onChange={(event) => setProvisionId(event.target.value)}
              >
                {battle.provisions?.map((item, index) => (
                  <option key={item.id} value={item.id}>
                    {provisionLabels[item.face]} #{index + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              接收英雄
              <select
                aria-label="补给接收英雄"
                value={activeProvisionTargetId}
                onChange={(event) => setProvisionTargetId(event.target.value)}
              >
                {livingHeroes.map((entity) => (
                  <option key={entity.id} value={entity.id}>
                    {entityName(entity.id)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              效果
              <select
                aria-label="补给效果"
                value={effect ?? ""}
                onChange={(event) => setProvisionEffect(event.target.value as ProvisionEffect)}
              >
                {provisionEffects.map((effect) => (
                  <option key={effect} value={effect}>
                    {provisionEffectLabels[effect]}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!provision || !effect || !activeProvisionTargetId}
              onClick={() =>
                provision &&
                effect &&
                activeProvisionTargetId &&
                send({
                  type: "useProvision",
                  provisionId: provision.id,
                  targetId: activeProvisionTargetId,
                  effect,
                })
              }
            >
              免费使用补给
            </button>
          </fieldset>
          <CoreTrinketActions game={game} send={send} />
          {!turn && (
            <button
              disabled={frozen}
              onClick={() =>
                send({
                  type: "startBattle",
                  wealdUnprepared: true,
                  wealdPrecious: true,
                  wealdAbyssalPuff: true,
                  wealdOurs: true,
                  wealdClearingHeroes: true,
                  wealdClearingMonsters: true,
                })
              }
            >
              开始战斗
            </button>
          )}
          {game.dungeon &&
            !game.dungeon.finalFormSequence &&
            battle.entities.some(
              (h) =>
                h.side === "hero" &&
                h.dead &&
                !game.dungeon!.preparedReplacements?.some((p) => p.deadHeroId === h.id),
            ) && (
              <button
                disabled={
                  !!game.dungeon.deathTrinketChoice ||
                  !!game.dungeon.replacementPreparation ||
                  !!game.dungeon.campaignFailure ||
                  (turn?.type === "halted" && turn.reason === "heroesDefeated")
                }
                onClick={() => send({ type: "prepareReplacementHero" })}
              >
                准备驿站替补
              </button>
            )}
          {game.dungeon?.campaignFailure && (
            <p>
              {game.dungeon.campaignFailure === "bossQuestHeroesDefeated"
                ? "Boss任务英雄全灭，战役失败。"
                : game.dungeon.campaignFailure === "insufficientWaitingHeroes"
                  ? "英雄全灭，驿站等待英雄不足四人，战役失败。"
                  : "等待英雄代币耗尽，战役失败。"}
            </p>
          )}
          {!!game.dungeon?.preparedReplacements?.length && <p>替补已准备，等待战斗结束后入队。</p>}
          {turn?.type === "awaitingInitiative" && !frozen && (
            <button onClick={() => send({ type: "drawInitiative" })}>抽取先攻</button>
          )}
          {pending && (
            <fieldset className="choice" key={pending.id}>
              <legend>
                待选决策 · {pending.actorId ? entityName(pending.actorId) : "当前玩家"}
              </legend>
              <p>{pending.prompt}</p>
              {battle.pending?.type === "shuffleArea" && shuffled && (
                <p>
                  被位移：{entityName(shuffled.entityId)} · 当前区域{" "}
                  {battle.entities.find((e) => e.id === shuffled.entityId)?.areaId}
                  {battle.pending.path.length > 0 &&
                    ` · 已选路径 ${battle.pending.path.join(" → ")}`}
                </p>
              )}
              <p className="muted">{step.hint}</p>
              {pending.options.map((option) => (
                <button
                  key={option.id}
                  onClick={() =>
                    send({ type: "resolveChoice", choiceId: pending.id, optionId: option.id })
                  }
                >
                  {humanizeChoiceOptionLabel(option.label, option.id)}
                </button>
              ))}
            </fieldset>
          )}
          {!pending && battle.shuffleIntents.length > 0 && (
            <button onClick={() => send({ type: "resolveShuffles" })}>结算位移</button>
          )}
          {turn?.type === "hero" && (
            <>
              <fieldset data-action-group="move" disabled={!heroTurn}>
                {battle.coveMechanics &&
                  game.dungeon?.roomCards?.active?.tileId === "room_tile:cove:11" &&
                  altarSection &&
                  battle.areas.some((area) => area.id === altarSection && area.shamblerAltar) && (
                    <button
                      disabled={turn.mustMove || turn.actions < 1}
                      onClick={() =>
                        send({
                          type: "useShamblersAltar",
                          actorId: actor!.id,
                          tileSection: altarSection,
                        })
                      }
                    >
                      使用 Shambler 祭坛（1 行动，火把 +1）
                    </button>
                  )}
                <legend>移动 · Speed {stat?.speed}</legend>
                <p>
                  路径：{actor?.areaId}
                  {path.map((id) => ` → ${id}`).join("")}
                </p>
                <div className="button-row">
                  {adjacent.map((id) => (
                    <button
                      key={id}
                      disabled={path.length >= heroMovePathLimit(game, actor!.id)}
                      onClick={() => setPath([...path, id])}
                    >
                      前往 {id}
                    </button>
                  ))}
                </div>
                <div className="button-row">
                  <button
                    disabled={!!turn.mustMove && !path.length}
                    onClick={() => send({ type: "moveHero", actorId: actor!.id, path })}
                  >
                    {path.length ? "确认移动" : "原地移动（花1行动）"}
                  </button>
                  <button disabled={!path.length} onClick={() => setPath([])}>
                    清空路径
                  </button>
                </div>
              </fieldset>
              <fieldset data-action-group="loot" disabled={!heroTurn || turn.mustMove}>
                <legend>
                  战利品 · 金币 {battle.loot?.gold ?? 0} · 补给 {battle.provisions?.length ?? 0}/16
                </legend>
                <button
                  disabled={
                    collectorLootPending ||
                    !battle.loot?.placed.some((token) => token.areaId === actor?.areaId)
                  }
                  onClick={() => send({ type: "interactLoot", actorId: actor!.id })}
                >
                  拾取同区宝箱
                </button>
              </fieldset>
              {coveQuestActions.length > 0 && (
                <fieldset data-action-group="loot" disabled={!heroTurn}>
                  <legend>任务操作</legend>
                  {coveQuestActions.map(({ label, command, disabledReason }) => (
                    <div key={command.type}>
                      <button disabled={!!disabledReason} onClick={() => send(command)}>
                        {label}
                      </button>
                      {disabledReason && <p className="muted">{disabledReason}</p>}
                    </div>
                  ))}
                </fieldset>
              )}
              <InfectedOakAction game={game} dispatch={send} frozen={frozen} />
              {actorArea?.lootTheChest && (
                <button
                  data-action-group="loot"
                  disabled={!heroTurn || turn.mustMove || turn.actions < 2 || battle.lootChestUsed}
                  onClick={() => send({ type: "lootTreasureChest", actorId: actor!.id })}
                >
                  Loot the Chest（2行动
                  {actorArea.lootTheChestStress ? `、压力+${actorArea.lootTheChestStress}` : ""}
                  ，本场一次）
                </button>
              )}
              {battle.areas.find((area) => area.id === actor!.areaId)?.evilGaze &&
                !battle.evilEyeDestroyed && (
                  <button
                    data-action-group="loot"
                    disabled={!heroTurn || turn.mustMove || turn.actions < 2}
                    onClick={() => send({ type: "destroyEvilEye", actorId: actor!.id })}
                  >
                    摧毁眼睛（2行动，正面怪癖、全体压力−5）
                  </button>
                )}
              {actorArea?.warrensTrashSearchAction && (
                <button
                  data-action-group="loot"
                  disabled={!heroTurn || turn.mustMove || turn.actions < 1}
                  onClick={() => send({ type: "warrensTrashSearch", actorId: actor!.id })}
                >
                  Trash Search
                </button>
              )}
              {actorArea?.warrensShiniesAction && (
                <button
                  data-action-group="loot"
                  disabled={!heroTurn || turn.mustMove || turn.actions < 1}
                  onClick={() => send({ type: "warrensShinies", actorId: actor!.id })}
                >
                  Shinies
                </button>
              )}
              {actorArea?.eldritchVaultTrinkets && (
                <button
                  data-action-group="loot"
                  disabled={!heroTurn || turn.mustMove || turn.actions < 2}
                  onClick={() => send({ type: "eldritchVault", actorId: actor!.id })}
                >
                  Eldritch Vault（2 行动，按在场英雄数支付压力并抽 III 级饰品）
                </button>
              )}
              {actorArea?.hallOfAscension && (
                <button
                  data-action-group="loot"
                  disabled={!heroTurn || turn.mustMove || turn.actions < 2}
                  onClick={() => send({ type: "hallAscension", actorId: actor!.id })}
                >
                  升华（2行动、压力+
                  {actorArea.hallOfAscensionStress ?? 3}
                  ，另付XP/金币）
                </button>
              )}
              {actorArea?.hideAndHeal && (
                <button
                  data-action-group="loot"
                  disabled={
                    !heroTurn ||
                    turn.mustMove ||
                    turn.actions < 1 ||
                    actorArea.healingForbidden ||
                    battle.entities.some(
                      (e) => e.side === "monster" && !e.dead && e.areaId === actor!.areaId,
                    )
                  }
                  onClick={() => send({ type: "hideAndHeal", actorId: actor!.id })}
                >
                  Hide and Heal（1行动，压力+
                  {actorArea.hideAndHealStress ?? 2}）
                </button>
              )}
              <fieldset data-action-group="stance" disabled={!heroTurn || turn.mustMove}>
                <legend>换姿态</legend>
                <div className="button-row">
                  <button
                    disabled={!canChangeStance("forward")}
                    onClick={() =>
                      send({ type: "changeStance", actorId: actor!.id, direction: "forward" })
                    }
                  >
                    向前换姿态
                  </button>
                  <button
                    disabled={!canChangeStance("backward")}
                    onClick={() =>
                      send({ type: "changeStance", actorId: actor!.id, direction: "backward" })
                    }
                  >
                    向后换姿态
                  </button>
                </div>
              </fieldset>
              <fieldset data-action-group="skills" disabled={!heroTurn || turn.mustMove}>
                <legend>使用技能</legend>
                <div className="skill-hand" role="listbox" aria-label="手牌技能">
                  {actorSkills.map((s) => (
                    <div
                      key={s.id}
                      className="battle-skill-wrap"
                      data-used={formal && turn.usedSkillIds.includes(s.id) ? "true" : undefined}
                    >
                      <HeroSkillCardFace
                        skillId={s.id}
                        face={
                          actor?.form === "beast" &&
                          Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(s.id)
                            ? "back"
                            : "front"
                        }
                        size="sm"
                        selected={skill?.id === s.id}
                        disabled={formal && turn.usedSkillIds.includes(s.id)}
                        onSelect={() => {
                          setSkillId(s.id);
                          setSelection({ context: "", ids: [] });
                        }}
                      />
                      {formal && turn.usedSkillIds.includes(s.id) && (
                        <span className="tt-skill-used">本回合已用</span>
                      )}
                    </div>
                  ))}
                </div>
                <label hidden={formal}>
                  技能
                  <select
                    aria-label="技能"
                    value={skill?.id ?? ""}
                    onChange={(e) => {
                      setSkillId(e.target.value);
                      setSelection({ context: "", ids: [] });
                    }}
                  >
                    {actorSkills.map((s) => (
                      <option
                        key={s.id}
                        value={s.id}
                        disabled={formal && turn.usedSkillIds.includes(s.id)}
                      >
                        {s.name} {(["I", "II", "III"] as const)[s.level - 1]}
                      </option>
                    ))}
                  </select>
                </label>
                {skill &&
                  (formal ? (
                    <details className="tt-battle-requirements">
                      <summary>卡面要求</summary>
                      <SkillRequirements skill={skill} />
                    </details>
                  ) : (
                    <SkillRequirements skill={skill} />
                  ))}
                {!selfTarget && (
                  <div className="target-options">
                    <label>
                      <input
                        type="checkbox"
                        aria-label="选择空区域"
                        checked={emptyAreaMode}
                        onChange={(e) => setEmptyAreaMode(e.target.checked)}
                      />
                      选择空区域（仍消耗行动，成功使用后本回合不能重用）
                    </label>
                  </div>
                )}
                {emptyAreaSelection ? (
                  <>
                    <label>
                      空区域
                      <select
                        aria-label="空区域"
                        value={selectedEmptyArea?.id ?? ""}
                        onChange={(e) => setEmptyAreaId(e.target.value)}
                      >
                        {emptyAreas.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <details open={!formal}>
                      <summary hidden={!formal}>空区域说明</summary>
                      <p className="muted">
                        须符合卡面姿态与射程；没有目标命中、暴击或目标效果。自身 Push / Pull
                        以所选区域为参照，完成位移选择后扣行动。
                      </p>
                    </details>
                    {!emptyAreas.length && <p className="muted">当前没有空区域。</p>}
                  </>
                ) : multiTarget ? (
                  <>
                    <label>
                      目标区域
                      <select
                        aria-label="目标区域"
                        value={selectedArea}
                        onChange={(e) => {
                          setTargetAreaId(e.target.value);
                          setSelection({ context: "", ids: [] });
                        }}
                      >
                        {battle.areas.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="target-options" role="group" aria-label="同区目标">
                      {areaTargets.map((entity) => (
                        <label key={entity.id}>
                          <input
                            type="checkbox"
                            aria-label={`选择 ${entityName(entity.id)}`}
                            checked={selectedIds.includes(entity.id)}
                            disabled={
                              !selectedIds.includes(entity.id) && selectedIds.length >= maxTargets
                            }
                            onChange={(e) =>
                              setSelection({
                                context: selectionContext,
                                ids: e.target.checked
                                  ? [...selectedIds, entity.id]
                                  : selectedIds.filter((id) => id !== entity.id),
                              })
                            }
                          />
                          {entityName(entity.id)} · 伤口 {entity.wounds}/{entity.life}
                        </label>
                      ))}
                      {!areaTargets.length && <p className="muted">此区域没有存活目标。</p>}
                    </div>
                    <p className="muted">
                      已选 {selectedIds.length}/{maxTargets} ·
                      共用一次掷骰，逐目标判定。目标类型与射程须符合卡面。
                    </p>
                  </>
                ) : selfTarget ? (
                  <p>目标：自身 · {actor ? entityName(actor.id) : ""}</p>
                ) : (
                  <label>
                    目标
                    <select
                      aria-label="目标"
                      value={selectedTargetId}
                      onChange={(e) => setTargetId(e.target.value)}
                    >
                      {battle.entities
                        .filter((e) => !e.dead)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {entityName(e.id)} · {e.areaId}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <button
                  disabled={
                    !skill ||
                    (formal && turn.usedSkillIds.includes(skill.id)) ||
                    (emptyAreaSelection ? !selectedEmptyArea : multiTarget && !selectedIds.length)
                  }
                  onClick={() =>
                    send(
                      emptyAreaSelection
                        ? {
                            type: "playHeroSkillEmptyArea",
                            actorId: actor!.id,
                            skillId: skill!.id,
                            areaId: selectedEmptyArea!.id,
                          }
                        : multiTarget
                          ? {
                              type: "playHeroSkillTargets",
                              damageStoneWindow: true,
                              trinketWindow: HERO_SKILL_TRINKET_IDS,
                              actorId: actor!.id,
                              targetIds: selectedIds,
                              skillId: skill!.id,
                            }
                          : {
                              type: "playHeroSkill",
                              damageStoneWindow: true,
                              trinketWindow: HERO_SKILL_TRINKET_IDS,
                              actorId: actor!.id,
                              targetId: selfTarget ? actor!.id : selectedTargetId,
                              skillId: skill!.id,
                            },
                    )
                  }
                >
                  使用技能
                </button>
              </fieldset>
              {skill && (
                <details
                  open={!formal}
                  data-action-group="skills"
                  className="tt-battle-skill-detail"
                >
                  <summary hidden={!formal}>技能详情 · {skillBack?.name ?? skill.name}</summary>
                  <HeroSkillCardFace
                    skillId={skill.id}
                    size="md"
                    face={
                      actor?.form === "beast" &&
                      Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(skill.id)
                        ? "back"
                        : "front"
                    }
                  />
                  <SkillCardText
                    name={skillBack?.name ?? skill.name}
                    level={skill.level}
                    lines={
                      skillBack
                        ? skillBack.lines
                        : skill.stats_line
                          ? [skill.stats_line, ...skill.effect_lines]
                          : skill.effect_lines
                    }
                  />
                </details>
              )}
            </>
          )}
          {turn?.type === "monster" && (
            <BattleMonsterControls
              battle={battle}
              actor={actor}
              action={action}
              frozen={frozen}
              monsterCard={monsterCard}
              monsterSkill={monsterSkill}
              entityName={entityName}
              send={send}
            />
          )}
          <details className="debug">
            <summary>种子与命令调试</summary>
            <p data-testid="rng-status">
              布置 {layout} · seed {game.seed} · RNG 游标 {battle.rngCursor} · 命令{" "}
              {commands.length}
            </p>
            <pre>{JSON.stringify(commands, null, 2)}</pre>
          </details>
        </BattleActionsSurface>
      </div>
      <BattleEventLog
        events={events}
        resolveCards={displayData.resolveCards}
        entityName={entityName}
        skillName={skillName}
      />
    </main>
  );
}
