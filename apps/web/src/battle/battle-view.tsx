import { DisplacementChoice, DefenceForecast, MonsterDestinations } from "./decision-brief";
import { charmPreview } from "@ddbg/engine";
import { byStance } from "../shared/party-order";
import { formatStatusStackLabel } from "../shared/semantic-icon-badge";
import { EstateDecision } from "../dungeon-sandbox/estate-decision";
import { attackOfferPreview } from "@ddbg/engine";
import { StartRisk } from "./start-risk";
import {
  confirmProvision,
  provisionWarning,
  provisionStress,
  healLabel,
} from "../shared/provision-feedback";
import { battleResultLine } from "./battle-result-line";
import { PartyImpact } from "./incoming-attack";
import { useBattleShortcuts } from "../shared/battle-shortcuts";
import { unitChanges, type UnitChanges } from "./unit-changes";
import { SkillEmblem } from "../card-art/skill-emblem";
import { BattleSkillButton } from "./battle-skill-button";
import { skillActionCost } from "./skill-stats";
import { SkillAim } from "./skill-aim";
import { OtherHeroActions, StanceActions, StanceComparison } from "./hero-actions";
import "./battle-command-bar.css";
import { heroSkillOptions, startBattleCommand } from "./battle-command-options";
import { CoreTrinketActions } from "../shared/core-trinket-actions";
import { RoomActions } from "./room-actions";
import { battleIntent, currentSkillTargets, type Aim } from "./battle-intent";
import { heroName, playerText } from "../shared/hero-name";
import type { BattleTab } from "../tabletop/sections/battle-actions-surface";
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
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
  readInitiativeActor,
  readPrintedTargets,
} from "@ddbg/engine";
import type { Command, ProvisionEffect, GameState, GameEvent } from "@ddbg/engine";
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
import { InitiativeDeck } from "../tabletop/sections/formal-battle-initiative";
import { BattleActionsSurface } from "../tabletop/sections/battle-actions-surface";
import { resolveBattleRoomTileId } from "./resolve-battle-room-tile-id";
import { BattleAreaBoard } from "./battle-area-board";
import { BattleMonsterControls, MonsterStep } from "./battle-monster-controls";
import { BattleAftermath } from "./battle-aftermath";
import { BattleEventLog } from "./battle-event-log";

import {
  coveBossDisplayCards,
  monsterCardName,
  type MonsterDisplayEntry,
} from "../shared/resolve-monster-skill-display";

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
  dispatch: import("../dungeon-sandbox/view-props").DungeonDispatch;
  reset?: (seed: number, layout: SandboxLayout) => void;
  layout: SandboxLayout | "dungeon";
  events: readonly GameEvent[];
  commands: readonly Command[];
  notice?: ReactNode;
  formal?: boolean;
  quickBattle?: boolean;
}) {
  const [replayBoard, setReplayBoard] = useState(false);
  const [folded, fold] = useState<string[]>([]);
  const [seed, setSeed] = useState("1");
  const shortcuts = useBattleShortcuts((s) => s.enabled);
  const [selectedLayout, setSelectedLayout] = useState<SandboxLayout>("basic");
  const [skillId, setSkillId] = useState<string | null>("");
  const [pickedSkill, setPickedSkill] = useState(false);
  const [targetId, setTargetId] = useState("soldier");
  const [targetAreaId, setTargetAreaId] = useState("");
  const [emptyAreaMode, setEmptyAreaMode] = useState(false);
  const [emptyAreaId, setEmptyAreaId] = useState("");
  const [selection, setSelection] = useState({ context: "", ids: [] as string[] });
  const [tabChoice, setTab] = useState<{ game: GameState; tab: BattleTab }>();
  const [dockFocus, setDockFocus] = useState<{ id: string; aim: Aim }>();
  const [aim, setAim] = useState<Aim>({ ids: [] });
  const [path, setPath] = useState<string[]>([]);
  const [provisionId, setProvisionId] = useState("");
  const [provisionTargetId, setProvisionTargetId] = useState(formal ? "" : "hero-0");
  const [provisionEffect, setProvisionEffect] = useState<ProvisionEffect>("heal");
  const [previousGame, setPreviousGame] = useState(game);
  const formalUi = useTabletopFormalUi();
  const [changes, setChanges] = useState<UnitChanges>();
  // 读档和引擎命令都会替换不可变状态，旧的选择不能跨越这条边界。
  if (formal && game !== previousGame) {
    const action = formalUi?.feedback?.action;
    setChanges(
      action && "events" in action ? unitChanges(previousGame.battle, game.battle) : undefined,
    );
    setPreviousGame(game);
    setPickedSkill(false);
    if (game.battle?.monsterAction?.targetId !== previousGame.battle?.monsterAction?.targetId)
      setProvisionTargetId("");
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
    if (!sameActor && after?.turn.type !== "monster") setProvisionTargetId("");
    if (!sameActor || !skillId || after.turn.usedSkillIds.includes(skillId)) setSkillId("");
    setTab(
      (sameActor ||
        (after?.turn.type === before?.turn.type &&
          (after?.turn.type === "awaitingInitiative" || after?.turn.type === "monster"))) &&
        tabChoice?.tab === "provisions" &&
        commands.at(-1)?.type === "useProvision" &&
        game.battle?.provisions?.some((p) => battleProvisionEffects(p).length > 0)
        ? { game, tab: "provisions" }
        : sameActor &&
            (tabChoice?.tab === "room" ||
              (tabChoice?.tab === "move" && after.turn.actions < before.turn.actions))
          ? { game, tab: tabChoice.tab }
          : undefined,
    );
  }
  const battle = game.battle!;
  const { safeStart, autoDraw } = formalUi ?? {};
  const collectorLootPending = game.dungeon?.roomCards?.active?.tileId === "room_tile:ruins:12";
  const displayData = formal ? questBattleData : battleData;
  const displayMonsters: readonly MonsterDisplayEntry[] = [
    ...displayData.monsters,
    ...(displayData.bossMonsters ?? []),
    ...coveBossDisplayCards,
    ...(battle.monsters ?? []),
  ];
  const heroes = byStance(battle.entities.filter((e) => e.side === "hero"));
  const livingHeroes = heroes.filter((e) => !e.dead);
  const losses = heroes.filter((h) => h.dead);
  const atDoor = livingHeroes.filter((h) => h.life !== undefined && h.wounds >= h.life);
  const rescues = new Map<string, { by: string; saved: string; rounds: number[] }>();
  for (const r of formalUi?.lastBattle?.rescues ?? []) {
    const key = JSON.stringify([r.by, r.saved]);
    const row = rescues.get(key) ?? { ...r, rounds: [] as number[] };
    row.rounds.push(r.round);
    rescues.set(key, row);
  }
  const activeProvisionTargetId = livingHeroes.some((entity) => entity.id === provisionTargetId)
    ? provisionTargetId
    : (livingHeroes.find((h) => h.id === battle.monsterAction?.targetId)?.id ??
      (formal && battle.encounter?.turn.type === "hero"
        ? battle.encounter.turn.actorId
        : undefined) ??
      livingHeroes[0]?.id ??
      "");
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
  const estate = game.dungeon?.deathTrinketChoice ?? game.dungeon?.replacementPreparation?.choice;
  const pending =
    estate ??
    battle.pending?.choice ??
    (dungeonChoice?.id.startsWith("cove-shipwreck-provision:") ? dungeonChoice : undefined);
  const comparisons = useMemo(() => (formal ? attackOfferPreview(game) : []), [formal, game]);
  const trinketPreview = !!game.trinketChoice || battle.pending?.type === "heroAttackTrinkets";
  const pendingArea =
    battle.pending?.type === "shuffleArea" || battle.pending?.type === "monsterMove";
  const shuffled = battle.shuffleIntents[0];
  const frozen = !!pending || battle.shuffleIntents.length > 0 || !!formalUi?.turnReview;
  const opportunities = useMemo(
    () => (formal && !frozen ? currentSkillTargets(game) : undefined),
    [formal, frozen, game],
  );
  const actorSkills = displayData.skills
    .filter((s) => actor?.skillIds.includes(s.id) && battle.skills.some((c) => c.id === s.id))
    .map((s) => ({ ...s, ...battle.skills.find((c) => c.id === s.id)! }));
  const noSkill = opportunities && [...opportunities.values()].every((value) => value === "未找到");
  const emptyOnly =
    opportunities &&
    !noSkill &&
    ![...opportunities.values()].some((v) => v === "角色" || v === "自身") &&
    !skillId;
  const skill =
    formal && (skillId === null || emptyOnly)
      ? undefined
      : (actorSkills.find((s) => s.id === skillId) ??
        (formal && turn?.type === "hero"
          ? (actorSkills.find(
              (s) => opportunities?.get(s.id) === "角色" || opportunities?.get(s.id) === "自身",
            ) ??
            actorSkills.find(
              (s) => opportunities?.has(s.id) && opportunities.get(s.id) !== "未找到",
            ) ??
            (!noSkill ? actorSkills.find((s) => !turn.usedSkillIds.includes(s.id)) : undefined))
          : actorSkills[0]));
  const skillBack =
    actor?.form === "beast" &&
    skill &&
    Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(skill.id)
      ? skill.back_face_skill
      : null;
  const cardDetails = skill && (
    <>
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
    </>
  );
  const skillCaption =
    skill && turn?.type === "hero"
      ? (skillBack?.name ?? skill.name) +
        " · " +
        skillActionCost +
        " 行动 · " +
        (turn.actions === skillActionCost
          ? formalUi?.roundOrder
            ? "用后确认回合"
            : "用后结束回合"
          : "用后剩 " + (turn.actions - skillActionCost) + " 行动")
      : "";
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
    if (formal) {
      if (!number) return label;
      const title = label === entity?.monsterCardId || label === id ? "怪物" : label;
      return (finalSequence ? "棋子 " : "") + number + " · " + title;
    }
    const duplicates = battle.entities.filter(
      (e) => e.monsterCardId && e.monsterCardId === entity?.monsterCardId,
    );
    return matchedName && duplicates.length > 1
      ? label + " #" + (duplicates.indexOf(entity!) + 1)
      : label;
  };
  const actorName = (id: string) => (formal ? heroName(entityName(id)) : entityName(id));
  const send = (command: Command) => {
    dispatch(
      command,
      formal &&
        quickBattle &&
        command.type === "drawInitiative" &&
        safeStart &&
        battle.light === 5 &&
        livingHeroes.every(
          (h) =>
            h.wounds === 0 &&
            h.stress === 0 &&
            !h.statusStacks?.some((s) => s.kind === "bleed" || s.kind === "blight"),
        )
        ? "fastDraw"
        : formal && quickBattle && autoDraw
          ? "autoDraw"
          : undefined,
    );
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
  const turnText =
    battle.pending?.type === "turnStartProvision"
      ? "全队补给 · 回合开始效果待结算"
      : !turn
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
    supplies.find((item) =>
      battleProvisionEffects(item).some(
        (effect) =>
          !provisionWarning(
            livingHeroes.find((h) => h.id === activeProvisionTargetId),
            effect,
            battle.light,
          ),
      ),
    ) ??
    supplies.find((item) => battleProvisionEffects(item).length > 0) ??
    supplies[0];
  const provisionEffects: readonly ProvisionEffect[] = provision
    ? battleProvisionEffects(provision)
    : [];
  const effect = provisionEffects.includes(provisionEffect) ? provisionEffect : provisionEffects[0];
  const provisionWindow = !estate && battle.pending?.type === "turnStartProvision";
  const canUseProvision =
    !!turn &&
    (provisionWindow ||
      (!frozen &&
        (turn.type === "awaitingInitiative" ||
          turn.type === "hero" ||
          (turn.type === "monster" && !!action?.positioned))));

  // 先攻、怪物回合和待选时可展开库存。只有引擎允许的窗口才能实际使用。
  const checkingSupplies = tabChoice?.game === game && tabChoice.tab === "provisions";
  const expandableStock =
    formal &&
    !estate &&
    (turn?.type === "awaitingInitiative" ||
      turn?.type === "monster" ||
      (turn?.type === "hero" && !!pending));
  const showStock = !formal || !turn || (canUseProvision && !expandableStock) || checkingSupplies;
  const showSupplyInputs =
    !formal ||
    (showStock &&
      provision &&
      provisionEffects.length > 0 &&
      (canUseProvision || checkingSupplies));
  const recipient = livingHeroes.find((h) => h.id === activeProvisionTargetId);
  const unhealable = effect === "heal" && healingForbidden(battle, activeProvisionTargetId);
  const warning = provisionWarning(recipient, effect, battle.light);
  const provisionSummary =
    formal && provision && effect && recipient
      ? "耗 1 " +
        provisionLabels[provision.face] +
        " · " +
        (effect === "raiseLight" ? "全队" : actorName(recipient.id)) +
        " " +
        (effect === "heal" ? healLabel(recipient) : provisionEffectLabels[effect]) +
        "（不耗行动）"
      : undefined;
  const price = provision && provisionStress(game.dungeon, provision.face);
  const provisionHint = !provision
    ? reserved
      ? null
      : "队伍没有剩余补给。"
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
  const showPartyHints = formalUi?.showPartyHints;
  useLayoutEffect(() => {
    if (!showPartyHints) return;
    const labels = new Map<string, string>();
    for (const hero of livingHeroes) {
      const pick = targeting?.options.get(hero.id);
      const result = intent?.board.forecast?.find((row) => row.targetId === hero.id);
      const incoming = intent?.board.threats?.find((row) => row.id === hero.id);
      if (incoming) labels.set(hero.id, incoming.primary ? "主目标" : "同受攻击");
      else if (pick?.selected) {
        const hp =
          result?.effect === "heal" &&
          (result.remaining.fixed.length ? result.remaining.fixed : result.remaining.hit);
        labels.set(hero.id, hp && hp.length ? "已选 → " + hp.join("/") : "已选");
      } else if (pick?.choose) labels.set(hero.id, "可选");
      else if (
        tab === "provisions" &&
        showSupplyInputs &&
        effect !== "raiseLight" &&
        recipient?.id === hero.id
      )
        labels.set(hero.id, "接收补给");
    }
    showPartyHints(labels);
  }, [livingHeroes, targeting, intent, showPartyHints, tab, showSupplyInputs, effect, recipient]);
  useLayoutEffect(() => () => showPartyHints?.(new Map()), [showPartyHints]);
  const partyClick = formalUi?.partyClick;
  useEffect(() => {
    if (!partyClick || !formal) return;
    partyClick.current = (id) => {
      if (tab === "provisions" && showSupplyInputs) {
        if (effect === "raiseLight" || !livingHeroes.some((h) => h.id === id)) return false;
        setProvisionTargetId(id);
        return true;
      }
      const choose = targeting?.options.get(id)?.choose;
      if (!choose) return false;
      choose();
      return true;
    };
    return () => {
      partyClick.current = null;
    };
  }, [formal, partyClick, targeting, tab, showSupplyInputs, effect, livingHeroes]);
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
    setPickedSkill(true);
    setSkillId(id);
    setAim({ ids: [] });
    setSelection({ context: "", ids: [] });
  }, []);
  const changeTab = (tab: BattleTab) => {
    setPickedSkill(false);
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
        document.querySelector(
          "dialog:modal,.tt-root--detail-open,.tt-log__panel,.save-more[open],.tt-top__goal[open]",
        )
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
        if (next === "provisions" && expandableStock) {
          event.preventDefault();
          setTab(checkingSupplies ? undefined : { game, tab: "provisions" });
          return;
        }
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
  }, [
    formal,
    frozen,
    cancel,
    tab,
    turn,
    actorSkills,
    pickSkill,
    shortcuts,
    changeTab,
    send,
    game,
    expandableStock,
    checkingSupplies,
  ]);
  const nextForm = finalSequence?.progress.status === "awaitingDeployment";
  const finale = !!finalSequence && !nextForm && finalSequence.current?.id === "heartOfDarkness";
  const remainingForms = finalSequence
    ? finalSequence.forms.length - finalSequence.progress.completedForms.length - Number(!nextForm)
    : 0;
  const finishAction = layout === "dungeon" &&
    (turn?.type === "finished" || (turn?.type === "halted" && turn.reason === "heroesDefeated")) &&
    !game.dungeon?.campaignFailure && (
      <button
        type="button"
        className="battle-finish"
        onClick={() =>
          send(
            nextForm
              ? { type: "deployFinalBattleForm", startBattle: true }
              : { type: "finishDungeonBattle" },
          )
        }
      >
        {nextForm
          ? "部署并迎战下一形态"
          : turn.type === "halted"
            ? "结算英雄全灭"
            : finalSequence?.progress.status === "fighting"
              ? finalSequence.current?.id === "heartOfDarkness"
                ? "确认最终战胜利"
                : "确认击败当前形态"
              : "返回地牢地图"}
      </button>
    );
  const drawAction = turn?.type === "awaitingInitiative" && !frozen && (
    <button
      className="draw-initiative"
      aria-keyshortcuts={shortcuts ? "D" : undefined}
      title={shortcuts ? "D · 抽取先攻" : undefined}
      onClick={() => send({ type: "drawInitiative" })}
    >
      {formalUi?.roundOrder ? "继续自动顺序" : "抽取先攻"}
    </button>
  );
  const startOption =
    formal && provisionWindow && pending?.options.find((o) => o.id === "continue");
  const report =
    formal &&
    !finalSequence &&
    !pending &&
    finishAction &&
    turn?.type === "finished" &&
    formalUi?.lastBattle;
  const reviewing = report && !replayBoard ? report : undefined;
  const lastResult = formal ? battleResultLine(events, actorName, skillName) : undefined;
  const primary =
    startOption && pending ? (
      <button
        type="button"
        onClick={() =>
          send({ type: "resolveChoice", choiceId: pending.id, optionId: startOption.id })
        }
      >
        {playerText(game, humanizeChoiceOptionLabel(startOption.label, startOption.id), actorName)}
      </button>
    ) : turn?.type === "monster" && !frozen && actor ? (
      <MonsterStep actor={actor} battle={battle} action={action} send={send} />
    ) : (
      drawAction
    );
  const freeItems = !estate &&
    (!formal || !finishAction || coreTrinketFreeActions(game).some((a) => !a.problem)) && (
      <CoreTrinketActions
        game={game}
        send={send}
        foldUnavailable={expandableStock && !checkingSupplies}
      />
    );
  const stockControls = showStock && (
    <fieldset data-action-group="provisions" disabled={!canUseProvision}>
      <legend>
        {formal ? "补给 · 不耗行动" : "免费补给"} · {battle.provisions?.length ?? 0}/16
      </legend>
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
                  <option key={item.id} value={item.id} disabled={isQuestProvisionId(item.id)}>
                    {isQuestProvisionId(item.id)
                      ? "任务药水 · 净化喷泉"
                      : provisionLabels[item.face]}{" "}
                    #{index + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
          {effect !== "raiseLight" && (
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
          )}
          <label>
            效果
            <select
              aria-label="补给效果"
              value={effect ?? ""}
              onChange={(event) => setProvisionEffect(event.target.value as ProvisionEffect)}
            >
              {provisionEffects.map((effect) => (
                <option key={effect} value={effect}>
                  {effect === "heal" ? healLabel(recipient) : provisionEffectLabels[effect]}
                </option>
              ))}
            </select>
          </label>
          <button
            aria-label={formal ? "使用补给（不耗行动）" : "免费使用补给"}
            disabled={!provision || !effect || !activeProvisionTargetId || (formal && unhealable)}
            data-limited={formal && !!warning}
            aria-description={
              formal ? [provisionSummary, warning].filter(Boolean).join(" · ") : undefined
            }
            onClick={() =>
              provision &&
              effect &&
              activeProvisionTargetId &&
              (!formal ||
                confirmProvision(warning, provision.face, actorName(activeProvisionTargetId))) &&
              send({
                type: "useProvision",
                provisionId: provision.id,
                targetId: activeProvisionTargetId,
                effect,
              })
            }
          >
            {provisionSummary ?? (formal ? "使用补给（不耗行动）" : "免费使用补给")}
          </button>
          {formal && canUseProvision && recipient && effect && (
            <p className="supply-hint supply-recipient" aria-live="polite">
              {effect !== "raiseLight" && (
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
              )}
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
  );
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
      {layout === "dungeon" && !formal && (
        <p className="sandbox-note">
          真实房间部署 · 每名英雄装备三个 I 级技能；战后保留状态与补给。
          {finishAction}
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
            {!nextForm && encounterForcesRetreatAfterRound(game, 4)
              ? `第 ${battle.encounter?.round ?? "—"} 轮 / 4`
              : `第 ${battle.encounter?.round ?? "—"} 轮`}
          </span>
          {!formal && <span>光照 {battle.light}</span>}
          <strong data-testid="turn-status">{turnText}</strong>
          {frozen && (
            <span data-testid="pending-status">
              {step.label} ·
              {provisionWindow
                ? formal
                  ? "可使用补给（不耗行动），其他行动暂不可用"
                  : "可免费使用补给，其他行动暂不可用"
                : "其他行动已冻结"}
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
              quickBattle,
              hideArrows: !!reviewing,
              ...(dockFocus?.aim === aim && { dockTarget: dockFocus.id }),
              report: reviewing ? (
                <BattleAftermath battle={battle} report={reviewing} name={actorName} />
              ) : null,
              ...(!reviewing &&
                (events.at(-1)?.type === "commandRefused" || battle.infectedOakDisinfected
                  ? { alert: notice }
                  : { notice })),
              ...(canUseProvision &&
                intent.board.threats?.length &&
                supplies.some((item) =>
                  battleProvisionEffects(item).some((e) => e !== "raiseLight"),
                ) && {
                  prepareSupplies: (id: string) => {
                    setProvisionTargetId(id);
                    if (effect === "raiseLight") {
                      const personal = supplies.find((item) =>
                        battleProvisionEffects(item).some((e) => e !== "raiseLight"),
                      );
                      if (personal) setProvisionId(personal.face);
                    }
                    setTab({ game, tab: "provisions" });
                  },
                }),
              context:
                pending && battle.pending?.type === "monsterMove" ? (
                  <MonsterDestinations game={game} choice={pending} name={actorName} />
                ) : pending && battle.pending?.type === "monsterDisplace" ? (
                  <div className="move-readout">
                    <strong>选择挤出对象和落点</strong>
                    <p>{step.hint}</p>
                  </div>
                ) : pending && trinketPreview ? (
                  <section className="move-readout" aria-label="饰品结算预览">
                    <DefenceForecast game={game} choice={pending} name={actorName} />
                    {formal &&
                      game.trinketChoice?.command.type === "moveHero" &&
                      !game.trinketChoice.command.path.length && (
                        <p>本次原地结束移动，增加速度也不会改变落点。仍可选择翻面。</p>
                      )}
                    {comparisons
                      .filter((c) => !folded.includes(c.id))
                      .map((c) => {
                        const line = (rows: typeof c.before) =>
                          rows
                            .map(
                              (r) =>
                                actorName(r.targetId) +
                                " " +
                                (r.outcome === "crit"
                                  ? "暴击"
                                  : r.outcome === "miss"
                                    ? "落空"
                                    : "命中") +
                                (r.damageDealt ?? r.printedAmount ?? ""),
                            )
                            .join("、");
                        const old = line(c.before),
                          next = line(c.after);
                        return (
                          <p key={c.id}>
                            当前 {old} · {battle.trinkets?.cards.find((t) => t.id === c.id)?.name}{" "}
                            {old === next ? "本次命中和数值不变" : "改为 " + next}
                            {c.penalty !== undefined &&
                              c.penalty < 0 &&
                              " · 翻面后可选精准 " + c.penalty}
                          </p>
                        );
                      })}
                    <p>{step.hint}</p>
                  </section>
                ) : !pending && turn?.type === "hero" ? (
                  tab === "stance" ? (
                    <StanceComparison battle={battle} name={actorName} skillName={skillName} />
                  ) : tab === "loot" ? (
                    <section className="chest-readout" aria-label="宝箱位置">
                      <strong>战利品 · 剩余 {battle.loot?.placed.length ?? 0} 个宝箱</strong>
                      {battle.loot?.placed.map((t, i) => (
                        <p key={i}>
                          区域 {t.areaId} ·{" "}
                          {t.areaId === actor?.areaId ? "在当前区域" : "需移至同区"}
                        </p>
                      ))}
                    </section>
                  ) : null
                ) : null,
              changes,
              result: reviewing ? "" : (lastResult ?? ""),
            }
          }
          pendingArea={!!pendingArea}
          collectorLootPending={collectorLootPending}
          entityName={entityName}
          onSelectEntity={formalUi?.selectBattleEntity}
        />
        <BattleActionsSurface
          draftUndo={
            !heroTurn
              ? undefined
              : tab === "move" && path.length
                ? { label: "撤销路径", undo: () => setPath(path.slice(0, -1)) }
                : tab === "skills" && hasAim
                  ? { label: "取消选中", undo: () => setAim({ ids: aim.ids.slice(0, -1) }) }
                  : tab === "skills" && pickedSkill && skill
                    ? { label: "取消技能", undo: cancel }
                    : undefined
          }
          primary={primary}
          skillDetails={
            formal &&
            heroTurn &&
            tab === "skills" &&
            skill && (
              <>
                <h3>{skillCaption}</h3>
                {!skillBack && <p>{skillPreview(skill)}</p>}
                {cardDetails}
              </>
            )
          }
          level={actor?.heroLevel ?? actor?.level ?? stat?.level}
          formal={formal}
          tab={tab}
          onTab={changeTab}
          supplyInspection={
            expandableStock
              ? {
                  available: canUseProvision,
                  decision: pending?.id,
                  panel: (
                    <>
                      {checkingSupplies ? (
                        stockControls
                      ) : (
                        <div className="battle-stock-brief">
                          {!provisionWindow && (
                            <span>
                              {canUseProvision
                                ? "可先用补给 · 不消耗行动"
                                : "队伍补给 · 此时仅可查看"}
                            </span>
                          )}
                          <div>
                            {groups
                              .filter((g) => g.items.length)
                              .map((g) => (
                                <span key={g.face}>
                                  <ProvisionIcon face={g.face} />
                                  {g.face === "tool" ? "工具" : g.label} <b>{g.items.length}</b>
                                </span>
                              ))}
                            {reserved > 0 && (
                              <span>
                                任务药水 <b>{reserved}</b>
                              </span>
                            )}
                            {!battle.provisions?.length && "已用完"}
                          </div>
                        </div>
                      )}
                      {freeItems}
                    </>
                  ),
                  open: checkingSupplies,
                  toggle: () => setTab(checkingSupplies ? undefined : { game, tab: "provisions" }),
                }
              : null
          }
          heroTurn={turn?.type === "hero"}
          awaitingDraw={turn?.type === "awaitingInitiative"}
          concluding={!!finishAction && !pending && !canUseProvision}
          actor={actor}
          actions={!provisionWindow && turn?.type === "hero" ? turn.actions : undefined}
          supplies={battle.provisions?.length ?? 0}
          caption={
            estate
              ? game.dungeon?.deathTrinketChoice
                ? "分配遗物"
                : "准备替补"
              : nextForm
                ? "形态交接"
                : provisionWindow && actor
                  ? "回合开始 · " + actorName(actor.id)
                  : actor?.hero
                    ? turnText.replace(actor.hero, heroName(actor.hero))
                    : turnText
          }
        >
          <h2>行动面板</h2>
          {reviewing && (
            <>
              {notice}
              {lastResult && (
                <p className="battle-outcome" aria-label="上一步结算" aria-live="polite">
                  {lastResult}
                  <PartyImpact changes={changes} battle={battle} name={entityName} />
                </p>
              )}
            </>
          )}
          {report ? (
            <div className="review-actions">
              {finishAction}
              <button
                type="button"
                aria-pressed={replayBoard}
                onClick={() => setReplayBoard(!replayBoard)}
              >
                {replayBoard ? "查看战果" : "回看战场"}
              </button>
              <span>
                {report.outcome === "victory" ? "返回地图后结算房间收益" : "返回地图处理撤退"}
              </span>
            </div>
          ) : (
            formal && !pending && finishAction
          )}

          {formal &&
            !pending &&
            finishAction &&
            formalUi?.lastBattle &&
            finalSequence &&
            turn?.type === "finished" && (
              <div className="battle-debrief" aria-label="本场收支">
                <strong>
                  {turn.outcome === "victory" ? "战斗胜利" : "撤退"} · {formalUi.lastBattle.round}{" "}
                  轮{" "}
                  {formalUi.lastBattle.gold !== 0 &&
                    " · 金币 " +
                      (formalUi.lastBattle.gold > 0 ? "+" : "") +
                      formalUi.lastBattle.gold}{" "}
                  · 消耗补给 {formalUi.lastBattle.spent}
                </strong>
                {losses.length > 0 && (
                  <b className="estate-risk">
                    阵亡 {losses.map((h) => actorName(h.id)).join("、")}{" "}
                    {!finalSequence && " · 队伍缺 " + losses.length + " 人"}
                  </b>
                )}
                {finale && (
                  <b>
                    {livingHeroes.length} 人幸存 · {atDoor.length} 人仍在死门
                  </b>
                )}
                {!finale && atDoor.length > 0 && (
                  <b>
                    {atDoor.length} 人在死门 · 恢复至少 1 点生命可脱离
                    {battle.provisions?.some((p) => battleProvisionEffects(p).includes("heal"))
                      ? " · 有治疗补给，留意下一次使用时机"
                      : " · 暂无治疗补给"}
                  </b>
                )}
                {nextForm &&
                  livingHeroes.map((h) => {
                    const stacks =
                      h.statusStacks?.filter((s) => s.kind === "bleed" || s.kind === "blight") ??
                      [];
                    return (
                      stacks.length > 0 && (
                        <b key={h.id}>
                          {actorName(h.id)} · 持续伤害 {stacks.length} 层，合计{" "}
                          {stacks.reduce((n, s) => n + (s.amount ?? 0), 0)}，回合开始时结算
                          {atDoor.includes(h) ? "，须判定死门" : ""} · 绷带{" "}
                          {supplies.filter((p) => p.face === "bandage").length} · 药水{" "}
                          {supplies.filter((p) => p.face === "potion").length}
                        </b>
                      )
                    );
                  })}
                <span>
                  {livingHeroes
                    .map(
                      (h) =>
                        actorName(h.id) +
                        " " +
                        (h.life === undefined
                          ? "—"
                          : Math.max(0, h.life - h.wounds) + "/" + h.life) +
                        (atDoor.includes(h) ? "（死门）" : ""),
                    )
                    .join("　")}
                </span>
                {turn.outcome === "victory" && (
                  <small>
                    {finalSequence
                      ? remainingForms > 0
                        ? "还剩 " + remainingForms + " 战 · 英雄状态和姿态保留，不休息、不恢复。"
                        : "确认后结束战役，查看完整战报。"
                      : "返回地图后结算房间收益"}
                  </small>
                )}
                {!!rescues.size && (
                  <details>
                    <summary>
                      脱离死门 ·{" "}
                      {[...rescues.values()]
                        .map(
                          (r) =>
                            actorName(r.by) +
                            (r.by === r.saved ? "自救" : "救助" + actorName(r.saved)) +
                            " " +
                            r.rounds.length +
                            " 次",
                        )
                        .join(" · ")}
                    </summary>
                    {[...rescues].map(([key, r]) => (
                      <p key={key}>
                        {actorName(r.by)} → {actorName(r.saved)} · 第 {r.rounds.join("、")} 轮
                      </p>
                    ))}
                  </details>
                )}
              </div>
            )}
          {formal &&
            heroTurn &&
            actor?.life !== undefined &&
            actor &&
            actor.wounds >= actor.life && (
              <p className="door-watch" role="alert">
                仍在死门 · 治疗至少 1 点可脱离。
                {actor.statusStacks
                  ?.filter((s) => s.kind === "bleed" || s.kind === "blight")
                  .map(
                    (s) =>
                      (s.kind === "bleed" ? "流血" : "腐蚀") +
                      " " +
                      s.amount +
                      " × " +
                      s.remaining +
                      " 回合",
                  )
                  .join("、")}{" "}
                再受伤须掷死门骰。
              </p>
            )}
          {formal && nextForm && finalSequence.current && (
            <p>
              下一战 ·{" "}
              {
                {
                  ancestor1: "先祖第一形态",
                  ancestor2: "先祖第二形态",
                  gestatingHeart: "孕育之心",
                  heartOfDarkness: "黑暗之心",
                }[finalSequence.current.id]
              }{" "}
              · 直接部署，不补人
            </p>
          )}
          {!expandableStock && stockControls}
          {!expandableStock && freeItems}
          {!turn && (
            <button
              className={formal ? "start-encounter" : undefined}
              disabled={frozen}
              onClick={() => send(startBattleCommand)}
            >
              开始战斗
            </button>
          )}
          {!estate &&
            game.dungeon &&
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
          {formal && turn?.type === "awaitingInitiative" && (
            <div className="initiative-draw-info">
              <InitiativeDeck
                candidatesOnly
                encounter={battle.encounter}
                candidates={Object.fromEntries(
                  (["hero", "monster"] as const).flatMap((side) => {
                    if (!battle.encounter?.deck.includes(side)) return [];
                    const next = readInitiativeActor(game, side);
                    return next ? [[side, actorName(next.id)]] : [];
                  }),
                )}
              />
            </div>
          )}
          {!formal && drawAction}
          {formal &&
            quickBattle &&
            turn?.type === "awaitingInitiative" &&
            !frozen &&
            supplies.some((p) => battleProvisionEffects(p).length > 0) && (
              <button
                type="button"
                title="只放弃本次抽牌后、回合开始前的补给。持续伤害可能进入死门时仍暂停。"
                onClick={() => dispatch({ type: "drawInitiative" }, "fastDraw")}
              >
                抽先攻并跳过本次起手补给
              </button>
            )}
          {estate ? (
            <EstateDecision key={estate.id} game={game} dispatch={dispatch} />
          ) : (
            pending && (
              <fieldset
                className="choice"
                data-reaction={trinketPreview || undefined}
                data-opening={!!startOption || undefined}
                key={pending.id}
              >
                <legend className={startOption ? "sr-only" : undefined}>
                  {formal && battle.pending?.type === "shuffleArea" && shuffled ? (
                    "强制位移 · " + actorName(shuffled.entityId)
                  ) : (
                    <>
                      待选决策 ·{" "}
                      {pending.actorId
                        ? actorName(pending.actorId)
                        : provisionWindow && actor
                          ? actorName(actor.id)
                          : "当前玩家"}
                    </>
                  )}
                </legend>
                {(!formal || !provisionWindow) && (
                  <p>{playerText(game, pending.prompt, actorName)}</p>
                )}
                {battle.pending?.type === "shuffleArea" && shuffled && (
                  <p>
                    {formal
                      ? pending.actorId &&
                        "由" +
                          (formalUi?.owners?.get(pending.actorId)
                            ? formalUi.owners.get(pending.actorId) + " · "
                            : "") +
                          actorName(pending.actorId) +
                          "选择落点 · "
                      : "被位移：" + actorName(shuffled.entityId) + " · "}
                    当前区域 {battle.entities.find((e) => e.id === shuffled.entityId)?.areaId}
                    {battle.pending.path.length > 0 &&
                      ` · 已选路径 ${battle.pending.path.join(" → ")}`}
                  </p>
                )}
                {formal && provisionWindow && actor?.side === "hero" && (
                  <StartRisk hero={actor} supplies={supplies} />
                )}
                {(!formal ||
                  (!trinketPreview &&
                    battle.pending?.type !== "monsterMove" &&
                    battle.pending?.type !== "monsterDisplace")) && (
                  <p className="muted">
                    {formal && provisionWindow
                      ? supplies.some((item) => battleProvisionEffects(item).length)
                        ? "结算前可使用补给，不消耗行动。"
                        : step.hint
                      : step.hint}
                  </p>
                )}
                {formal &&
                  quickBattle &&
                  provisionWindow &&
                  turn?.type === "monster" &&
                  pending.options.length === 1 &&
                  pending.options[0]?.id === "continue" && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          { type: "resolveChoice", choiceId: pending.id, optionId: "continue" },
                          "fastMonster",
                        )
                      }
                    >
                      本次不用补给，自动结算怪物行动
                    </button>
                  )}
                {formal && battle.pending?.type === "monsterDisplace" ? (
                  <DisplacementChoice
                    game={game}
                    choice={pending}
                    name={actorName}
                    choose={(optionId) =>
                      send({ type: "resolveChoice", choiceId: pending.id, optionId })
                    }
                  />
                ) : formal && battle.pending?.type === "inventoryOverflow" && battle.provisions ? (
                  <DiscardSupplies
                    choice={pending}
                    items={battle.provisions}
                    choose={(optionId) =>
                      send({ type: "resolveChoice", choiceId: pending.id, optionId })
                    }
                  />
                ) : (
                  pending.options.map((option) => {
                    if (option === startOption) return null;
                    const charm = charmPreview(battle, option.id, option.label);
                    const optional =
                      game.trinketChoice &&
                      pending.options.some((o) => o.id === "continue") &&
                      (charm || comparisons.some((c) => c.id === option.id));
                    const hidden = optional && folded.includes(option.id);
                    const action = (
                      <button
                        key={option.id}
                        data-unnecessary={
                          comparisons.some(
                            (c) =>
                              c.id === option.id &&
                              c.before.length === c.after.length &&
                              c.before.every(
                                (r, i) =>
                                  r.targetId === c.after[i]?.targetId &&
                                  r.outcome === c.after[i]?.outcome &&
                                  r.wounds === c.after[i]?.wounds &&
                                  r.damageDealt === c.after[i]?.damageDealt,
                              ),
                          ) || undefined
                        }
                        onClick={() =>
                          send({ type: "resolveChoice", choiceId: pending.id, optionId: option.id })
                        }
                      >
                        {playerText(
                          game,
                          humanizeChoiceOptionLabel(option.label, option.id),
                          actorName,
                        )}
                        {charm && (
                          <small>
                            {" "}
                            ·{" "}
                            {formatStatusStackLabel({
                              ...charm,
                              remaining: charm.duration,
                            })}{" "}
                            ·{" "}
                            {charm.actual === undefined
                              ? "抗性待判定"
                              : charm.immune
                                ? "免疫，追加无效"
                                : charm.resistant
                                  ? "抗性 −1，" +
                                    (charm.actual ? "剩 " + charm.actual + " 回合" : "追加无效")
                                  : "无对应抗性"}
                          </small>
                        )}
                      </button>
                    );
                    if (!optional) return action;
                    const title =
                      battle.trinkets?.cards.find((t) => t.id === option.id)?.name ??
                      option.label.split("：")[0];
                    return (
                      <span key={option.id}>
                        {!hidden && action}
                        <button
                          type="button"
                          className="fold-item"
                          aria-expanded={!hidden}
                          onClick={() =>
                            fold(
                              hidden
                                ? folded.filter((k) => k !== option.id)
                                : [...folded, option.id],
                            )
                          }
                        >
                          {hidden ? "展开 " + title : "本场收起 " + title}
                        </button>
                      </span>
                    );
                  })
                )}
              </fieldset>
            )
          )}
          {!pending && battle.shuffleIntents.length > 0 && (
            <button data-intent="primary" onClick={() => send({ type: "resolveShuffles" })}>
              结算位移
            </button>
          )}
          {turn?.type === "hero" && (!formal || !pending) && (
            <>
              <fieldset data-action-group="move" disabled={!heroTurn}>
                <legend>
                  移动 · 速度 {stat?.speed}
                  {stat?.speed != null &&
                    intent?.limit != null &&
                    intent.limit > stat.speed &&
                    " · 含可选加成最多 " + intent.limit + " 步"}
                </legend>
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
                      className="move-destination"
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
                  {(!turn.mustMove || path.length > 0) && (
                    <button
                      className={path.length ? "confirm-move" : "stay-put"}
                      data-intent={path.length ? "primary" : "danger"}
                      disabled={formal && !!move?.reason}
                      onClick={() => send({ type: "moveHero", actorId: actor!.id, path })}
                    >
                      {formal && turn.actions === 1
                        ? (path.length ? "移至 " + path.at(-1) : "原地移动") +
                          (formalUi?.roundOrder ? " · 最后行动" : " 并结束回合")
                        : path.length
                          ? "确认移动"
                          : "原地移动（花1行动）"}
                    </button>
                  )}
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
                    <p>
                      {move?.reason ??
                        (move?.mustMove
                          ? "落点已满，下一行动必须离开"
                          : turn.actions === 1
                            ? formalUi?.roundOrder
                              ? "移动后核对预演，再结束回合"
                              : "移动后结束回合，留意落点效果"
                            : "移动不改变姿态")}
                    </p>
                    {tab === "move" && intent && (intent.warnings?.length || intent.projected) ? (
                      <div className="move-readout">
                        {intent.warnings?.map((line, i) => (
                          <p key={i} className="caution">
                            {line}
                          </p>
                        ))}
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
                                    Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(
                                      s.id,
                                    );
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
                    ) : null}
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
                          (battle.loot.placed.some((t) => t.areaId === actor?.areaId)
                            ? "，当前位置可拾取"
                            : "，须移动至同区")
                        : "场上没有宝箱"}
                  </p>
                )}
              </fieldset>
              <RoomActions game={game} send={send} frozen={frozen} />
              <fieldset data-action-group="stance" disabled={!heroTurn || turn.mustMove}>
                <legend>{formal ? "换姿态 · 消耗 1 行动，所在区域不变" : "换姿态"}</legend>
                <StanceActions
                  game={game}
                  battle={battle}
                  formal={formal}
                  send={send}
                  name={actorName}
                  skillName={skillName}
                />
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
                {(noSkill || emptyOnly) && tab === "skills" ? (
                  <OtherHeroActions
                    game={game}
                    reason={
                      emptyOnly
                        ? "仅有空区可选。先预览移动后的攻击，或点技能选择空区。"
                        : skillId
                          ? targeting?.problem
                          : undefined
                    }
                    name={actorName}
                    send={send}
                    hasSupplies={
                      canUseProvision &&
                      supplies.some((item) => battleProvisionEffects(item).length > 0)
                    }
                    open={(next, route) => {
                      changeTab(next);
                      if (route) setPath(route);
                    }}
                  />
                ) : formal && !skill ? (
                  <>
                    <p className="hand-prompt">
                      {skillId === null ? "点选手牌查看可用目标和消耗" : "本回合没有未使用的技能"}
                    </p>
                    <div className="cast-controls">
                      <button type="button" disabled>
                        取消技能 Esc
                      </button>
                      <button type="button" disabled>
                        请先选择技能
                      </button>
                    </div>
                  </>
                ) : (
                  formal &&
                  targeting &&
                  skill && (
                    <SkillAim
                      battle={battle}
                      aim={aim}
                      setAim={setAim}
                      onPreview={(id) => setDockFocus(id ? { id, aim } : undefined)}
                      targeting={targeting}
                      forecast={intent?.board.forecast}
                      name={actorName}
                      send={send}
                      cancel={cancel}
                      caption={skillCaption}
                      skill={skill}
                      back={!!skillBack}
                      alternative={
                        alternative && (
                          <button
                            type="button"
                            className="try-another-skill"
                            onClick={() => pickSkill(alternative.id)}
                          >
                            试选 {alternative.name}
                          </button>
                        )
                      }
                    />
                  )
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
              {!formal && skill && (
                <details open data-action-group="skills" className="tt-battle-skill-detail">
                  <summary hidden>技能详情 · {skillBack?.name ?? skill.name}</summary>
                  {cardDetails}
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
              planVisible={!!intent?.board.plan}
              intended={intent?.board.threats?.map((t) => t.id)}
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
