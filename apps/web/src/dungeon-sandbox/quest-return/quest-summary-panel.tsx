import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../../packages/data/src/warrens/rooms/stygian-rooms";
import type { PendingChoice } from "@ddbg/engine";
import {
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  CURRENT_WARRENS_LEVEL_THREE_QUESTS,
  questPrintedXpCap,
  readBasicQuest,
} from "../../../../../packages/data/src/shared/quests/basic-quests";
import {
  upgradableBuildings,
  recoveryBuildingLevel,
  stagecoachWaitingTokens,
  hamletUpgradeCost,
  canUpgradeHamletBuilding,
  ownedHeroSkills,
  heroSkillSlotCount,
  requiresRuinsActAdvance,
  readRuinsActTransitionReadiness,
} from "@ddbg/engine";
import { buildingLabels } from "../labels";
import { HamletEventSection } from "../hamlet/hamlet-event-section";
import type { DungeonViewProps } from "../view-props";
import { ReplacementHeroActions } from "../expedition/replacement-hero-actions";

export function QuestSummaryPanel({
  game,
  dispatch,
  formal,
  pendingChoice,
}: DungeonViewProps & { pendingChoice: PendingChoice | null | undefined }) {
  const d = game.dungeon!;
  const quest = readBasicQuest(d.questDistribution);
  const advanceRequired = requiresRuinsActAdvance(d);
  const readiness = advanceRequired ? readRuinsActTransitionReadiness(game) : null;
  if (!(d.phase === "exited" || d.hamletReturn)) return null;
  const returnSteps = ["任务摘要与重置", "意志转换与替补", "剩补给换金", "发放 XP", "进入村庄"];
  const returnStepIndex = d.hamlet
    ? 4
    : !d.questSummary
      ? 0
      : !d.hamletReturn
        ? 0
        : d.hamletReturn.phase === "converting" || d.hamletReturn.phase === "awaitingReplacement"
          ? 1
          : d.hamletReturn.phase === "provisions"
            ? 2
            : 3;
  const heroXpMetric = d.questSummary
    ? `${d.questSummary.awarded ? "已发" : "待发"} +${d.questSummary.xpPerHero} XP`
    : "待生成";
  const stagecoachMetric = d.questSummary
    ? `${d.questSummary.awarded ? "已发" : "待发"} +${d.questSummary.stagecoachXp} XP`
    : `${d.stagecoachXp} XP`;
  const provisionCount = d.explorationSetup?.provisions.length ?? 0;
  const lightValue = d.explorationSetup?.light ?? 5;

  return (
    <div data-testid="dungeon-quest-summary" className="ov-exploration-stage">
      {!d.hamlet && (
        <>
          <header className="ov-heading" style={{ marginBottom: "0.4rem" }}>
            <div>
              <p className="ov-eyebrow">05 / RETURN TO HAMLET</p>
              <h1>回村结算</h1>
              <p className="ov-heading__sub">
                规则书 p.32：清状态与洗牌 → 意志转换 → 剩余补给换金 → 发放 XP → 进入村庄
              </p>
            </div>
          </header>
          <div className="ov-steps" aria-label="回村步骤进度">
            {returnSteps.map((step, idx) => (
              <div
                key={step}
                className={[
                  "ov-step",
                  idx < returnStepIndex
                    ? "ov-step--done"
                    : idx === returnStepIndex
                      ? "ov-step--current"
                      : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <b>{idx < returnStepIndex ? "✓" : `0${idx + 1}`}</b>
                {step}
              </div>
            ))}
          </div>
          <div className="ov-metrics" aria-label="回村结算指标">
            <div className="ov-frame ov-metric">
              <span className="ov-metric__label">英雄经验</span>
              <b className="ov-metric__value">{heroXpMetric}</b>
            </div>
            <div className="ov-frame ov-metric">
              <span className="ov-metric__label">驿站经验</span>
              <b className="ov-metric__value">{stagecoachMetric}</b>
            </div>
            <div className="ov-frame ov-metric">
              <span className="ov-metric__label">共享金币</span>
              <b className="ov-metric__value">{d.gold} 金</b>
            </div>
            <div className="ov-frame ov-metric">
              <span className="ov-metric__label">光照 / 剩余补给</span>
              <b className="ov-metric__value">
                {lightValue}/5 · {provisionCount}
              </b>
            </div>
          </div>
        </>
      )}
      <div className="ov-frame ov-return-report">
        <p className="ov-label" style={{ marginBottom: 0 }}>
          {d.hamlet ? "本趟任务战报" : `当前步骤 / ${returnSteps[returnStepIndex]}`}
        </p>
        {d.questSummary ? (
          <p>
            {d.questSummary.name} ·{" "}
            {"taskProgress" in d.questSummary
              ? d.questSummary.questId === "quest:weald:p006"
                ? `击杀 Hateful Virago ${d.questSummary.taskProgress} 只`
                : d.questSummary.questId === "quest:weald:p010"
                  ? `带回 ${d.questSummary.taskProgress} 颗补给（每2颗1XP）`
                  : d.questSummary.questId === "quest:weald:p011"
                    ? `已烧毁 ${d.questSummary.taskProgress} 棵目标橡树`
                    : `任务进度 ${d.questSummary.taskProgress}`
              : "swineSkiverKills" in d.questSummary
                ? `击杀 Swine Skiver ${d.questSummary.swineSkiverKills} 只`
                : "largeCarrionEaterKills" in d.questSummary
                  ? `击杀 Large Carrion Eater ${d.questSummary.largeCarrionEaterKills} 只`
                  : "returnedTrinketIds" in d.questSummary
                    ? `已交还 ${d.questSummary.returnedTrinketIds.length} 件 II 级饰品`
                    : d.questSummary.questId === "quest:weald:p001" &&
                        "broughtBackCount" in d.questSummary
                      ? `带回 ${d.questSummary.broughtBackCount} 个坏死真菌 · 任务目标${d.questSummary.objectiveMet ? "已取得" : "未取得"}`
                      : d.questSummary.questId === "quest:weald:p002" &&
                          "croneKills" in d.questSummary
                        ? `击杀 Crone ${d.questSummary.croneKills} 只`
                        : d.questSummary.questId === "quest:weald:p003" &&
                            "oaksDisinfected" in d.questSummary
                          ? `已消毒 ${d.questSummary.oaksDisinfected} 棵橡树`
                          : d.questSummary.questId === "quest:weald:p005" ||
                              quest?.id === "quest:warrens:p011"
                            ? `已清理 ${d.questSummary.clearedRoomIds.length} 间房（每 2 间 1 XP）`
                            : `${d.questSummary.questId !== "quest:p001" ? "巢穴清理" : "清理"} ${quest?.xpKind === "flat" ? "Boss 定额" : quest ? `${d.questSummary.clearedRoomIds.length} / ${questPrintedXpCap(quest)} 间` : `${d.questSummary.clearedRoomIds.length} 间`}`}{" "}
            · 每名英雄
            {d.questSummary.awarded ? "已发" : "待发"} {d.questSummary.xpPerHero} XP · 驿站
            {d.questSummary.awarded ? "已发" : "待发"} {d.questSummary.stagecoachXp} XP
            {d.questSummary.questId === "quest:p003" &&
              "objectiveMet" in d.questSummary &&
              (d.questSummary.objectiveMet
                ? ` · 捐献${d.questSummary.donatedGold}金币`
                : " · 提前离开，目标未达；跳过捐献")}
          </p>
        ) : (
          <button
            className="ov-btn-primary"
            disabled={!!pendingChoice}
            onClick={() => dispatch({ type: "summarizeDungeonQuest" })}
          >
            生成任务结算摘要
          </button>
        )}
        {!d.hamlet && (
          <div className="ov-return-list" aria-label="队伍回村状态">
            {d.heroes.map((hero) => {
              const name =
                d.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId)?.name ?? hero.id;
              return (
                <div key={hero.id} className="ov-return-row">
                  <strong>{name}</strong>
                  <span className="muted">
                    {hero.dead ? "阵亡" : "生还"} · 伤口 {hero.wounds} · 压力 {hero.stress}/10
                  </span>
                  <span style={{ color: "#c9af79" }}>XP {hero.xp}</span>
                </div>
              );
            })}
          </div>
        )}
        {d.questSummary && !d.hamletReturn && (
          <div>
            <button
              className="ov-btn-primary"
              disabled={!!pendingChoice}
              onClick={() => dispatch({ type: "beginReturnToHamlet" })}
            >
              返回村庄
            </button>
          </div>
        )}
      </div>
      {d.hamletReturn && (
        <section
          className="ov-frame ov-return-report"
          aria-label="回村步骤"
          data-testid="hamlet-return"
        >
          <p>弃牌已洗回 · 状态已移除 · 光照5 · 饰品正置；伤口和压力保留。</p>
          {d.hamletReturn.phase === "converting" && <p>按当前姿态顺序转换意志，请完成怪癖选择。</p>}
          {d.hamletReturn.phase === "awaitingReplacement" && (
            <>
              <p>有英雄永久死亡：先完成死者饰品与驿站替补准备，全部齐备后入队；XP 尚未发放。</p>
              <ReplacementHeroActions game={game} dispatch={dispatch} />
            </>
          )}
          {d.hamletReturn.phase === "provisions" && (
            <>
              <p>可在下方使用补给，剩余每颗兑换1金币；完成后发放XP。</p>
              <div>
                <button
                  className="ov-btn-primary"
                  disabled={!!pendingChoice}
                  onClick={() => dispatch({ type: "finishReturnToHamlet" })}
                >
                  兑换剩余补给并完成回村
                </button>
              </div>
            </>
          )}
          {d.hamletReturn.phase === "complete" && (
            <>
              <p>
                {d.hamlet
                  ? "回村完成，进入村庄准备。"
                  : advanceRequired
                    ? "Boss已击败，先推进战役等级。"
                    : d.darkest
                      ? "回村完成，开始最后四天准备。"
                      : "回村完成，等待村庄事件。"}
              </p>
              {!d.hamlet && advanceRequired && (
                <div data-testid="ruins-act-advance">
                  <button
                    disabled={!!pendingChoice || readiness?.kind !== "ready"}
                    onClick={() =>
                      dispatch({
                        type: "advanceRuinsAct",
                        ...(d.campaignLevel === 1 &&
                        d.warrensLevelOneBosses &&
                        d.bossLocationSources &&
                        d.locationBossThreats &&
                        d.contentPacks?.includes("warrens")
                          ? {
                              warrensSwinePrinceII: true,
                              warrensFleshII: true,
                              warrensVvulfII: true,
                            }
                          : {}),
                        ...(d.campaignLevel === 1 &&
                        d.warrensLevelOneQuests &&
                        d.contentPacks?.includes("warrens") &&
                        (d.mode !== "stygian" ||
                          d.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES)
                          ? { warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS }
                          : {}),
                        ...(d.campaignLevel === 2 &&
                        d.warrensLevelOneBosses &&
                        d.bossLocationSources &&
                        d.locationBossThreats &&
                        d.contentPacks?.includes("warrens")
                          ? {
                              warrensSwinePrinceIII: true,
                              warrensFleshIII: true,
                              warrensVvulfIII: true,
                            }
                          : {}),
                        ...(d.campaignLevel === 2 &&
                        d.warrensLevelOneQuests &&
                        d.contentPacks?.includes("warrens") &&
                        (d.mode !== "stygian" ||
                          d.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES)
                          ? { warrensLevelThreeQuests: CURRENT_WARRENS_LEVEL_THREE_QUESTS }
                          : {}),
                      })
                    }
                  >
                    推进战役至{(d.campaignLevel ?? 1) + 1}级
                  </button>
                  {readiness?.kind === "blocked" && <p role="status">{readiness.reason}</p>}
                </div>
              )}
              {!d.hamlet && !advanceRequired && (
                <div>
                  <button
                    className="ov-btn-primary"
                    onClick={() =>
                      dispatch({ type: d.darkest ? "beginFinalPreparation" : "drawHamletEvent" })
                    }
                  >
                    {d.darkest ? "开始最后四天准备" : "抽村庄事件"}
                  </button>
                </div>
              )}
              <p className="muted">
                驿站累计XP {d.stagecoachXp}；{d.heroes.map((h) => `${h.id} XP ${h.xp}`).join(" · ")}
              </p>
              <section
                className="tt-rule-box"
                aria-label="村庄建筑升级"
                data-testid="hamlet-buildings"
              >
                <p className="tt-rule-box__title">村庄建筑升级</p>
                <p className="tt-rule-box__text">
                  团队共同决定升级，每级 20 金（铁匠、游商马车 10 金），不消耗英雄行动。
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                  {upgradableBuildings.map((building) => {
                    const level = recoveryBuildingLevel(d, building);
                    const command = { type: "upgradeHamletBuilding", building } as const;
                    const allowed = canUpgradeHamletBuilding(game, building);
                    return (
                      <div
                        key={building}
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                      >
                        <small className="muted">
                          {buildingLabels[building]} {["I", "II", "III"][level - 1]}
                        </small>
                        <button disabled={!allowed} onClick={() => dispatch(command)}>
                          升级{buildingLabels[building]}（{hamletUpgradeCost(building, d)} 金）
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
              <p>铁匠记录下次任务临时技能；游商按建筑等级陈列 I–III 级饰品。</p>
              {!!d.hamlet?.weekBlockedBuildings?.length && (
                <p data-testid="hamlet-week-blocked">
                  Labor Force：本次村庄准备期间不可访问
                  {d.hamlet.weekBlockedBuildings.map((b) => buildingLabels[b] ?? b).join("、")}
                </p>
              )}
              <p data-testid="stagecoach-tokens">
                驿站等待英雄代币：{stagecoachWaitingTokens(d) ?? "数据无效"}{" "}
                枚（战役余额，每名替补消耗 1 枚）。升至 II / III 级各增加 1
                枚上限；村庄英雄行动中驿站不作为可访问建筑，升级见上方按钮。
              </p>
              <p data-testid="next-quest-provisions">
                下次任务奖励补给骰：
                {d.heroes.map((h) => `${h.id} +${h.nextQuestProvisionDice ?? 0}`).join(" · ")}。
                村庄准备结束后在下方抽取下一任务；出征开局时掷出奖励骰，计入开局补给，公共池最多16颗。
              </p>
              <p data-testid="blacksmith-plan">
                下次任务铁匠临时技能：
                {d.heroes
                  .flatMap((hero) =>
                    (hero.nextQuestSkillUpgrades ?? []).map(
                      (u) =>
                        `${hero.id} ${d.battleCatalog?.skills.find((c) => c.id === u.temporarySkillId)?.name ?? u.temporarySkillId} ${d.battleCatalog?.skills.find((c) => c.id === u.temporarySkillId)?.level === 2 ? "II" : "III"}`,
                    ),
                  )
                  .join(" · ") || "无"}
                。原卡保留；抽取下一任务并入队后，出征开局应用并在任务结束后归还。
              </p>
              <p data-testid="guild-skills">
                公会永久升级：
                {d.heroes
                  .filter(
                    (hero) =>
                      hero.permanentlyRemovedSkillIds?.length ||
                      (hero.level !== undefined && hero.level > 1),
                  )
                  .map((hero) => {
                    const owned = d.battleCatalog ? ownedHeroSkills(hero, d.battleCatalog) : null;
                    const unequipped = owned
                      ? owned
                          .filter((s) => !hero.skillIds?.includes(s.id))
                          .map((s) => `${s.name} ${s.level}`)
                          .join(" / ")
                      : "";
                    return `${hero.id} HL${hero.level ?? "?"} XP ${hero.xp ?? 0}，永久移除${hero.permanentlyRemovedSkillIds?.length ?? 0}张；装备${heroSkillSlotCount(hero.level ?? 1)}槽 ${hero.skillIds
                      ?.map((id) => {
                        const c = d.battleCatalog?.skills.find((s) => s.id === id);
                        return `${c?.name ?? id} ${c?.level}`;
                      })
                      .join(" / ")}${unequipped ? `；未装备 ${unequipped}` : ""}`;
                  })
                  .join(" · ") || "无"}
                。出征要求技能槽=2+HL（I–III）。
              </p>
              <p data-testid="hamlet-virtues">
                当前美德：
                {d.heroes
                  .filter(
                    (h) => d.resolveCards.find((c) => c.id === h.resolveCardId)?.role === "virtue",
                  )
                  .map(
                    (h) => `${h.id} ${d.resolveCards.find((c) => c.id === h.resolveCardId)!.name}`,
                  )
                  .join(" · ") || "无"}
                。持有美德后，下次压力到10直接死亡。
              </p>
            </>
          )}
        </section>
      )}
      <HamletEventSection
        game={game}
        dispatch={dispatch}
        formal={formal}
        pendingChoice={pendingChoice}
        events={[]}
        commands={[]}
      />
    </div>
  );
}
