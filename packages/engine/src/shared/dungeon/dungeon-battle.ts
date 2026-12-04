import { monsterShuffleResist } from "../core/monster-defence";
import {
  shriekerIRealCombatActive,
  shriekerHigherRealCombatActive,
  finishShriekerHigherBattle,
  finishShriekerIBattle,
} from "../../weald/bosses/shrieker/shrieker-i-finish";
import {
  pounderIRealCombatActive,
  finishPounderIBattle,
  pounderHigherRealCombatActive,
  finishPounderHigherBattle,
} from "../../weald/bosses/pounder/pounder-i-finish";
import {
  hagIRealCombatActive,
  finishHagIBattle,
  hagHigherRealCombatActive,
  finishHagHigherBattle,
} from "../../weald/bosses/hag/hag-i-finish";
import { dungeonMonsterPoolCatalogValid } from "../core/monster-pool-validation";
import { ruinsIRealCombatActive, finishRuinsIBattle } from "../../core/bosses/ruins/ruins-i-finish";
import {
  necromancerIRealCombatActive,
  finishNecromancerIBattle,
} from "../../core/bosses/necromancer/necromancer-i-finish";
import {
  necromancerIIRealCombatActive,
  finishNecromancerIIBattle,
} from "../../core/bosses/necromancer/necromancer-ii-finish";
import {
  necromancerIIIRealCombatActive,
  finishNecromancerIIIBattle,
} from "../../core/bosses/necromancer/necromancer-iii-finish";
import {
  prophetIIRealCombatActive,
  finishProphetIIBattle,
} from "../../core/bosses/prophet/prophet-ii-finish";
import {
  prophetIIIRealCombatActive,
  finishProphetIIIBattle,
} from "../../core/bosses/prophet/prophet-iii-finish";
import {
  collectorIIRealCombatActive,
  finishCollectorIIBattle,
} from "../../core/bosses/collector/collector-ii-finish";
import {
  collectorIIIRealCombatActive,
  finishCollectorIIIBattle,
} from "../../core/bosses/collector/collector-iii-finish";
import {
  fanaticIIRealCombatActive,
  finishFanaticIIBattle,
} from "../../core/bosses/fanatic/fanatic-ii-finish";
import {
  fanaticIIIRealCombatActive,
  finishFanaticIIIBattle,
} from "../../core/bosses/fanatic/fanatic-iii-finish";
import { skillBelongsToFormalHero } from "../core/formal-roster-catalog";
import { questMonsterDeploymentHold } from "../quest/quest-monster-deployment";
import { deployDarkestOrdinaryEncounter } from "../../core/darkest/darkest-ordinary-encounter-deploy";
import { finishDarkestDungeonBattle } from "../../core/darkest/darkest-finish-battle";
import { darkestOrdinaryDeploymentHold } from "../../core/darkest/darkest-ordinary-monster-deploy";
import { darkestMidBossDeploymentHold } from "../../core/bosses/darkest/darkest-mid-boss-runtime";
import { darkestMidBossCombatActive } from "../../core/bosses/darkest/darkest-mid-boss-deploy";
import { darkestOrdinaryCombatActive } from "../../core/darkest/darkest-ordinary-encounter-deploy";
import {
  questMonsterDeploymentMatchesPlan,
  questMonsterOutsidePoolInstanceIds,
  readQuestMonsterPlanAtRoom,
  readQuestMonsterStatBonuses,
} from "../quest/quest-monster-spawn";
import {
  applyTemporarySkillUpgrades,
  restoreTemporarySkillUpgrades,
} from "../hamlet/hamlet-embark";
import { darkestBossVictoryAfterEncounter } from "../../core/bosses/darkest/darkest-content";
import { readCurioRoomAlwaysGuarded } from "./dungeon-curio-room";
import { readRoomTile } from "../core/room-tile-selection";
import {
  applyWealdBattleSetup,
  wealdBattleCreationEnabled,
} from "../../weald/battle/dungeon-battle-setup";
import {
  applyCoveBattleSetup,
  coveBattleCreationEnabled,
} from "../../cove/battle/dungeon-battle-setup";
import {
  selectWealdRoomTile,
  wealdRoomCardFromUnknown,
} from "../../weald/rooms/room-tile-selection";
import { coveRoomCardFromUnknown, selectCoveRoomTile } from "../../cove/rooms/room-tile-selection";
import { wealdPackSelected } from "../../weald/mechanics";
import { applyCoveQuestBattleAreaMarkers } from "../../cove/quests/cove-quest-area-markers";
import { covePackSelected } from "../../cove/mechanics";
import type { CoveRoomTileGeometry } from "../../../../data/src/cove/tiles/room-tile-geometry";
import {
  fungalResearchProgressFromBattle,
  isFungalResearchQuest,
} from "../../weald/quests/fungal-research-quest";
import {
  recordWealdCroneKillOnBattleFinish,
  wealdCroneExceptionObjectiveActive,
  WEALD_CRONE_EXCEPTION_CARD_ID,
  WEALD_CRONE_EXCEPTION_INSTANCE_ID,
} from "../../weald/quests/circle-of-witches-spawn";
import { coveConsumeSetAsideAfterEncounter } from "../../cove/quests/set-aside";
import {
  recordDisinfectionOakOnBattleFinish,
  isDisinfectionQuest,
} from "../../weald/quests/disinfection-quest";
import { readDungeonQuestProgress } from "./dungeon-quest";
import { readCampaignLevel } from "../hamlet/hamlet-campaign";
import { hasApprovedHigherMonsterFields } from "../../../../data/src/core/monsters/verified-monster-entry";
import { createBattleState, rejectBattleCommand, skillTargetView } from "../battle/battle";
import type { BattleEntity, BattleSetup } from "../battle/battle";
import type { WealdRoomTile } from "../../../../data/src/weald/tiles/room-tile";
import { roomTileBattleAreas } from "../battle/battle-monster-movement";
import { readActiveStygianRoom, stygianRoomBattleAreas } from "../core/stygian-room-effects";
import { createLootState } from "../trinkets/loot";
import { createRng } from "../core/rng";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { readMonsterAttackView, resolveMonsterSkillEffects } from "../core/monster-skill";
import { isMonsterSupportSkill } from "../battle/battle-monster-support";
import { resolveDarkestMonsterSupport } from "../../core/darkest/darkest-monster-support";
import { readPrintedRange, readPrintedTargets } from "../../core/heroes/hero-skill";
import type { HeroSkillResolution } from "../../core/heroes/hero-skill";
import { applyBattleSkillStatuses } from "../battle/battle-skill-status";
import { statusProjection } from "../core/status";
import { isGuardedDungeonRoom, awaitDungeonRoomCurio } from "./dungeon-curio-room";
import {
  allRuinsRoomCardIds,
  objectiveRoomBattleAreas,
  objectiveRoomClearsOnVictory,
  objectiveRoomResolutionAfterVictory,
  readSetAsideRoomCardIds,
} from "./dungeon-objective";
import {
  ordinaryRoomCardsInCatalog,
  ORDINARY_EXPEDITION_ROOM_COUNT,
  readExpeditionRoomRegion,
} from "./expedition-room-catalog";
import { heroSkillSlotCount, questHeroSkillCount } from "../../core/heroes/hero-loadout";
import { readMonsterSelfStatuses } from "../core/monster-self-status";
import type { StatusEffect } from "../core/status";
import { readBasicQuest } from "../../../../data/src/core/quests/basic-quests";
import { stagecoachWaitingTokens, recoveryBuildingLevel } from "../hamlet/hamlet-buildings";
import { ownedHeroSkills } from "../../core/heroes/hero-loadout";
import {
  isBoneBearerRally,
  boneBearerRallyProblem,
} from "../../core/bosses/collector/collected-vestal";
import { dungeonMonsterPoolThrough } from "../core/monster-pool-runtime";
import {
  applyBossThreatAfterBattleToPool,
  clearedBossThreatScriptIdAfterVictory,
} from "../../core/bosses/threat-campaign";
import {
  completeCurioRoomWithoutCurioDraw,
  shouldSkipCurioDrawInCurioRoom,
  withLargeMonsterSpawnGuard,
} from "../../core/bosses/threat-passive-runtime";
import { recordLocationBossDefeatsOnThreatCleared } from "../../core/bosses/establish-imminent-threat";
import { buildWealdHigherMonsterCatalog } from "../../weald/monsters/higher-monster-catalog";
import { approvedWealdTaskMonster } from "../../weald/monsters/task-monster-catalog";
import { buildCoveHigherEmbarkMonsterCatalog } from "../../cove/monsters/embark-monster-catalog";
import { coveForcedOutsidePoolIds } from "../../cove/quests/forced-monsters";
import { forcedWealdTaskOutsideIds } from "../../weald/quests/task-forced-monsters";
import {
  finishCoveBossBattle,
  readCoveDeployedCombatEntry,
} from "../../cove/bosses/cove-boss-deploy";
import { resolveEncounterBossScriptId } from "../../core/bosses/encounter-rules";
import { isBossQuestId } from "../../core/bosses/quest-bridge";
import { firstBattleThreatEntry } from "../../core/bosses/necromancer/necromancer-ii-army";

/** R15–18、R-048、R-051、R-055：只接真实部署，缺字段原子拒绝。 */
export function startDungeonBattle(state: GameState): ApplyResult {
  const d = state.dungeon;
  const roomCard = d?.roomCards?.cards.find((c) => c.id === d.roomCards?.active?.cardId);
  const wealdCard = wealdRoomCardFromUnknown(roomCard);
  const coveCard = coveRoomCardFromUnknown(roomCard);
  const selected =
    wealdCard && wealdPackSelected(d?.contentPacks)
      ? selectWealdRoomTile(wealdCard, d?.roomCards?.active?.tileId)
      : coveCard && covePackSelected(d?.contentPacks)
        ? selectCoveRoomTile(coveCard, d?.roomCards?.active?.tileId)
        : readRoomTile(roomCard, d?.roomCards?.active?.tileId);
  const active = d?.monsterPool?.active;
  const room = d?.rooms.find((r) => r.id === d.position);
  const refuse = (message: string) => rejectBattleCommand(state, message);
  if (d?.darkest) {
    if (
      selected.status === "matched" &&
      d.darkest.ordinaryDeployment &&
      (selected.tile.roomId === "room:darkest:01" || readActiveStygianRoom(d))
    )
      return deployDarkestOrdinaryEncounter(state);
    const darkestHold = darkestOrdinaryDeploymentHold(d) ?? darkestMidBossDeploymentHold(d);
    if (darkestHold) return refuse(darkestHold);
  }
  if (
    !d ||
    state.battle ||
    d.phase !== "awaitingRoom" ||
    d.pending ||
    active?.roomId !== d.position ||
    room?.cleared ||
    !isGuardedDungeonRoom(d) ||
    !d.roomCards?.active?.tileId ||
    d.roomCards.active.roomId !== d.position ||
    selected.status !== "matched" ||
    d.mustLeaveRoomId === d.position ||
    !d.explorationSetup ||
    !d.battleCatalog ||
    d.heroes.length !== 4
  )
    return refuse("需要已核实房间与真实怪物部署，不能创建独立沙盒替代");
  const { tile, deployment } = selected;
  const questHold = questMonsterDeploymentHold(d);
  if (questHold) return refuse(questHold);
  const { heroStats: stats, skills, monsters: catalogMonsters } = d.battleCatalog;
  if (!partitionsValid(d)) return refuse("房间 / 怪物牌池不守恒，拒绝战斗交接");
  const forcedCoveIds = coveForcedOutsidePoolIds(d);
  const forcedCoveSpawns = active.monsters.filter((spawn) =>
    forcedCoveIds.includes(spawn.instanceId),
  );
  const forcedCoveCards = forcedCoveSpawns.length
    ? [...buildCoveHigherEmbarkMonsterCatalog(2), ...buildCoveHigherEmbarkMonsterCatalog(3)].filter(
        (card) => forcedCoveSpawns.some((spawn) => spawn.cardId === card.id),
      )
    : [];
  const monsters = [
    ...catalogMonsters.map(
      (card) => forcedCoveCards.find((forced) => forced.id === card.id) ?? card,
    ),
    ...forcedCoveCards.filter((forced) => !catalogMonsters.some((card) => card.id === forced.id)),
  ];
  const heroes: BattleEntity[] = [];
  for (const hero of d.heroes) {
    const plans = hero.nextQuestSkillUpgrades;
    if (
      plans !== undefined &&
      (!Array.isArray(plans) ||
        plans.some(
          (p) =>
            !p || typeof p.originalSkillId !== "string" || typeof p.temporarySkillId !== "string",
        ))
    )
      return refuse(`${hero.id} 的临时技能计划无效（R34）`);
    if (plans?.length) {
      const original = {
        ...hero,
        skillIds: restoreTemporarySkillUpgrades([hero])[0]!.skillIds ?? [],
      };
      const reapplied = applyTemporarySkillUpgrades([original], d.battleCatalog);
      if (
        !ownedHeroSkills(original, d.battleCatalog) ||
        !("heroes" in reapplied) ||
        JSON.stringify(reapplied.heroes[0]!.skillIds) !== JSON.stringify(hero.skillIds)
      )
        return refuse(`${hero.id} 的临时技能与拥有原卡不符（R34、R-048）`);
    }
    const stat = stats.find((s) => s.id === hero.heroStatId);
    const selected = hero.skillIds?.map((id) => skills.find((s) => s.id === id));
    const slots = heroSkillSlotCount(stat?.level ?? 0);
    if (
      !stat ||
      !stat.attributesVerified ||
      ![1, 2, 3].includes(stat.level) ||
      hero.level !== stat.level ||
      (hero.heroLevel !== undefined && hero.heroLevel !== stat.level) ||
      hero.life !== stat.life ||
      !hero.stance ||
      hero.dead ||
      hero.wounds === undefined ||
      !selected ||
      selected.length !== questHeroSkillCount(hero) ||
      new Set(hero.skillIds).size !== questHeroSkillCount(hero) ||
      selected.some(
        (s) =>
          !s ||
          !skillBelongsToFormalHero(stat.name ?? "", s) ||
          ![1, 2, 3].includes(s.level) ||
          s.verification.unverified ||
          hero.permanentlyRemovedSkillIds?.includes(s.id) ||
          (!plans?.some((p) => p.temporarySkillId === s.id) &&
            Array.from({ length: s.level - 1 }, (_, i) => i + 1).some((level) => {
              const previous = skills.filter(
                (c) =>
                  skillBelongsToFormalHero(stat.name ?? "", c) &&
                  c.name === s.name &&
                  c.level === level &&
                  !c.verification.unverified,
              );
              return (
                !s.name ||
                previous.length !== 1 ||
                !hero.permanentlyRemovedSkillIds?.includes(previous[0]!.id)
              );
            })),
      )
    )
      return refuse(`${hero.id} 缺少获批属性或${slots || "2+HL"}个有效装备技能（R-048、R-051）`);
    heroes.push({
      ...hero.combat,
      diseaseId: hero.diseaseId ?? null,
      quirkIds: hero.quirkIds ?? [],
      ...(hero.deathReason ? { deathReason: hero.deathReason } : {}),
      id: hero.id,
      side: "hero",
      hero: stat.name,
      heroStatId: stat.id,
      heroLevel: stat.level,
      life: stat.life,
      skillIds: hero.skillIds!,
      stance: hero.stance,
      areaId: deployment.heroes[hero.stance],
      wounds: hero.wounds,
      stress: hero.stress,
      dodge: stat.dodge,
      dead: false,
      guard: hero.combat?.guard ?? false,
      bleed: hero.combat?.bleed ?? [],
      blight: hero.combat?.blight ?? [],
      ...(hero.statusStacks
        ? {
            statusStacks: hero.statusStacks,
            ...statusProjection(hero.statusStacks, hero.combat?.innateProtection),
          }
        : {}),
      ...(hero.resolveTested === undefined ? {} : { resolveTested: hero.resolveTested }),
      ...(hero.resolveCardId === undefined ? {} : { resolveCardId: hero.resolveCardId }),
    });
  }
  const entities: BattleEntity[] = [];
  const statusProbes: { actorId: string; resolution: HeroSkillResolution }[] = [];
  const selfProbes: { actorId: string; effects: readonly StatusEffect[] }[] = [];
  for (const spawn of active.monsters) {
    const card = monsters.find((m) => m.id === spawn.cardId);
    if (
      !card ||
      !("skills" in card) ||
      card.verification.unverified ||
      card.speed === undefined ||
      !card.stanceGroups
    )
      return refuse(`${spawn.cardId} 的完整战斗字段待核实；保留真实部署，不重抽（R-048）`);
    const identity = d.monsterPool!.cards.find((entry) => entry.combatCardId === spawn.cardId);
    const questPlan = readQuestMonsterPlanAtRoom(d);
    const questSpawned =
      questPlan &&
      questMonsterDeploymentMatchesPlan(d, questPlan) &&
      readQuestMonsterStatBonuses(d, spawn.cardId);
    const allowPrintedLevel =
      questSpawned &&
      questPlan!.printedMonsterLevel !== null &&
      card.level === questPlan!.printedMonsterLevel;
    // R-197 / QUEST p5：Rising Threat 强制守卫抽到的 II 级怪可高于本地牢等级（仅该实例）。
    const curioGuardSpawn =
      d.curioRoom?.guardInstanceId === spawn.instanceId &&
      d.curioRoom.roomId === d.position &&
      d.curioRoom.stage === "guarded" &&
      readCurioRoomAlwaysGuarded(d) !== null;
    // R-253：只放行目标房指定的 II Crone 实例，不授予随机池高等级资格。
    const croneException =
      wealdPackSelected(d.contentPacks) &&
      wealdCroneExceptionObjectiveActive(d) &&
      spawn.instanceId === WEALD_CRONE_EXCEPTION_INSTANCE_ID &&
      card.id === WEALD_CRONE_EXCEPTION_CARD_ID &&
      card.level === 2;
    const wealdLocal =
      wealdPackSelected(d.contentPacks) &&
      d.monsterPool?.location === "weald" &&
      d.monsterPool.wealdInstances?.some(
        (entry) =>
          entry.instanceId === spawn.instanceId &&
          entry.cardId === card.id &&
          entry.stanceSlots === spawn.stanceSlots,
      );
    const coveLocal =
      covePackSelected(d.contentPacks) &&
      d.monsterPool?.location === "cove" &&
      d.monsterPool.coveInstances?.some(
        (entry) =>
          entry.combatReady &&
          entry.instanceId === spawn.instanceId &&
          entry.cardId === card.id &&
          entry.stanceSlots === spawn.stanceSlots,
      );
    const approvedWealdHigher =
      wealdLocal &&
      ((d.whisperingWoodsQuest === true && d.questDistribution?.questId === "quest:weald:p015") ||
        d.wealdHigherQuestOffers === "tasks-v1") &&
      d.monsterPool?.wealdSourceVersion === "higher-v1" &&
      (d.monsterPool.wealdMonsterLevel === 2 || d.monsterPool.wealdMonsterLevel === 3) &&
      JSON.stringify(card) ===
        JSON.stringify(
          buildWealdHigherMonsterCatalog(d.monsterPool.wealdMonsterLevel).find(
            (entry) => entry.id === card.id,
          ),
        );
    const approvedForcedWeald =
      d.wealdHigherQuestOffers === "tasks-v1" &&
      forcedWealdTaskOutsideIds(d).includes(spawn.instanceId) &&
      JSON.stringify(card) === JSON.stringify(approvedWealdTaskMonster(card.id));
    const approvedForcedCove =
      covePackSelected(d.contentPacks) &&
      d.monsterPool?.location === "cove" &&
      forcedCoveIds.includes(spawn.instanceId) &&
      forcedCoveCards.some((forced) => forced === card);
    const approvedForced = approvedForcedWeald || approvedForcedCove;
    // C-008 / R-082–083 与 R-263：核准范围和真实当地实例同时匹配才放行。
    if (
      !croneException &&
      (card.level !==
        (approvedForced
          ? card.level
          : wealdLocal
            ? approvedWealdHigher
              ? d.monsterPool!.wealdMonsterLevel!
              : 1
            : coveLocal
              ? (d.monsterPool!.coveMonsterLevel ?? 1)
              : identity?.level) ||
        (!approvedForced &&
          !allowPrintedLevel &&
          !curioGuardSpawn &&
          card.level > d.explorationSetup.dungeonLevel) ||
        (card.level !== 1 &&
          !approvedForced &&
          !approvedWealdHigher &&
          !coveLocal &&
          !hasApprovedHigherMonsterFields(card)))
    )
      return refuse(`${card.name} 的等级 / 高等级限定批准不符，保留部署（R-082、R-083、R-048）`);
    if (!Number.isSafeInteger(card.dodge) || card.dodge < 0)
      return refuse(`${card.name} 缺少唯一已核实 Dodge`);
    if (
      !card.resistances ||
      card.resistances.some((icon) => !["confirmed", "confirmed_rulebook"].includes(icon.naming))
    )
      return refuse(`${card.name} 缺少获批抗性栏，不能猜Shuffle防御（R-048）`);
    for (const skill of card.skills) {
      if (isBoneBearerRally(card.id, skill.slot)) {
        const problem = boneBearerRallyProblem(card);
        if (problem) return refuse(problem);
        continue;
      }
      const self = readMonsterSelfStatuses(card, skill.slot);
      if (self.status === "refused") return refuse(`${card.name}：${self.reason}`);
      if (self.status === "ready") {
        selfProbes.push({ actorId: spawn.instanceId, effects: self.effects });
        continue;
      }
      const attack = readMonsterAttackView(card, skill.slot);
      if (attack.status === "refused") return refuse(`${card.name}：${attack.reason}`);
      const range = readPrintedRange(attack.view),
        targets = readPrintedTargets(attack.view);
      if (range.kind !== "exact" || targets.kind !== "exact")
        return refuse(`${card.name} 的技能射程 / 目标尚未完整接入`);
      if (isMonsterSupportSkill(card.id, skill.slot)) {
        const support = resolveDarkestMonsterSupport(card, skill.slot, {
          targetSide: "monster",
          targetWounds: 0,
          areaDistance: range.distance,
        });
        if (support.status === "refused") return refuse(`${card.name}：${support.reason}`);
        continue;
      }
      const probe = resolveMonsterSkillEffects(
        card,
        skill.slot,
        {
          actor: { id: spawn.instanceId, wounds: 0 },
          target: skillTargetView(heroes[0]!),
          areaDistance: range.distance,
          targetsInArea: targets.max,
          light: d.explorationSetup.light,
          shuffleChoice: "push",
          untargetedHeroesBesideTarget: [],
        },
        1,
      );
      if (
        probe.status === "refused" ||
        probe.resolution.skipped.some((e) => e.code === "effect_lines")
      )
        return refuse(
          `${card.name} 技能 ${skill.slot} 的完整效果尚未接入${probe.status === "refused" ? `：${probe.reason}` : ""}，保留部署，不进入半场战斗（R-048）`,
        );
      statusProbes.push({
        actorId: spawn.instanceId,
        resolution: {
          ...probe.resolution,
          targetStatusEffects:
            attack.view.rules?.statuses?.filter((e) => e.scope === "target") ??
            probe.resolution.targetStatusEffects ??
            [],
        },
      });
      if ((probe.resolution.targetDisease || probe.resolution.targetNegativeQuirk) && !d.conditions)
        return refuse("疾病或怪癖技能需要完整条件目录，保留部署（R26–27）");
    }
    const statBonuses = readQuestMonsterStatBonuses(d, spawn.cardId);
    const spawnedMonster = {
      id: spawn.instanceId,
      side: "monster" as const,
      hero: null,
      monsterCardId: card.id,
      life: card.life + (statBonuses?.lifeBonus ?? 0),
      dodge: card.dodge + (statBonuses?.dodgeBonus ?? 0),
      areaId: spawn.areaId,
      stance: spawn.stance,
      stanceSlots: spawn.stanceSlots,
      shuffleResist: monsterShuffleResist(card),
      wounds: 0,
      skillIds: [] as readonly string[],
      guard: false,
      dead: false,
      ...(card.innateProtection === undefined
        ? {}
        : {
            innateProtection: card.innateProtection,
            protection: card.innateProtection,
          }),
      bleed: [] as readonly string[],
      blight: [] as readonly string[],
    };
    const guarded = withLargeMonsterSpawnGuard(d, spawnedMonster, card);
    if (guarded.status === "refused")
      return refuse(`Big Troubles：${guarded.reason}（${card.name}）`);
    entities.push(guarded.entity);
  }
  try {
    const wealdTile: WealdRoomTile | undefined =
      wealdCard && selected.status === "matched" ? (selected.tile as WealdRoomTile) : undefined;
    const coveTile: CoveRoomTileGeometry | undefined =
      coveCard && selected.status === "matched"
        ? (selected.tile as CoveRoomTileGeometry)
        : undefined;
    const wealdMechanics = wealdTile && d ? wealdBattleCreationEnabled(d, wealdTile) : false;
    const coveMechanics = coveTile && d ? coveBattleCreationEnabled(d, coveTile) : false;
    let battleSetup: BattleSetup = {
      roomName: tile.name,
      ...(d.trinkets ? { trinkets: d.trinkets } : {}),
      ...(d.conditions ? { conditions: d.conditions } : {}),
      heroStats: stats,
      entities: [...heroes, ...entities],
      skills,
      monsters: monsters.map((card) => {
        const bonus = readQuestMonsterStatBonuses(d, card.id);
        return bonus?.lifeBonus ? { ...card, life: card.life + bonus.lifeBonus } : card;
      }),
      areas:
        wealdTile || coveTile
          ? []
          : objectiveRoomBattleAreas(
              stygianRoomBattleAreas(
                roomTileBattleAreas(tile as Parameters<typeof roomTileBattleAreas>[0]),
                d,
              ),
              d,
            ),
      light: d.explorationSetup.light,
      provisions: d.explorationSetup.provisions,
      resolveCards: d.resolveCards,
      lootAreas: deployment.lootAreas,
      ...(wealdTile || coveTile || d.activeBossThreatScriptId === "boss:ruins:necromancer:3"
        ? { monsterStanceAreas: deployment.monsters }
        : {}),
      lootPool: { ...(d.lootPool ?? createLootState()), gold: d.gold },
      provisionWindows: true as const,
    };
    if (wealdTile) battleSetup = applyWealdBattleSetup(battleSetup, wealdTile, wealdMechanics);
    if (coveTile) battleSetup = applyCoveBattleSetup(battleSetup, coveTile, coveMechanics, d);
    const battleBase = createBattleState(state.seed, battleSetup).battle!;
    const battleAreas = applyCoveQuestBattleAreaMarkers(
      d,
      battleBase.areas,
      d.roomCards?.active?.cardId,
    );
    const battle = { ...battleBase, areas: battleAreas };
    for (const probe of selfProbes) {
      const statuses = applyBattleSkillStatuses(
        battle,
        battle.entities,
        probe.actorId,
        [],
        undefined,
        battle.rngCursor,
        probe.effects,
      );
      if (statuses.status === "refused") return refuse(`怪物自身效果尚未接入：${statuses.reason}`);
    }
    for (const probe of statusProbes) {
      for (const hero of heroes) {
        const statuses = applyBattleSkillStatuses(battle, battle.entities, probe.actorId, [
          { ...probe.resolution, targetId: hero.id },
        ]);
        if (statuses.status === "refused")
          return refuse(`怪物完整效果尚未接入：${statuses.reason}，保留真实部署（R-048）`);
      }
    }
    const firstBattle = firstBattleThreatEntry(d);
    if (firstBattle.status === "refused") return refuse(firstBattle.reason);
    return {
      state: {
        ...state,
        dungeon: { ...firstBattle.dungeon, phase: "inBattle" },
        battle: {
          ...battle,
          rngCursor: d.cursor,
          ...(isDisinfectionQuest(d) && d.disinfectedOakRoomIds?.includes(d.position)
            ? { infectedOakDisinfected: true }
            : {}),
          choiceCursor: d.decision,
          resolveDecks: d.resolveDecks,
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `进入 ${tile.name}；保留英雄装备与状态，沿用地牢 RNG / 补给 / 有限宝箱池（R15–18）`,
        },
      ],
    };
  } catch (error) {
    return refuse(`战斗交接数据无效：${error instanceof Error ? error.message : String(error)}`);
  }
}

/** R25、R-059：仅完成的战斗可回传一次；R-068 / mutualWipeout 不发胜利或撤退奖励。 */
export function finishDungeonBattle(state: GameState): ApplyResult {
  if (readCoveDeployedCombatEntry(state, "siren")) return finishCoveBossBattle(state, "siren");
  if (readCoveDeployedCombatEntry(state, "shambler"))
    return finishCoveBossBattle(state, "shambler");
  if (readCoveDeployedCombatEntry(state, "drowned-crew"))
    return finishCoveBossBattle(state, "drowned-crew");
  if (shriekerHigherRealCombatActive(state)) return finishShriekerHigherBattle(state);
  if (shriekerIRealCombatActive(state)) return finishShriekerIBattle(state);
  if (pounderIRealCombatActive(state)) return finishPounderIBattle(state);
  if (pounderHigherRealCombatActive(state)) return finishPounderHigherBattle(state);
  if (hagIRealCombatActive(state)) return finishHagIBattle(state);
  if (hagHigherRealCombatActive(state)) return finishHagHigherBattle(state);
  if (prophetIIIRealCombatActive(state)) return finishProphetIIIBattle(state);
  if (prophetIIRealCombatActive(state)) return finishProphetIIBattle(state);
  if (ruinsIRealCombatActive(state, "prophet")) return finishRuinsIBattle(state, "prophet");
  if (collectorIIIRealCombatActive(state)) return finishCollectorIIIBattle(state);
  if (collectorIIRealCombatActive(state)) return finishCollectorIIBattle(state);
  if (ruinsIRealCombatActive(state, "collector")) return finishRuinsIBattle(state, "collector");
  if (fanaticIIIRealCombatActive(state)) return finishFanaticIIIBattle(state);
  if (fanaticIIRealCombatActive(state)) return finishFanaticIIBattle(state);
  if (ruinsIRealCombatActive(state, "fanatic")) return finishRuinsIBattle(state, "fanatic");
  if (necromancerIIIRealCombatActive(state)) return finishNecromancerIIIBattle(state);
  if (necromancerIIRealCombatActive(state)) return finishNecromancerIIBattle(state);
  if (necromancerIRealCombatActive(state)) return finishNecromancerIBattle(state);
  if (darkestOrdinaryCombatActive(state) || darkestMidBossCombatActive(state))
    return finishDarkestDungeonBattle(state);
  const d = state.dungeon,
    b = state.battle,
    active = d?.monsterPool?.active;
  const turn = b?.encounter?.turn;
  const wipedOut = turn?.type === "halted" && turn.reason === "heroesDefeated";
  if (
    !d ||
    !b ||
    d.phase !== "inBattle" ||
    active?.roomId !== d.position ||
    d.roomCards?.active?.roomId !== d.position ||
    (turn?.type !== "finished" && !wipedOut) ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.loot ||
    b.loot.placed.length
  )
    return rejectBattleCommand(
      state,
      "战斗尚未完成或仍有待选 / 全灭停点，不能回传奖励（R25、Q-52）",
    );
  let pool = d.monsterPool!;
  if (
    !partitionsValid(d) ||
    !Number.isSafeInteger(b.rngCursor) ||
    b.rngCursor < d.cursor ||
    d.heroes.some(
      (h) =>
        !b.entities.some(
          (e) =>
            e.id === h.id &&
            e.side === "hero" &&
            e.life === h.life &&
            e.stance &&
            e.stress !== undefined,
        ),
    )
  )
    return rejectBattleCommand(state, "战后英雄 / 牌池 / RNG 交接不一致，保持原状态");
  if (turn.type === "finished" && b.entities.every((e) => e.side !== "hero" || e.dead))
    return rejectBattleCommand(
      state,
      "英雄全灭不能伪装成胜利或第四轮撤退；保持全灭停点（R25/R-068）",
    );
  if (wipedOut) {
    const dead = b.entities.filter((e) => e.side === "hero");
    const prepared = d.preparedReplacements ?? [];
    const waiting = stagecoachWaitingTokens(d);
    const quest = readBasicQuest(d.questDistribution);
    const catalog = d.battleCatalog;
    if (
      !quest ||
      quest.level !== readCampaignLevel(d) ||
      waiting === null ||
      !catalog ||
      d.pending ||
      d.replacementPreparation ||
      waiting + prepared.length > recoveryBuildingLevel(d, "stagecoach") + 1 ||
      d.heroes.length !== 4 ||
      new Set(d.heroes.map((h) => h.id)).size !== 4 ||
      dead.length !== 4 ||
      new Set(dead.map((h) => h.id)).size !== 4 ||
      dead.some(
        (h) => !h.dead || h.heroStatId !== d.heroes.find((old) => old.id === h.id)?.heroStatId,
      ) ||
      !b.entities.some((e) => e.side === "monster" && !e.dead) ||
      turn.type !== "halted" ||
      turn.monstersDefeated === true ||
      new Set(prepared.map((p) => p.deadHeroId)).size !== prepared.length ||
      new Set(prepared.map((p) => p.hero.id)).size !== prepared.length ||
      prepared.some(({ deadHeroId, hero }) => {
        const stat = catalog.heroStats.find((s) => s.id === hero.heroStatId);
        return (
          !dead.some((h) => h.id === deadHeroId) ||
          !stat?.attributesVerified ||
          !hero.attributesVerified ||
          hero.level !== stat.level ||
          hero.heroLevel !== stat.level ||
          hero.life !== stat.life ||
          !hero.id ||
          dead.some((h) => h.id === hero.id) ||
          hero.dead ||
          hero.wounds !== 0 ||
          hero.stress !== 0 ||
          hero.diseaseId ||
          hero.quirkIds?.length ||
          hero.resolveCardId ||
          hero.resolveTested ||
          hero.combat ||
          hero.statusStacks?.length ||
          hero.nextQuestSkillUpgrades?.length ||
          !Number.isSafeInteger(hero.xp) ||
          hero.xp! < 0 ||
          hero.skillIds?.length !== heroSkillSlotCount(stat.level) ||
          !ownedHeroSkills(hero, catalog) ||
          d.deadHeroNames?.includes(stat.name)
        );
      }) ||
      new Set(prepared.map((p) => catalog.heroStats.find((s) => s.id === p.hero.heroStatId)!.name))
        .size !== prepared.length
    )
      return rejectBattleCommand(
        state,
        "普通任务全灭需要四名真实死者、匹配任务、有效驿站和替补记录（R9/R25）",
      );
    if (waiting + prepared.length < 4)
      return {
        state: { ...state, dungeon: { ...d, campaignFailure: "insufficientWaitingHeroes" } },
        events: [
          {
            type: "dungeonUpdated",
            message: "英雄全灭，驿站及已准备替补不足四人，战役失败；未扣代币或发奖励（R9/R25）",
          },
        ],
      };
  }
  const outsideIds = new Set(questMonsterOutsidePoolInstanceIds(d));
  const ids = [
    ...(pool.remaining ?? []),
    ...pool.discarded,
    ...active.monsters.map((m) => m.instanceId),
  ].filter((instanceId) => !outsideIds.has(instanceId));
  const threatPool = applyBossThreatAfterBattleToPool(d, pool, active.monsters, ids);
  pool = threatPool.pool;
  const shuffledIds = [...threatPool.instanceIds];
  const clearedThreatId = clearedBossThreatScriptIdAfterVictory(state);
  const rng = createRng(state.seed);
  for (let i = 0; i < b.rngCursor; i++) rng.next();
  for (let i = shuffledIds.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [shuffledIds[i], shuffledIds[j]] = [shuffledIds[j]!, shuffledIds[i]!];
  }
  const victory = turn.type === "finished" && turn.outcome === "victory";
  const questId = d.questDistribution?.questId;
  const bossQuestVictory =
    victory &&
    questId &&
    isBossQuestId(questId) &&
    (clearedThreatId !== undefined ||
      resolveEncounterBossScriptId(state) !== undefined ||
      darkestBossVictoryAfterEncounter(state))
      ? (true as const)
      : undefined;
  const heroes = d.heroes.map((hero) => {
    const entity = b.entities.find((e) => e.id === hero.id && e.side === "hero")!;
    return {
      ...hero,
      combat: entity,
      wounds: entity.wounds,
      stress: entity.stress!,
      stance: entity.stance!,
      dead: entity.dead,
      resolveTested: entity.resolveTested,
      resolveCardId: entity.resolveCardId ?? undefined,
      diseaseId: entity.diseaseId ?? null,
      quirkIds: entity.quirkIds ?? [],
      ...(entity.deathReason ? { deathReason: entity.deathReason } : {}),
      statusStacks: entity.statusStacks ?? [],
    };
  });
  const fundraiser = d.questDistribution?.questId === "quest:p003";
  if (fundraiser) {
    const progress = readDungeonQuestProgress({
      ...d,
      roomCards: { ...d.roomCards!, active: null },
      monsterPool: { ...pool, active: null },
    });
    if (progress.status !== "matched") return rejectBattleCommand(state, progress.reason);
  }
  const kind = d.rooms.find((r) => r.id === d.position)?.kind;
  const curioReward = victory && kind === "curio";
  const objectiveRecovery =
    victory && kind === "objective"
      ? objectiveRoomResolutionAfterVictory(d, d.position)
      : undefined;
  const clearsRoom = victory && objectiveRoomClearsOnVictory(d, kind);
  const fungalProgress =
    victory && clearsRoom && isFungalResearchQuest(d)
      ? fungalResearchProgressFromBattle(d, b, kind)
      : null;
  const disinfectionProgress =
    victory && clearsRoom && kind === "objective"
      ? recordDisinfectionOakOnBattleFinish(d, b.infectedOakDisinfected === true)
      : null;
  const bonus = victory ? (kind === "treasure" ? 20 : fundraiser && kind === "lair" ? 10 : 0) : 0;
  const activeCardId = d.roomCards!.active!.cardId;
  const setAside = readSetAsideRoomCardIds(d);
  const { curioRoom: previousCurio, ...returnedDungeon } = d;
  const defeatedMonsterCardIds = victory
    ? b.entities
        .filter((entity) => entity.side === "monster" && entity.dead && entity.monsterCardId)
        .map((entity) => entity.monsterCardId!)
    : [];
  const dungeonBase = recordWealdCroneKillOnBattleFinish(
    clearedThreatId
      ? (() => {
          const { activeBossThreatScriptId: _cleared, ...rest } = returnedDungeon;
          void _cleared;
          return recordLocationBossDefeatsOnThreatCleared(rest, clearedThreatId);
        })()
      : returnedDungeon,
    defeatedMonsterCardIds,
  );
  const { battle: _finished, ...outside } = state;
  void _finished;
  const threatRemovedNote =
    threatPool.removedCombatCardIds.length > 0
      ? `；威胁永久移出 ${threatPool.removedCombatCardIds.join("、")}`
      : "";
  const threatClearedNote = clearedThreatId ? `；击败 Boss，清除迫近威胁 ${clearedThreatId}` : "";
  const result: ApplyResult = {
    state: {
      ...outside,
      dungeon: {
        ...dungeonBase,
        heroes,
        phase: heroes.some((h) => h.dead)
          ? "awaitingReplacement"
          : curioReward || objectiveRecovery
            ? "awaitingRoom"
            : "ready",
        ...(curioReward ? { curioRoom: { ...previousCurio!, stage: "reward" } } : {}),
        ...(heroes.some((h) => h.dead)
          ? { replacementResume: curioReward ? ("roomCurio" as const) : ("ready" as const) }
          : {}),
        cursor: b.rngCursor + shuffledIds.length - 1,
        decision: b.choiceCursor,
        gold: b.loot.gold + bonus,
        lootPool: { ...b.loot, gold: b.loot.gold + bonus },
        resolveDecks: b.resolveDecks ?? d.resolveDecks,
        ...(b.conditions ? { conditions: b.conditions } : {}),
        ...(b.trinkets ? { trinkets: b.trinkets } : {}),
        scoutBonus: false,
        mustLeaveRoomId: victory ? undefined : d.position,
        explorationSetup: {
          ...d.explorationSetup!,
          light: b.light,
          provisions: b.provisions ?? [],
        },
        monsterPool: { ...pool, remaining: shuffledIds, discarded: [], active: null },
        roomCards: {
          ...d.roomCards!,
          active: null,
          discard: setAside.includes(activeCardId)
            ? (d.roomCards!.discard ?? [])
            : [...(d.roomCards!.discard ?? []), activeCardId],
        },
        ...(objectiveRecovery ? { roomResolution: objectiveRecovery } : {}),
        ...(bossQuestVictory ? { bossQuestVictory } : {}),
        ...(fungalProgress ?? {}),
        ...(fungalProgress?.fungalResearchObjectiveMet && kind === "objective"
          ? {
              fungalResearchSecuredRoomCardIds: [
                ...(d.fungalResearchSecuredRoomCardIds ?? []),
                activeCardId,
              ],
            }
          : {}),
        ...(disinfectionProgress ?? {}),
        ...(victory &&
        kind === "objective" &&
        d.wealdHigherQuestOffers === "tasks-v1" &&
        questId === "quest:weald:p009"
          ? { wealdSecuredRoomCardIds: [...(d.wealdSecuredRoomCardIds ?? []), activeCardId] }
          : {}),
        ...(coveConsumeSetAsideAfterEncounter(d, activeCardId, kind) ?? {}),
        rooms: d.rooms.map((r) =>
          r.id === d.position && clearsRoom ? { ...r, cleared: true } : r,
        ),
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: victory
          ? objectiveRecovery
            ? `胜利返回地图：须再花费行动拾取任务目标后目标房才算清理；旁置房间牌保留（R15、QUEST p4）`
            : `胜利返回地图：房间已清理${bonus ? `，${kind === "treasure" ? "宝藏" : "Fundraiser巢穴"}奖励 +${bonus} 金币` : ""}；房间牌弃置、怪物洗回（R15、R25）${threatRemovedNote}${threatClearedNote}`
          : wipedOut
            ? `英雄全灭按逃跑返回地图：房间未清理，无房间奖励，等待全部替补入队；房间牌弃置、怪物洗回（R9/R25/R31）${threatRemovedNote}`
            : `第四轮撤退返回地图：房间未清理，必须先离开；房间牌弃置、怪物洗回（R25）${threatRemovedNote}`,
      },
    ],
  };
  if (!curioReward || heroes.some((h) => h.dead)) return result;
  if (shouldSkipCurioDrawInCurioRoom(result.state.dungeon!)) {
    const skipped = completeCurioRoomWithoutCurioDraw(result.state);
    return { ...skipped, events: [...result.events, ...skipped.events] };
  }
  const reward = awaitDungeonRoomCurio(result.state);
  return { ...reward, events: [...result.events, ...reward.events] };
}

function partitionsValid(d: DungeonState): boolean {
  const pool = d.monsterPool,
    rooms = d.roomCards;
  if (!pool?.active || !rooms?.active || !dungeonMonsterPoolCatalogValid(d)) return false;
  const level = d.explorationSetup?.dungeonLevel ?? readCampaignLevel(d);
  if (![1, 2, 3].includes(level)) return false;
  const catalog = dungeonMonsterPoolThrough(pool, level);
  const outside = questMonsterOutsidePoolInstanceIds(d);
  const ids = [
    ...(pool.remaining ?? []),
    ...pool.discarded,
    ...pool.active.monsters.map((m) => m.instanceId),
  ];
  const expectedCount = catalog.length + outside.length;
  const roomRegion = readExpeditionRoomRegion(d);
  const roomIds = allRuinsRoomCardIds(d, rooms.active.cardId);
  const aside = readSetAsideRoomCardIds(d);
  return (
    !(rooms.deck ?? []).some((id) => aside.includes(id)) &&
    !(rooms.discard ?? []).some((id) => aside.includes(id)) &&
    ids.length === expectedCount &&
    new Set(ids).size === expectedCount &&
    ids.every((id) => outside.includes(id) || catalog.some((c) => c.instanceId === id)) &&
    pool.active.monsters.every(
      (m) =>
        outside.includes(m.instanceId) ||
        catalog.some(
          (c) =>
            c.instanceId === m.instanceId &&
            c.cardId === m.cardId &&
            c.stanceSlots === m.stanceSlots,
        ),
    ) &&
    roomIds.length === ORDINARY_EXPEDITION_ROOM_COUNT &&
    new Set(roomIds).size === ORDINARY_EXPEDITION_ROOM_COUNT &&
    roomIds.every((id) =>
      ordinaryRoomCardsInCatalog(rooms.cards, roomRegion).some((c) => c.id === id),
    )
  );
}
