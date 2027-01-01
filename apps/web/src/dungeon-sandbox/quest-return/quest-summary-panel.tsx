import { CoreTrinketActions } from "../../shared/core-trinket-actions";
import { questObjectiveProgressLine } from "../../shared/quest-objective-line";
import { ReturnRisk } from "../../shared/condition-advice";
import { byStance } from "../../shared/party-order";
import { ReturnParty } from "./return-party";
import "./quest-return.css";
import { provisionGroups, supplyUses } from "../../shared/provision-groups";
import { questSettlementLine } from "../../shared/quest-objective-line";
import { ProvisionIcon } from "../../card-art/provision-icon";
import { heroName, partyName } from "../../shared/hero-name";
import { CampaignIcon } from "../../card-art/campaign-art";
import { useRef, useState, type ReactNode } from "react";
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
import { useDungeonDisplay } from "../store";
import { BuildingUpgrade, buildingBenefit } from "../hamlet/building-upgrade";
import type { DungeonViewProps } from "../view-props";
import { ReplacementHeroActions } from "../expedition/replacement-hero-actions";

function VillageRecords({ fold, children }: { fold: boolean; children: ReactNode }) {
  if (!fold) return children;
  return (
    <details className="preparation-records">
      <summary>建筑升级与下次出征准备</summary>
      {children}
    </details>
  );
}

export function QuestSummaryPanel({
  game,
  dispatch,
  formal,
  pendingChoice,
  returnSupplies,
  events,
  commands,
}: DungeonViewProps & {
  pendingChoice: PendingChoice | null | undefined;
  returnSupplies?: ReactNode;
}) {
  const eventRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"agenda" | "buildings" | "ledger">("agenda");
  const reportRef = useRef<HTMLDetailsElement>(null);
  const exchangeRef = useRef<HTMLElement>(null);
  const jump = (target: HTMLElement | null) => {
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  };
  const d = game.dungeon!;
  const action = useDungeonDisplay((s) => s.tableAction);
  const exchangeFrom =
    action && "before" in action && action.command.type === "finishReturnToHamlet"
      ? action.before.dungeon
      : undefined;
  const quest = readBasicQuest(d.questDistribution);
  const advanceRequired = requiresRuinsActAdvance(d);
  const readiness = advanceRequired ? readRuinsActTransitionReadiness(game) : null;
  const canAdvance = !pendingChoice && readiness?.kind === "ready";
  if (!(d.phase === "exited" || d.hamletReturn)) return null;
  const fallen = d.heroes.filter((h) => h.dead),
    hurt = d.heroes.filter((h) => !h.dead && h.wounds),
    sick = d.heroes.filter((h) => !h.dead && h.diseaseId);
  const summary = d.questSummary;
  const met = summary && "objectiveMet" in summary ? summary.objectiveMet : undefined;
  const provisions = d.explorationSetup?.provisions.length ?? 0;
  const stock = provisionGroups(d.explorationSetup?.provisions ?? []);
  const finalStock =
    !!d.hamlet?.finalPreparation &&
    !!(d.finalBattleProvisions || pendingChoice?.id.startsWith("dungeon-starting-provisions:"));
  const done = d.hamlet?.phase === "preparationComplete";
  const village = formal && !!d.hamlet && !finalStock && d.hamletReturn?.phase === "complete";
  const upgrades =
    !finalStock &&
    d.hamletReturn?.phase === "complete" &&
    !(
      d.hamlet?.finalPreparation &&
      done &&
      !upgradableBuildings.some((b) => canUpgradeHamletBuilding(game, b))
    );
  const section = !village || (view === "buildings" && !upgrades) ? "agenda" : view;
  const replacements = d.hamletReturn?.phase === "awaitingReplacement" && (
    <section className="return-replacements" aria-label="补员安排">
      <p>英雄永久阵亡。先分配遗物，再到驿站准备替补。全部入队后发放经验。</p>
      <ReplacementHeroActions game={game} dispatch={dispatch} />
    </section>
  );
  const arrival = !d.hamlet && d.hamletReturn?.phase === "complete" && (
    <section className="village-arrival">
      {advanceRequired && (
        <div data-testid="ruins-act-advance">
          <p>进入第 {(d.campaignLevel ?? 1) + 1} 幕 · 战役等级提高，英雄仍需在公会单独升级。</p>
          <button
            data-intent={canAdvance ? "primary" : undefined}
            disabled={!canAdvance}
            onClick={() => dispatch(advanceActCommand(d))}
          >
            推进战役至{(d.campaignLevel ?? 1) + 1}级
          </button>
          {readiness?.kind === "blocked" && <p role="status">{readiness.reason}</p>}
        </div>
      )}
      {!advanceRequired && (
        <button
          data-intent="primary"
          onClick={() =>
            dispatch({ type: d.darkest ? "beginFinalPreparation" : "drawHamletEvent" })
          }
        >
          {d.darkest ? "开始最后四天准备" : "抽村庄事件"}
        </button>
      )}
    </section>
  );
  const supplies = provisions > 0 && (
    <p className="return-supplies">
      <span data-testid="dungeon-provision-count">剩余补给 {provisions}/16</span>
      {stock.groups
        .filter((g) => g.items.length)
        .map((g) => (
          <span key={g.face} title={supplyUses[g.face]}>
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
    </p>
  );
  const exchange = d.hamletReturn?.phase === "provisions" && (
    <section
      className="return-exchange"
      ref={exchangeRef}
      tabIndex={-1}
      aria-label="回村补给与兑换"
    >
      {(formal || provisions > 0) && (
        <div className="return-stock">
          {supplies}
          {provisions > 0 && returnSupplies && (
            <details className="return-use">
              <summary>先使用补给</summary>
              {returnSupplies}
            </details>
          )}
          {formal && <ReturnParty game={game} />}
        </div>
      )}
      <div className="return-price">
        {!provisions && <h4>结算经验</h4>}
        {provisions > 0 && d.hamletReturn?.phase === "provisions" && (
          <>
            <h4>若现在兑换</h4>
            <dl className="exchange-preview">
              <div>
                <dt>补给</dt>
                <dd>{provisions} → 0</dd>
              </div>
              <div>
                <dt>共享金币</dt>
                <dd>
                  {d.gold} → <strong>{d.gold + provisions}</strong>（+{provisions}）
                </dd>
              </div>
            </dl>
          </>
        )}
        <p>
          {provisions
            ? "每剩 1 份补给兑换 1 金。确认后补给清空，完成回村后发放经验。"
            : "没有剩余补给，完成回村后发放经验。"}
        </p>
        <button
          data-intent="primary"
          disabled={!!pendingChoice}
          onClick={() => dispatch({ type: "finishReturnToHamlet" })}
        >
          {provisions ? "兑换剩余补给并完成回村" : "完成回村，结算经验"}
        </button>
      </div>
    </section>
  );
  return (
    <div
      className="quest-report"
      data-testid="dungeon-quest-summary"
      data-view={village ? section : undefined}
    >
      {formal && (
        <header className="return-heading">
          <h2>{d.hamlet ? `村庄 · 第 ${d.hamlet.day} 天` : "回村结算"}</h2>
          {d.hamlet && !pendingChoice && <CoreTrinketActions game={game} send={dispatch} />}
          {!d.hamlet && (
            <nav aria-label="回村快捷导航">
              <button
                type="button"
                onClick={() =>
                  jump(
                    document.querySelector<HTMLElement>(
                      '[data-testid="estate-decision"], [data-testid="replacement-hero-actions"] button:enabled',
                    ) ??
                      exchangeRef.current ??
                      reportRef.current,
                  )
                }
              >
                {d.hamletReturn?.phase === "awaitingReplacement"
                  ? d.deathTrinketChoice
                    ? "前往分配遗物"
                    : "前往补员"
                  : d.hamletReturn?.phase === "provisions"
                    ? "查看兑换"
                    : "回村步骤"}
              </button>
            </nav>
          )}
          {village && (
            <nav aria-label="村庄快捷导航">
              <button
                type="button"
                aria-pressed={section === "agenda"}
                onClick={() => setView("agenda")}
              >
                {done ? "出征检查" : "本日安排"}
              </button>
              {done && !pendingChoice && (
                <button
                  type="button"
                  onClick={() => {
                    setView("agenda");
                    requestAnimationFrame(() =>
                      jump(
                        eventRef.current?.querySelector<HTMLElement>(".next-expedition") ?? null,
                      ),
                    );
                  }}
                >
                  <CampaignIcon name="map" /> 出征操作
                </button>
              )}
              {upgrades && (
                <button
                  type="button"
                  aria-pressed={section === "buildings"}
                  onClick={() => setView("buildings")}
                >
                  建筑升级
                </button>
              )}
              <button
                type="button"
                aria-pressed={section === "ledger"}
                onClick={() => setView("ledger")}
              >
                结算记录
              </button>
            </nav>
          )}
        </header>
      )}
      {formal && replacements}
      {d.hamlet && (
        <div ref={eventRef} tabIndex={-1} hidden={section !== "agenda"}>
          <HamletEventSection
            game={game}
            dispatch={dispatch}
            formal={formal}
            pendingChoice={pendingChoice}
            events={events}
            commands={commands}
          />
        </div>
      )}
      {formal && !d.hamlet && (
        <section className="return-inventory">
          <div className="return-title">
            <h3>
              {quest?.name ?? summary?.name ?? "本次出征"} · {d.position} 返程
            </h3>
            <span data-met={met}>
              {met !== undefined
                ? met
                  ? "目标达成"
                  : "目标未达"
                : d.hamletReturn?.phase === "complete"
                  ? "回村完成"
                  : summary
                    ? "任务已结算"
                    : "待核对收益"}
            </span>
          </div>
          <aside className="return-tally" aria-label="出征收支">
            <ReturnRisk game={game} />
            <dl className="return-figures" aria-label="当前队伍与经验">
              {!d.questSummary && (
                <div>
                  <dt>清理</dt>
                  <dd>{d.rooms.filter((r) => r.cleared).length} 间</dd>
                </div>
              )}
              <div>
                <dt>在队</dt>
                <dd>{d.heroes.length - fallen.length} 人</dd>
              </div>
              <div>
                <dt>受伤</dt>
                <dd>{hurt.length} 人</dd>
              </div>
              <div>
                <dt>患病</dt>
                <dd>{sick.length} 人</dd>
              </div>
              {d.questSummary && (
                <>
                  <div className="return-reward" data-earned={d.questSummary.xpPerHero > 0}>
                    <dt>每人{d.questSummary.awarded ? "已得经验" : "待发经验"}</dt>
                    <dd>+{d.questSummary.xpPerHero} XP</dd>
                  </div>
                  <div className="return-reward" data-earned={d.questSummary.stagecoachXp > 0}>
                    <dt>驿站经验</dt>
                    <dd>+{d.questSummary.stagecoachXp} XP</dd>
                  </div>
                </>
              )}
            </dl>
            {fallen.length > 0 && (
              <p className="estate-risk">
                阵亡 {fallen.map((h) => partyName(game, h.id)).join("、")}
              </p>
            )}
            {!!d.fallenHeroes?.some((f) => !f.revived) && (
              <p>
                <b>战役阵亡记录</b>{" "}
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
            {!d.questSummary && quest && <p>{questObjectiveProgressLine(game)}</p>}
            {d.questSummary && (
              <p>
                <b>任务结算</b> · {questSettlementLine(d, quest?.xpKind)}
                {exchangeFrom && d.hamletReturn?.phase === "complete" && (
                  <strong className="exchange-paid">
                    {" · "}补给 {exchangeFrom.explorationSetup?.provisions.length ?? 0} → 0 · 金币{" "}
                    {exchangeFrom.gold} → {d.gold}
                  </strong>
                )}
              </p>
            )}
          </aside>
          {!exchange && supplies}
          {exchange}
          {arrival}
          {!exchange && <ReturnParty game={game} />}
          {!d.questSummary && (
            <p>核对收益后，若无其他选择，将直接进入补给兑换预览。确认兑换后发放经验。</p>
          )}
        </section>
      )}
      <section className="return-report" hidden={village && section === "agenda"}>
        <details
          key={d.hamlet ? "archive" : exchange ? "exchange" : arrival ? "arrived" : "return"}
          hidden={section === "buildings"}
          open={section === "ledger" || (!d.hamlet && !(formal && (exchange || arrival)))}
          ref={reportRef}
          tabIndex={-1}
          className="settlement-steps"
        >
          <summary>
            {d.hamlet
              ? "结算记录 · 已完成"
              : formal && exchange
                ? "查看本次任务收益与已完成的回村步骤"
                : formal && arrival
                  ? "查看已完成的回村步骤与累计经验"
                  : "任务收益与回村步骤"}
          </summary>
          {d.questSummary ? (
            <p>
              {d.questSummary.name} · {questSettlementLine(d, quest?.xpKind)} · 每名英雄
              {d.questSummary.awarded ? "已发" : "待发"} {d.questSummary.xpPerHero} XP · 驿站
              {d.questSummary.awarded ? "已发" : "待发"} {d.questSummary.stagecoachXp} XP
            </p>
          ) : (
            <button
              data-intent="primary"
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
              data-intent="primary"
              onClick={() => dispatch({ type: "beginReturnToHamlet" })}
            >
              开始回村结算
            </button>
          )}
          {d.hamletReturn && (
            <section aria-label="回村步骤" data-testid="hamlet-return">
              {formal && d.hamlet && (
                <p>
                  <span data-testid="dungeon-gold">共享金币：{d.gold}</span> ·{" "}
                  <span data-testid="dungeon-provision-count">
                    公共补给（{d.explorationSetup?.provisions.length ?? 0}/16）
                  </span>
                </p>
              )}
              <p>弃牌已洗回 · 状态已移除 · 光照5 · 饰品正置；伤口和压力保留。</p>
              {d.hamletReturn.phase === "converting" && (
                <p>按当前姿态顺序转换意志，请完成怪癖选择。</p>
              )}
              {!formal && replacements}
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
                  {!formal && arrival}
                  <p>
                    驿站累计XP {d.stagecoachXp}；
                    {d.heroes.map((h) => `${partyName(game, h.id)} XP ${h.xp}`).join(" · ")}
                  </p>
                </>
              )}
            </section>
          )}
        </details>
        {upgrades && (
          <VillageRecords fold={formal && !d.hamlet}>
            <section
              hidden={section === "ledger"}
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
            <div hidden={section === "buildings"} className="village-records">
              {!!d.hamlet?.weekBlockedBuildings?.length && (
                <p data-testid="hamlet-week-blocked">
                  Labor Force：本次村庄准备期间不可访问
                  {d.hamlet.weekBlockedBuildings.map((b) => buildingLabels[b] ?? b).join("、")}
                </p>
              )}
              <p data-testid="stagecoach-tokens">
                驿站等待英雄代币：{stagecoachWaitingTokens(d) ?? "数据无效"}{" "}
                枚（战役余额，每名替补消耗 1 枚）。升至 II / III 级各增加 1
                枚上限；村庄英雄行动中驿站不可访问，可在建筑升级时提升等级。
              </p>
              <p data-testid="next-quest-provisions">
                下次任务奖励补给骰：
                {d.heroes
                  .map((h) => `${partyName(game, h.id)} +${h.nextQuestProvisionDice ?? 0}`)
                  .join(" · ")}
                。 出征时掷出奖励骰，计入开局补给，公共池最多 16 颗。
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
                。原卡保留，临时技能在出征时生效，任务结束后归还。
              </p>
              <div data-testid="guild-skills">
                {byStance(d.heroes).map((h) => {
                  const owned = d.battleCatalog && ownedHeroSkills(h, d.battleCatalog);
                  const slots = heroSkillSlotCount(h.level ?? 1);
                  return (
                    <details key={h.id}>
                      <summary>
                        {partyName(game, h.id)} {h.level ?? 1}级 · 经验 {h.xp ?? 0} · 技能{" "}
                        {h.skillIds?.length ?? 0}/{slots}{" "}
                        {(h.skillIds?.length ?? 0) < slots && "需补选"}{" "}
                        {!!h.nextQuestSkillUpgrades?.length &&
                          " · 临时强化 " + h.nextQuestSkillUpgrades.length + " 招"}
                      </summary>
                      <p>
                        永久移除{h.permanentlyRemovedSkillIds?.length ?? 0}张 ·{" "}
                        {owned
                          ?.map(
                            (s) =>
                              (h.skillIds?.includes(s.id) ? "已装备 " : "备用 ") +
                              s.name +
                              " " +
                              s.level,
                          )
                          .join("、")}
                      </p>
                    </details>
                  );
                })}
              </div>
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
                。持有美德后，下次压力到 10 直接死亡。
              </p>
            </div>
          </VillageRecords>
        )}
      </section>
    </div>
  );
}
