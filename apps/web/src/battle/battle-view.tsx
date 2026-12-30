import { confirmProvision, provisionWarning, provisionStress } from "../shared/provision-feedback";
import { battleResultLine } from "./battle-result-line";
import { useBattleShortcuts } from "../shared/battle-shortcuts";
import { unitChanges, type UnitChanges } from "./unit-changes";
import { SkillEmblem } from "../card-art/skill-emblem";
import { BattleSkillButton } from "./battle-skill-button";
import "./battle-command-bar.css";
import { heroSkillOptions, startBattleCommand } from "./battle-command-options";
import { CoreTrinketActions } from "../shared/core-trinket-actions";
import { RoomActions } from "./room-actions";
import { battleIntent, currentSkillTargets, type Aim } from "./battle-intent";
import { heroName, playerText } from "../shared/hero-name";
import type { BattleTab } from "../tabletop/sections/battle-actions-surface";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ABOMINATION_DOUBLE_FACED_SKILL_IDS,
  encounterForcesRetreatAfterRound,
  heroSkillUsesSelfTarget,
  heroMovePathLimit,
  isBossQuestId,
  isQuestProvisionId,
  healingForbidden,
  battleProvisionEffects,
  coreTrinketFreeActions,
  readFinalFormSequence,
  readPrintedTargets,
} from "@ddbg/engine";
import type { Command, SkillStance, ProvisionEffect, GameState, GameEvent } from "@ddbg/engine";
import { battleData } from "virtual:battle-data";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import type { SandboxLayout } from "./battle-store";
import { battleStep } from "./battle-step";
import { HeroSkillCardFace } from "../card-art/hero-skill-card-face";
import { SkillCardText } from "./skill-card-text";
import { monsterNumbers } from "./battle-insight";
import { SkillRequirements, skillPreview } from "./skill-requirements";
import { humanizeChoiceOptionLabel } from "../shared/choice-display-label";
import { ProvisionIcon } from "../card-art/provision-icon";
import { provisionGroups } from "../shared/provision-groups";
import { DiscardSupplies } from "../dungeon-sandbox/expedition/opening-provisions";
import { provisionLabels, provisionEffectLabels } from "../shared/provision-labels";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import { BattleActionsSurface } from "../tabletop/sections/battle-actions-surface";
import { resolveBattleRoomTileId } from "./resolve-battle-room-tile-id";
import { BattleAreaBoard } from "./battle-area-board";
import { BattleMonsterControls } from "./battle-monster-controls";
import { BattleEventLog } from "./battle-event-log";

import {
  coveBossDisplayCards,
  monsterCardName,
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
  quickBattle = false,
}: {
  game: GameState;
  dispatch: (command: Command) => void;
  reset?: (seed: number, layout: SandboxLayout) => void;
  layout: SandboxLayout | "dungeon";
  events: readonly GameEvent[];
  commands: readonly Command[];
  notice?: string;
  formal?: boolean;
  quickBattle?: boolean;
}) {
  const [seed, setSeed] = useState("1");
  const shortcuts = useBattleShortcuts((s) => s.enabled);
  const [selectedLayout, setSelectedLayout] = useState<SandboxLayout>("basic");
  const [skillId, setSkillId] = useState<string | null>("");
  const [targetId, setTargetId] = useState("soldier");
  const [targetAreaId, setTargetAreaId] = useState("");
  const [emptyAreaMode, setEmptyAreaMode] = useState(false);
  const [emptyAreaId, setEmptyAreaId] = useState("");
  const [selection, setSelection] = useState({ context: "", ids: [] as string[] });
  const [tabChoice, setTab] = useState<{ game: GameState; tab: BattleTab }>();
  const [aim, setAim] = useState<Aim>({ ids: [] });
  const [path, setPath] = useState<string[]>([]);
  const [provisionId, setProvisionId] = useState("");
  const [provisionTargetId, setProvisionTargetId] = useState("hero-0");
  const [provisionEffect, setProvisionEffect] = useState<ProvisionEffect>("heal");
  const [previousGame, setPreviousGame] = useState(game);
  const [changes, setChanges] = useState<UnitChanges>();
  // 读档和引擎命令都会替换不可变状态，旧的选择不能跨越这条边界。
  if (formal && game !== previousGame) {
    setChanges(unitChanges(previousGame.battle, game.battle));
    setPreviousGame(game);
    setAim({ ids: [] });
    setPath([]);
    // 只保留连续行动仍可使用的选牌。移动后的目标和路径必须按新位置重选。
    const before = previousGame.battle?.encounter;
    const after = game.battle?.encounter;
    const sameActor =
      before?.turn.type === "hero" &&
      after?.turn.type === "hero" &&
      before.round === after.round &&
      before.turn.actorId === after.turn.actorId &&
      !after.turn.mustMove;
    if (!sameActor || !skillId || after.turn.usedSkillIds.includes(skillId)) setSkillId("");
    setTab(sameActor && tabChoice?.tab === "room" ? { game, tab: "room" } : undefined);
  }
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
  const roomTileId = resolveBattleRoomTileId(
    game,
    battle.roomName ?? (formal ? undefined : displayData.tileName),
  );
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
  const opportunities = useMemo(
    () => (formal && !frozen ? currentSkillTargets(game) : undefined),
    [formal, frozen, game],
  );
  const actorSkills = displayData.skills
    .filter((s) => actor?.skillIds.includes(s.id) && battle.skills.some((c) => c.id === s.id))
    .map((s) => ({ ...s, ...battle.skills.find((c) => c.id === s.id)! }));
  const skill =
    formal && skillId === null
      ? undefined
      : (actorSkills.find((s) => s.id === skillId) ??
        (formal && turn?.type === "hero"
          ? (actorSkills.find(
              (s) => opportunities?.has(s.id) && opportunities.get(s.id) !== "未找到",
            ) ?? actorSkills.find((s) => !turn.usedSkillIds.includes(s.id)))
          : actorSkills[0]));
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
  const enemyNumbers = monsterNumbers(battle.entities);
  const entityName = (id: string) => {
    const entity = battle.entities.find((e) => e.id === id);
    const matchedName = displayMonsters.find((m) => m.id === entity?.monsterCardId && m.name)?.name;
    if (entity?.hero) return entity.hero;
    const label =
      matchedName ??
      (formal
        ? entity?.monsterCardId
          ? monsterCardName(entity.monsterCardId, displayMonsters)
          : playerText(game, id)
        : id);
    const number = enemyNumbers.get(id);
    if (formal) return number ? number + " · " + label : label;
    const duplicates = battle.entities.filter(
      (e) => e.monsterCardId && e.monsterCardId === entity?.monsterCardId,
    );
    return matchedName && duplicates.length > 1
      ? label + " #" + (duplicates.indexOf(entity!) + 1)
      : label;
  };
  const actorName = (id: string) => (formal ? heroName(entityName(id)) : entityName(id));
  const send = (command: Command) => {
    dispatch(command);
    setPath([]);
    if (formal) setAim({ ids: [] });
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
            : `第 ${battle.encounter?.round} 轮结束：撤退`
          : turn.type === "halted"
            ? turn.reason === "mutualWipeout"
              ? "双方同次全灭：单场停止，无胜利／撤退奖励"
              : "英雄全灭 · 结算驿站人数"
            : "等待抽取先攻";
  const endpoint = path.at(-1) ?? actor?.areaId;
  const adjacent = battle.areas.find((a) => a.id === endpoint)?.adjacent ?? [];
  const stat = displayData.heroStats.find((s) => s.id === actor?.heroStatId);
  const supplies = battle.provisions?.filter((item) => !isQuestProvisionId(item.id)) ?? [];
  const { reserved, groups } = provisionGroups(battle.provisions ?? []);
  const provision =
    supplies.find((item) => (formal ? item.face : item.id) === provisionId) ??
    supplies.find((item) => battleProvisionEffects(item).length > 0) ??
    supplies[0];
  const provisionEffects: readonly ProvisionEffect[] = provision
    ? battleProvisionEffects(provision)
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

  // 怪物定位或其他待选过程中收起暂不可用的表单。仍可主动展开补给查看。
  const checkingSupplies = tabChoice?.game === game && tabChoice.tab === "provisions";
  const showSupplyInputs =
    !formal || (provision && provisionEffects.length > 0 && (canUseProvision || checkingSupplies));
  const recipient = livingHeroes.find((h) => h.id === activeProvisionTargetId);
  const unhealable = effect === "heal" && healingForbidden(battle, activeProvisionTargetId);
  const warning = provisionWarning(recipient, effect, battle.light);
  const price = provision && provisionStress(game.dungeon, provision.face);
  const provisionHint = !provision
    ? reserved
      ? null
      : "队伍没有剩余补给，无法免费使用补给。"
    : !effect
      ? "工具 × " + supplies.length + " · 仅供探索或房间交互使用"
      : !turn
        ? "战斗开始后，可在抽取先攻前使用补给。"
        : !canUseProvision
          ? "当前不能使用补给，请先完成待选决定或当前行动。"
          : null;
  const tab =
    tabChoice?.game === game
      ? tabChoice.tab
      : turn?.type === "hero"
        ? turn.mustMove
          ? "move"
          : "skills"
        : "provisions";
  const intent = formal
    ? battleIntent(game, tab, skill, aim, setAim, path, setPath, pending, send)
    : undefined;
  const targeting = intent?.skill;
  const alternative =
    targeting?.problem &&
    !targeting.chosen &&
    actorSkills.find(
      (s) => s.id !== skill?.id && opportunities?.has(s.id) && opportunities.get(s.id) !== "未找到",
    );
  const move = intent?.move;
  const hasAim = !!aim.ids.length || !!aim.empty;
  const cancel = useCallback(() => {
    if (tab === "skills" && !hasAim) setSkillId(null);
    setAim({ ids: [] });
    setPath([]);
  }, [tab, hasAim]);
  const pickSkill = useCallback((id: string) => {
    setSkillId(id);
    setAim({ ids: [] });
    setSelection({ context: "", ids: [] });
  }, []);
  const changeTab = (tab: BattleTab) => {
    setAim({ ids: [] });
    setPath([]);
    setTab({ game, tab });
  };
  useEffect(() => {
    if (!formal || frozen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        document.querySelector("dialog:modal,.tt-root--detail-open,.tt-log__panel")
      )
        return;
      if (event.key === "Escape") {
        cancel();
        return;
      }
      if (
        shortcuts &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !(
          event.target instanceof Element &&
          event.target.closest("input,select,textarea,[contenteditable],.save-strip")
        )
      ) {
        if (turn?.type === "awaitingInitiative" && event.key.toLowerCase() === "d") {
          event.preventDefault();
          send({ type: "drawInitiative" });
          return;
        }
        const key = event.key.toLowerCase();
        const next =
          key === "m" ? "move" : key === "s" ? "skills" : key === "p" ? "provisions" : undefined;
        if (next && (turn?.type === "hero" || next === "provisions") && tab !== next) {
          event.preventDefault();
          changeTab(next);
          return;
        }
      }
      if (
        tab !== "skills" ||
        turn?.type !== "hero" ||
        turn.mustMove ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !/^[1-9]$/.test(event.key) ||
        (event.target instanceof Element &&
          event.target.closest("input,select,textarea,[contenteditable]"))
      )
        return;
      const selected = actorSkills[Number(event.key) - 1];
      if (selected && !turn.usedSkillIds.includes(selected.id)) {
        event.preventDefault();
        pickSkill(selected.id);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [formal, frozen, cancel, tab, turn, actorSkills, pickSkill, shortcuts, changeTab, send]);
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
      {!formal && (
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
              {step.label} ·
              {provisionWindow ? "可免费使用补给；其他行动暂不可用" : "其他行动已冻结"}
            </span>
          )}
        </section>
      )}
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
          input={
            intent && {
              ...intent.board,
              changes,
              result: battleResultLine(events, actorName, skillName),
            }
          }
          pendingArea={!!pendingArea}
          collectorLootPending={collectorLootPending}
          entityName={entityName}
          onSelectEntity={formalUi?.selectBattleEntity}
        />
        <BattleActionsSurface
          formal={formal}
          tab={tab}
          onTab={changeTab}
          supplyInspection={
            turn?.type === "monster" && !canUseProvision
              ? {
                  open: checkingSupplies,
                  toggle: () => setTab(checkingSupplies ? undefined : { game, tab: "provisions" }),
                }
              : null
          }
          heroTurn={turn?.type === "hero"}
          actor={actor}
          actions={turn?.type === "hero" ? turn.actions : undefined}
          supplies={battle.provisions?.length ?? 0}
          caption={actor?.hero ? turnText.replace(actor.hero, heroName(actor.hero)) : turnText}
        >
          <h2>行动面板</h2>
          {(!formal || !turn || canUseProvision || checkingSupplies) && (
            <fieldset data-action-group="provisions" disabled={!canUseProvision}>
              <legend>免费补给 · {battle.provisions?.length ?? 0}/16</legend>
              {formal && provisionHint && <p className="supply-hint">{provisionHint}</p>}
              {reserved > 0 && (
                <p className="supply-hint" role="note">
                  <ProvisionIcon face="potion" />
                  任务药水 × {reserved} · 仅用于净化喷泉，战斗中不可使用。
                </p>
              )}
              {showSupplyInputs && provision && (
                <>
                  {formal && (
                    <div className="battle-supply-picker" role="group" aria-label="选择补给">
                      {groups.map(
                        ({ face, items, label }) =>
                          items.length > 0 && (
                            <button
                              key={face}
                              type="button"
                              aria-pressed={face === provision.face}
                              disabled={face === "tool"}
                              title={face === "tool" ? "工具须在对应房间或探索时使用" : label}
                              onClick={() => setProvisionId(face)}
                            >
                              <ProvisionIcon face={face} />
                              {face === "tool" ? "工具" : label} × {items.length}
                            </button>
                          ),
                      )}
                    </div>
                  )}
                  {!formal && (
                    <label>
                      补给
                      <select
                        aria-label="补给"
                        value={provision?.id ?? ""}
                        onChange={(event) => setProvisionId(event.target.value)}
                      >
                        {battle.provisions?.map((item, index) => (
                          <option
                            key={item.id}
                            value={item.id}
                            disabled={isQuestProvisionId(item.id)}
                          >
                            {isQuestProvisionId(item.id)
                              ? "任务药水 · 净化喷泉"
                              : provisionLabels[item.face]}{" "}
                            #{index + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    接收英雄
                    <select
                      aria-label="补给接收英雄"
                      value={activeProvisionTargetId}
                      onChange={(event) => setProvisionTargetId(event.target.value)}
                    >
                      {livingHeroes.map((entity) => (
                        <option key={entity.id} value={entity.id}>
                          {actorName(entity.id)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    效果
                    <select
                      aria-label="补给效果"
                      value={effect ?? ""}
                      onChange={(event) =>
                        setProvisionEffect(event.target.value as ProvisionEffect)
                      }
                    >
                      {provisionEffects.map((effect) => (
                        <option key={effect} value={effect}>
                          {provisionEffectLabels[effect]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={
                      !provision || !effect || !activeProvisionTargetId || (formal && unhealable)
                    }
                    data-limited={formal && !!warning}
                    aria-description={formal ? warning : undefined}
                    onClick={() =>
                      provision &&
                      effect &&
                      activeProvisionTargetId &&
                      (!formal ||
                        confirmProvision(
                          warning,
                          provision.face,
                          actorName(activeProvisionTargetId),
                        )) &&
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
                  {formal && canUseProvision && recipient && effect && (
                    <p className="supply-hint supply-recipient" aria-live="polite">
                      <span>
                        {actorName(recipient.id)} ·{" "}
                        {recipient.life !== undefined &&
                          "生命 " +
                            Math.max(0, recipient.life - recipient.wounds) +
                            "/" +
                            recipient.life +
                            " · "}
                        压力 {recipient.stress}/10
                      </span>
                      {unhealable ? (
                        <strong>当前禁止治疗，可换英雄或换效果</strong>
                      ) : (
                        warning && <strong>{warning}，仍会消耗补给</strong>
                      )}
                      {price && <strong>{price}</strong>}
                    </p>
                  )}
                </>
              )}
            </fieldset>
          )}
          <CoreTrinketActions game={game} send={send} />
          {!turn && (
            <button disabled={frozen} onClick={() => send(startBattleCommand)}>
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
            <button
              aria-keyshortcuts={shortcuts ? "D" : undefined}
              title={shortcuts ? "D · 抽取先攻" : undefined}
              onClick={() => send({ type: "drawInitiative" })}
            >
              抽取先攻
            </button>
          )}
          {pending && (
            <fieldset className="choice" key={pending.id}>
              <legend>
                待选决策 ·{" "}
                {pending.actorId
                  ? actorName(pending.actorId)
                  : provisionWindow && actor
                    ? actorName(actor.id)
                    : "当前玩家"}
              </legend>
              {(!formal || !provisionWindow) && <p>{playerText(game, pending.prompt)}</p>}
              {battle.pending?.type === "shuffleArea" && shuffled && (
                <p>
                  被位移：{actorName(shuffled.entityId)} · 当前区域{" "}
                  {battle.entities.find((e) => e.id === shuffled.entityId)?.areaId}
                  {battle.pending.path.length > 0 &&
                    ` · 已选路径 ${battle.pending.path.join(" → ")}`}
                </p>
              )}
              <p className="muted">{step.hint}</p>
              {formal && battle.pending?.type === "inventoryOverflow" && battle.provisions ? (
                <DiscardSupplies
                  choice={pending}
                  items={battle.provisions}
                  choose={(optionId) =>
                    send({ type: "resolveChoice", choiceId: pending.id, optionId })
                  }
                />
              ) : (
                pending.options.map((option) => (
                  <button
                    key={option.id}
                    onClick={() =>
                      send({ type: "resolveChoice", choiceId: pending.id, optionId: option.id })
                    }
                  >
                    {playerText(game, humanizeChoiceOptionLabel(option.label, option.id))}
                  </button>
                ))
              )}
            </fieldset>
          )}
          {!pending && battle.shuffleIntents.length > 0 && (
            <button onClick={() => send({ type: "resolveShuffles" })}>结算位移</button>
          )}
          {turn?.type === "hero" && (
            <>
              <fieldset data-action-group="move" disabled={!heroTurn}>
                <legend>移动 · Speed {stat?.speed}</legend>
                <p>
                  {formal && (
                    <>
                      移动消耗 1 行动 · 已选 {path.length}/{intent?.limit} 步 ·
                    </>
                  )}
                  路径：{actor?.areaId}
                  {path.map((id) => ` → ${id}`).join("")}
                </p>
                <div className="button-row">
                  {adjacent.map((id) => (
                    <button
                      key={id}
                      title={intent?.board.area(id).reason}
                      disabled={
                        formal
                          ? !intent?.board.area(id).choose
                          : path.length >= heroMovePathLimit(game, actor!.id)
                      }
                      onClick={() => setPath([...path, id])}
                    >
                      前往 {id}
                    </button>
                  ))}
                </div>
                <div className="button-row">
                  <button
                    disabled={formal ? !!move?.reason : !!turn.mustMove && !path.length}
                    onClick={() => send({ type: "moveHero", actorId: actor!.id, path })}
                  >
                    {path.length ? "确认移动" : "原地移动（花1行动）"}
                  </button>
                  {formal && (
                    <button disabled={!path.length} onClick={() => setPath(path.slice(0, -1))}>
                      退一步
                    </button>
                  )}
                  <button disabled={!path.length} onClick={() => setPath([])}>
                    清空路径
                  </button>
                </div>
                {formal && (
                  <div className="route-summary" role="status">
                    {intent?.warnings?.map((text, i) => (
                      <strong key={i}>{text}</strong>
                    ))}
                    <p>
                      {move?.reason ??
                        (move?.mustMove
                          ? "落点已满，下一行动必须离开"
                          : turn.actions === 1
                            ? "移动后结束回合，留意落点效果"
                            : "移动不改变姿态")}
                    </p>
                    {intent?.projected && (
                      <div className="move-skill-preview">
                        {intent.projected.length ? (
                          <>
                            落点 {endpoint} · 剩余 {turn.actions - 1} 行动
                            {intent.projected.map(({ skillId, targetIds }) => {
                              const s = actorSkills.find((skill) => skill.id === skillId);
                              if (!s) return null;
                              const back =
                                actor?.form === "beast" &&
                                Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(s.id);
                              const name = back ? (s.back_face_skill?.name ?? s.name) : s.name;
                              return (
                                <span key={s.id}>
                                  <SkillEmblem id={s.id} back={back} />
                                  {name}
                                  <b>
                                    →{" "}
                                    {targetIds
                                      .map((id) => (id === actor?.id ? "自身" : actorName(id)))
                                      .join("、")}
                                  </b>
                                </span>
                              );
                            })}
                          </>
                        ) : (
                          "落点暂无技能可选中角色"
                        )}
                        <small>按当前姿态预估，未计入场效果与挤出</small>
                      </div>
                    )}
                  </div>
                )}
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
                {formal && (
                  <p>
                    {collectorLootPending
                      ? "本场宝箱尚不能拾取"
                      : battle.loot?.placed.length
                        ? "拾取消耗 1 行动 · 宝箱在 " +
                          battle.loot.placed.map((t) => t.areaId).join("、") +
                          "，须移动至同区"
                        : "场上没有宝箱"}
                  </p>
                )}
              </fieldset>
              <RoomActions game={game} send={send} frozen={frozen} />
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
                <div className="skill-hand" role="group" aria-label="手牌技能">
                  {actorSkills.map((s, index) => (
                    <div
                      key={s.id}
                      className="battle-skill-wrap"
                      data-used={formal && turn.usedSkillIds.includes(s.id) ? "true" : undefined}
                    >
                      {formal ? (
                        <BattleSkillButton
                          skill={s}
                          stance={actor?.stance}
                          back={
                            actor?.form === "beast" &&
                            Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(s.id)
                          }
                          opportunity={opportunities?.get(s.id)}
                          selected={skill?.id === s.id}
                          used={turn.usedSkillIds.includes(s.id)}
                          index={index}
                          pick={() => pickSkill(s.id)}
                        />
                      ) : (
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
                          onSelect={() => pickSkill(s.id)}
                        />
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
                {formal && !skill && (
                  <p>
                    {skillId === null ? "点选手牌查看可用目标和消耗" : "本回合没有未使用的技能"}
                  </p>
                )}
                {formal && targeting && skill && (
                  <div className="skill-aim">
                    <div className="skill-preview">
                      1 行动 ·{" "}
                      {turn?.type === "hero" &&
                        (turn.actions === 1
                          ? "用后结束回合"
                          : "用后剩 " + (turn.actions - 1) + " 行动")}{" "}
                      · {skillBack?.name ?? skill.name}
                      {skillBack ? " · 详见背面效果" : " · 卡面 " + skillPreview(skill)}
                    </div>
                    <div className="aim-controls">
                      {targeting.self ? (
                        <span>目标为自身</span>
                      ) : (
                        <>
                          <select
                            aria-label="目标"
                            value=""
                            onChange={(e) => targeting.options.get(e.target.value)?.choose?.()}
                          >
                            <option value="">
                              选择角色 {targeting.max > 1 ? "（同区多选）" : ""}
                            </option>
                            {battle.entities
                              .filter((e) => !e.dead)
                              .map((e) => (
                                <option
                                  key={e.id}
                                  disabled={!targeting.options.get(e.id)?.choose}
                                  value={e.id}
                                >
                                  {targeting.options.get(e.id)?.selected ? "✓ " : ""}
                                  {heroName(entityName(e.id))} · {e.areaId}
                                </option>
                              ))}
                          </select>
                          <select
                            aria-label="空区域"
                            value={aim.empty ?? ""}
                            onChange={(e) =>
                              setAim(
                                e.target.value ? { ids: [], empty: e.target.value } : { ids: [] },
                              )
                            }
                          >
                            <option value="">选择空区域</option>
                            {emptyAreas.map((a) => (
                              <option
                                key={a.id}
                                disabled={!targeting.areas.get(a.id)?.choose}
                                value={a.id}
                              >
                                {a.id}
                              </option>
                            ))}
                          </select>
                        </>
                      )}
                    </div>
                    <p role="status">
                      {targeting.chosen?.reason ??
                        (targeting.self
                          ? "自身"
                          : aim.empty
                            ? aim.empty + " · 空区无目标效果，仍消耗本次技能"
                            : aim.ids.length
                              ? aim.ids.map((id) => heroName(entityName(id))).join("、") +
                                " · " +
                                aim.ids.length +
                                "/" +
                                targeting.max
                              : [...targeting.options.values()].some((o) => o.choose)
                                ? "点选高亮角色，或选择合法空区"
                                : [...targeting.areas.values()].some((o) => o.choose)
                                  ? "没有可选角色，可对空区使用"
                                  : targeting.problem)}{" "}
                      {alternative && (
                        <button
                          className="try-another-skill"
                          type="button"
                          onClick={() => pickSkill(alternative.id)}
                        >
                          试选 {alternative.name}
                        </button>
                      )}
                    </p>
                    <div className="aim-controls">
                      <button
                        disabled={!targeting.chosen || !!targeting.chosen.reason}
                        onClick={() => targeting.chosen && send(targeting.chosen.command)}
                      >
                        使用技能
                      </button>
                      <button type="button" onClick={cancel}>
                        {hasAim ? "取消目标" : "取消技能"} Esc
                      </button>
                    </div>
                  </div>
                )}
                {!formal && (
                  <>
                    {skill && <SkillRequirements skill={skill} />}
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
                                  !selectedIds.includes(entity.id) &&
                                  selectedIds.length >= maxTargets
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
                        (emptyAreaSelection
                          ? !selectedEmptyArea
                          : multiTarget && !selectedIds.length)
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
                                  ...heroSkillOptions,
                                  actorId: actor!.id,
                                  targetIds: selectedIds,
                                  skillId: skill!.id,
                                }
                              : {
                                  type: "playHeroSkill",
                                  ...heroSkillOptions,
                                  actorId: actor!.id,
                                  targetId: selfTarget ? actor!.id : selectedTargetId,
                                  skillId: skill!.id,
                                },
                        )
                      }
                    >
                      使用技能
                    </button>
                  </>
                )}
              </fieldset>
              {skill && (
                <details
                  open={!formal}
                  data-action-group="skills"
                  className="tt-battle-skill-detail"
                >
                  <summary hidden={!formal}>技能详情 · {skillBack?.name ?? skill.name}</summary>
                  {formal && <SkillRequirements skill={skill} />}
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
              formal={formal}
              quickBattle={quickBattle}
              optionalActions={
                action?.positioned
                  ? [
                      ...(supplies.some((item) => battleProvisionEffects(item).length)
                        ? ["补给"]
                        : []),
                      ...(coreTrinketFreeActions(game).some((a) => !a.problem) ? ["饰品"] : []),
                    ]
                  : []
              }
              battle={battle}
              actor={actor}
              action={action}
              frozen={frozen}
              monsterCard={monsterCard}
              monsterSkill={monsterSkill}
              entityName={actorName}
              send={send}
            />
          )}
          {!formal && (
            <details className="debug">
              <summary>种子与命令调试</summary>
              <p data-testid="rng-status">
                布置 {layout} · seed {game.seed} · RNG 游标 {battle.rngCursor} · 命令{" "}
                {commands.length}
              </p>
              <pre>{JSON.stringify(commands, null, 2)}</pre>
            </details>
          )}
        </BattleActionsSurface>
      </div>
      {!formal && (
        <BattleEventLog
          events={events}
          resolveCards={displayData.resolveCards}
          entityName={entityName}
          skillName={skillName}
        />
      )}
    </main>
  );
}
