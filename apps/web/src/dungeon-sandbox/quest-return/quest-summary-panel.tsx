import { AidIcon } from "../../card-art/player-aid-icon";
import { provisionGroups } from "../../shared/provision-groups";
import { ProvisionIcon } from "../../card-art/provision-icon";
import { heroName, partyName } from "../../shared/hero-name";
import { CampaignIcon } from "../../card-art/campaign-art";
import { useRef, type ReactNode } from "react";
import { advanceActCommand } from "../campaign-options";
import type { PendingChoice } from "@ddbg/engine";
import { readBasicQuest } from "../../../../../packages/data/src/shared/quests/basic-quests";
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
import { BuildingUpgrade, buildingBenefit } from "../hamlet/building-upgrade";
import type { DungeonViewProps } from "../view-props";
import { ReplacementHeroActions } from "../expedition/replacement-hero-actions";

export function QuestSummaryPanel({
  game,
  dispatch,
  formal,
  pendingChoice,
  returnSupplies,
}: DungeonViewProps & {
  pendingChoice: PendingChoice | null | undefined;
  returnSupplies?: ReactNode;
}) {
  const eventRef = useRef<HTMLDivElement>(null);
  const buildingsRef = useRef<HTMLElement>(null);
  const reportRef = useRef<HTMLDetailsElement>(null);
  const exchangeRef = useRef<HTMLElement>(null);
  const jump = (target: HTMLElement | null) => {
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  };
  const d = game.dungeon!;
  const quest = readBasicQuest(d.questDistribution);
  const advanceRequired = requiresRuinsActAdvance(d);
  const readiness = advanceRequired ? readRuinsActTransitionReadiness(game) : null;
  if (!(d.phase === "exited" || d.hamletReturn)) return null;
  const fallen = d.heroes.filter((h) => h.dead),
    hurt = d.heroes.filter((h) => !h.dead && h.wounds),
    sick = d.heroes.filter((h) => !h.dead && h.diseaseId);
  const provisions = d.explorationSetup?.provisions.length ?? 0;
  const stock = provisionGroups(d.explorationSetup?.provisions ?? []);
  const done = d.hamlet?.phase === "preparationComplete";
  const exchange = d.hamletReturn?.phase === "provisions" && (
    <section
      className="return-exchange"
      ref={exchangeRef}
      tabIndex={-1}
      aria-label="回村补给与兑换"
    >
      <p>
        {provisions
          ? "每剩 1 份补给兑换 1 金，完成回村后发放经验。"
          : "没有剩余补给，完成回村后发放经验。"}
      </p>
      {returnSupplies && provisions > 0 && (
        <details className="return-use">
          <summary>先使用补给</summary>
          {returnSupplies}
        </details>
      )}
      <button disabled={!!pendingChoice} onClick={() => dispatch({ type: "finishReturnToHamlet" })}>
        兑换剩余补给并完成回村
      </button>
    </section>
  );
  return (
    <div className="quest-report" data-testid="dungeon-quest-summary">
      {formal && (
        <header className="return-heading">
          <h2>{d.hamlet ? `村庄 · 第 ${d.hamlet.day} 天` : "回村结算"}</h2>
          {!d.hamlet && (
            <nav aria-label="回村快捷导航">
              <button type="button" onClick={() => jump(exchangeRef.current ?? reportRef.current)}>
                {d.hamletReturn?.phase === "awaitingReplacement"
                  ? "前往补员"
                  : d.hamletReturn?.phase === "provisions"
                    ? "查看兑换"
                    : "回村步骤"}
              </button>
            </nav>
          )}
          {d.hamlet && d.hamletReturn?.phase === "complete" && (
            <nav aria-label="村庄快捷导航">
              <button type="button" onClick={() => jump(eventRef.current)}>
                {done ? "出征检查" : "本日安排"}
              </button>
              {done && !pendingChoice && (
                <button
                  type="button"
                  onClick={() =>
                    jump(eventRef.current?.querySelector<HTMLElement>(".next-expedition") ?? null)
                  }
                >
                  <CampaignIcon name="map" /> 出征操作
                </button>
              )}
              <button type="button" onClick={() => jump(buildingsRef.current)}>
                建筑升级
              </button>
              <button type="button" onClick={() => jump(reportRef.current)}>
                结算记录
              </button>
            </nav>
          )}
        </header>
      )}
      {d.hamlet && (
        <div ref={eventRef} tabIndex={-1}>
          <HamletEventSection
            game={game}
            dispatch={dispatch}
            formal={formal}
            pendingChoice={pendingChoice}
            events={[]}
            commands={[]}
          />
        </div>
      )}
      {formal && !d.hamlet && (
        <section className="return-inventory">
          <h3>
            {quest?.name ?? "本次出征"} · {d.position} 返程
          </h3>
          <aside className="return-tally" aria-label="出征收支">
            <p>
              <b>当前队伍</b> 清理 {d.rooms.filter((r) => r.cleared).length} 间 · 受伤 {hurt.length}{" "}
              人 · 患病 {sick.length} 人 ·{" "}
              {fallen.length
                ? "阵亡 " + fallen.map((h) => partyName(game, h.id)).join("、")
                : "全员存活"}
            </p>
            {!!d.fallenHeroes?.some((f) => !f.revived) && (
              <p>
                <b>战役阵亡记录</b>
                {d.fallenHeroes
                  .filter((f) => !f.revived)
                  .map((f) =>
                    heroName(
                      d.battleCatalog?.heroStats.find((s) => s.id === f.hero.heroStatId)?.name ??
                        "英雄",
                    ),
                  )
                  .join("、")}
              </p>
            )}
            {d.questSummary && (
              <p>
                <b>{d.questSummary.awarded ? "已得经验" : "待发经验"}</b> 每人 +
                {d.questSummary.xpPerHero} · 驿站 +{d.questSummary.stagecoachXp}
              </p>
            )}
            {d.hamletReturn?.phase === "provisions" && (
              <p>
                <b>若现在兑换</b> 补给 {provisions} → 0 · 共享金币 {d.gold} → {d.gold + provisions}
                （+{provisions}）
              </p>
            )}
          </aside>
          <p className="return-supplies">
            <span>
              <CampaignIcon name="gold" />
              共享金币 {d.gold}
            </span>
            {!provisions ? (
              "无剩余补给"
            ) : (
              <>
                <span data-testid="dungeon-provision-count">剩余补给 {provisions}/16</span>
                {stock.groups
                  .filter((g) => g.items.length)
                  .map((g) => (
                    <span key={g.face}>
                      <ProvisionIcon face={g.face} />
                      {g.face === "tool" ? "工具" : g.label} {g.items.length}
                    </span>
                  ))}
                {stock.reserved > 0 && (
                  <span>
                    <ProvisionIcon face="potion" />
                    任务药水 {stock.reserved}
                  </span>
                )}
              </>
            )}
          </p>
          {exchange}
          <div>
            {d.heroes.map((h) => {
              const items = d.trinkets?.held
                .filter((t) => t.heroId === h.id)
                .map((t) => d.trinkets?.cards.find((c) => c.id === t.cardId)?.name)
                .filter(Boolean);
              if (
                !h.dead &&
                !h.wounds &&
                !h.stress &&
                !h.diseaseId &&
                !h.resolveCardId &&
                !items?.length
              )
                return null;
              return (
                <article key={h.id}>
                  <strong>
                    {partyName(game, h.id)} {h.dead ? "· 阵亡" : ""}
                  </strong>
                  <p>
                    生命{" "}
                    {h.life === undefined
                      ? "—"
                      : Math.max(0, h.life - (h.wounds ?? 0)) + "/" + h.life}{" "}
                    · <AidIcon kind="wound" /> 伤口 {h.wounds ?? 0}
                  </p>
                  <p>
                    <AidIcon kind="stress" /> 压力 {h.stress}/10{" "}
                    {d.resolveCards.find((c) => c.id === h.resolveCardId)?.name}
                  </p>
                  {h.diseaseId && <p>患病 · 可在村庄查看疗养院</p>}
                  {!!items?.length && <p>饰品 · {items.join("、")}</p>}
                </article>
              );
            })}
          </div>
          {!d.questSummary && (
            <p>核对收益后，若无其他选择，将直接进入补给兑换预览。确认兑换后发放经验。</p>
          )}
        </section>
      )}
      <section className="return-report">
        <details
          key={d.hamlet ? "archive" : exchange ? "exchange" : "return"}
          open={!d.hamlet && !(formal && exchange)}
          ref={reportRef}
          tabIndex={-1}
          className="settlement-steps"
        >
          <summary>
            {d.hamlet
              ? "结算记录 · 已完成"
              : formal && exchange
                ? "查看本次任务收益与已完成的回村步骤"
                : "任务收益与回村步骤"}
          </summary>
          {d.questSummary ? (
            <p>
              {d.questSummary.name} ·{" "}
              {"sampleWoundCount" in d.questSummary
                ? "水样 " + d.questSummary.sampleWoundCount + " 份（每 2 份 1 XP）"
                : "signsPurified" in d.questSummary
                  ? "已净化印记 " + d.questSummary.signsPurified + " 个"
                  : "idolsFound" in d.questSummary
                    ? "已找到神像 " + d.questSummary.idolsFound + " 个"
                    : "trinketsCleansed" in d.questSummary
                      ? "已净化饰品 " + d.questSummary.trinketsCleansed + " 件"
                      : "taskProgress" in d.questSummary
                        ? d.questSummary.questId === "quest:weald:p006"
                          ? `击杀 Hateful Virago ${d.questSummary.taskProgress} 只`
                          : d.questSummary.questId === "quest:weald:p010"
                            ? `带回 ${d.questSummary.taskProgress} 颗补给（每2颗1XP）`
                            : d.questSummary.questId === "quest:weald:p011"
                              ? `已烧毁 ${d.questSummary.taskProgress} 棵目标橡树`
                              : `任务进度 ${d.questSummary.taskProgress}`
                        : "ucaMajorKills" in d.questSummary
                          ? "击杀 Uca Major " + d.questSummary.ucaMajorKills + " 只"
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
                                        : `已清理 ${d.questSummary.clearedRoomIds.length} 间房`}{" "}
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
              disabled={!!pendingChoice}
              onClick={() =>
                dispatch({ type: "summarizeDungeonQuest" }, formal ? "returnIfReady" : undefined)
              }
            >
              核对本次任务收益
            </button>
          )}
          {d.questSummary && !d.hamletReturn && (
            <button
              disabled={!!pendingChoice}
              onClick={() => dispatch({ type: "beginReturnToHamlet" })}
            >
              开始回村结算
            </button>
          )}
          {d.hamletReturn && (
            <section aria-label="回村步骤" data-testid="hamlet-return">
              <p>弃牌已洗回 · 状态已移除 · 光照5 · 饰品正置；伤口和压力保留。</p>
              {d.hamletReturn.phase === "converting" && (
                <p>按当前姿态顺序转换意志，请完成怪癖选择。</p>
              )}
              {d.hamletReturn.phase === "awaitingReplacement" && (
                <>
                  <p>有英雄永久死亡：先完成死者饰品与驿站替补准备，全部齐备后入队；XP 尚未发放。</p>
                  <ReplacementHeroActions game={game} dispatch={dispatch} />
                </>
              )}
              {!formal && exchange}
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
                        onClick={() => dispatch(advanceActCommand(d))}
                      >
                        推进战役至{(d.campaignLevel ?? 1) + 1}级
                      </button>
                      {readiness?.kind === "blocked" && <p role="status">{readiness.reason}</p>}
                    </div>
                  )}
                  {!d.hamlet && !advanceRequired && (
                    <button
                      onClick={() =>
                        dispatch({ type: d.darkest ? "beginFinalPreparation" : "drawHamletEvent" })
                      }
                    >
                      {d.darkest ? "开始最后四天准备" : "抽村庄事件"}
                    </button>
                  )}
                  <p>
                    驿站累计XP {d.stagecoachXp}；
                    {d.heroes.map((h) => `${partyName(game, h.id)} XP ${h.xp}`).join(" · ")}
                  </p>
                </>
              )}
            </section>
          )}
        </details>
        {d.hamletReturn?.phase === "complete" && (
          <>
            <section
              ref={buildingsRef}
              tabIndex={-1}
              className="town-upgrades"
              aria-label="村庄建筑升级"
              data-testid="hamlet-buildings"
            >
              <h3>村庄建筑升级</h3>
              <p>团队共同支付，升级不消耗英雄行动。</p>
              {upgradableBuildings.map((building) => {
                const level = recoveryBuildingLevel(d, building);
                const allowed = canUpgradeHamletBuilding(game, building);
                const cost = hamletUpgradeCost(building, d);
                return (
                  <div key={building}>
                    <CampaignIcon name={building.toLowerCase()} />
                    <strong>
                      {buildingLabels[building]} {["I", "II", "III"][level - 1]}
                    </strong>
                    {level < 3 && (
                      <small>
                        {buildingBenefit(building, level)}
                        {allowed && " · 余额 " + (d.gold - cost) + " 金"}
                      </small>
                    )}
                    {!allowed && (
                      <small>
                        {level === 3
                          ? "已满级"
                          : (d.gold ?? 0) < cost
                            ? "金币不足"
                            : "先完成当前决定"}
                      </small>
                    )}
                    <BuildingUpgrade game={game} send={dispatch} building={building}>
                      升级{buildingLabels[building]}（{cost} 金）
                    </BuildingUpgrade>
                  </div>
                );
              })}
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
              {d.heroes
                .map((h) => `${partyName(game, h.id)} +${h.nextQuestProvisionDice ?? 0}`)
                .join(" · ")}
              。
              村庄准备结束后在下方抽取下一任务；出征开局时掷出奖励骰，计入开局补给，公共池最多16颗。
            </p>
            <p data-testid="blacksmith-plan">
              下次任务铁匠临时技能：
              {d.heroes
                .flatMap((hero) =>
                  (hero.nextQuestSkillUpgrades ?? []).map(
                    (u) =>
                      `${partyName(game, hero.id)} ${d.battleCatalog?.skills.find((c) => c.id === u.temporarySkillId)?.name ?? u.temporarySkillId} ${d.battleCatalog?.skills.find((c) => c.id === u.temporarySkillId)?.level === 2 ? "II" : "III"}`,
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
                  return `${partyName(game, hero.id)} HL${hero.level ?? "?"} XP ${hero.xp ?? 0}，永久移除${hero.permanentlyRemovedSkillIds?.length ?? 0}张；装备${heroSkillSlotCount(hero.level ?? 1)}槽 ${hero.skillIds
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
                  (h) =>
                    `${partyName(game, h.id)} ${d.resolveCards.find((c) => c.id === h.resolveCardId)!.name}`,
                )
                .join(" · ") || "无"}
              。持有美德后，下次压力到10直接死亡。
            </p>
          </>
        )}
      </section>
    </div>
  );
}
