import { provisionGroups } from "../../shared/provision-groups";
import { Loadout } from "./loadout";
import { DungeonStanceOrder } from "../expedition/dungeon-stance-order";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import { byStance } from "../../shared/party-order";
import { AidIcon } from "../../card-art/player-aid-icon";
import { eventSummary } from "./event-summary";
import { playerEvent } from "../player-event";
import { virtueResults } from "../../tabletop/sections/table-moment";
import {
  BuildingService,
  ServiceUpgrade,
  ForgePurchase,
  GuildVisit,
  ServiceAction,
} from "./building-services";
import { PartyReadiness } from "./party-readiness";
import "./hamlet.css";
import "./town-workbench.css";
import { EmbarkGearWarning, embarkGearIssues } from "./embark-gear";
import { Fragment, useState, useRef, useEffect } from "react";
import { partyName, playerText } from "../../shared/hero-name";
import { CampaignIcon, sceneArt } from "../../card-art/campaign-art";
import {
  canSetHamletStances,
  recoveryBuildingLevel,
  currentHamletEvent,
  currentHamletHero,
  hamletActionOptions,
  blacksmithOptions,
  guildVisitPreview,
  serviceMinimum,
  heroSkillSlotCount,
  canVisitNomadWagon,
  nomadWagonBuyPrice,
  isHauntedGraveyardGuard,
  readFinalFormSequence,
  readDarkestDungeonEntryReadiness,
} from "@ddbg/engine";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { buildingLabels } from "../labels";
import { buildingClosures } from "./building-closures";
import type { DungeonViewProps } from "../view-props";
import type { FormalHeroName, PendingChoice } from "@ddbg/engine";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { stanceLabelZh } from "../../tabletop/tabletop-stance-label";

// 与三列建筑图的阅读和键盘焦点顺序一致。
const buildings = [
  "graveyard",
  "abbey",
  "sanitarium",
  "survivalist",
  "tavern",
  "guild",
  "stagecoach",
  "nomadWagon",
  "blacksmith",
] as const;

const finalFormNames = {
  ancestor1: "Ancestor 1st Form",
  ancestor2: "Ancestor 2nd Form",
  gestatingHeart: "Gestating Heart",
  heartOfDarkness: "Heart of Darkness",
};

function serviceIcon(service: string) {
  if (service.startsWith("tavern")) return "tavern";
  if (service.startsWith("heal") || service === "cureDisease") return "sanitarium";
  if (service.startsWith("abbey") || service === "removeQuirks") return "abbey";
  if (service.startsWith("survivalist")) return "survivalist";
  if (service.startsWith("graveyard")) return "graveyard";
}

export function HamletEventSection({
  game,
  events,
  dispatch,
  formal,
  pendingChoice,
}: DungeonViewProps & { pendingChoice: PendingChoice | null | undefined }) {
  const [view, select] = useState<{ game: typeof game; building: string }>();
  const ui = useTabletopFormalUi();
  const origins = ui?.conditions;
  const services = useRef<HTMLDivElement>(null);
  const buildingTrigger = useRef<HTMLButtonElement>(null);
  const showMap = () => {
    select(undefined);
    requestAnimationFrame(() => {
      const button = buildingTrigger.current;
      button?.focus({ preventScroll: true });
      button
        ?.closest(".quest-report")
        ?.querySelector(".return-heading")
        ?.scrollIntoView({ block: "nearest" });
    });
  };
  const d = game.dungeon!;
  const caretaker = useRef<HTMLButtonElement>(null);
  const embarkActions = useRef<HTMLElement>(null);
  const incomplete =
    formal &&
    !pendingChoice &&
    d.hamlet?.phase === "preparationComplete" &&
    !d.finalBattleProvisions
      ? embarkGearIssues(game)[0]?.id
      : undefined;
  const readyToDepart = formal && !pendingChoice && d.hamlet?.phase === "preparationComplete";
  useEffect(() => {
    if (!readyToDepart || !embarkActions.current || document.querySelector("dialog[open]")) return;
    const section =
      (incomplete && document.getElementById("compare-gear-" + incomplete)) ||
      embarkActions.current;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: incomplete ? "start" : "nearest", inline: "nearest" });
  }, [readyToDepart, incomplete]);
  const newDay =
    formal && !pendingChoice && d.hamlet?.phase === "awaitingCaretaker" ? d.hamlet.day : undefined;
  useEffect(() => {
    if (!newDay || !caretaker.current || document.querySelector("dialog[open]")) return;
    caretaker.current.focus({ preventScroll: true });
    caretaker.current.scrollIntoView({ block: "center" });
  }, [newDay]);
  const actorId = currentHamletHero(game)?.id;
  const handoff = useRef<HTMLDivElement>(null);
  const previous = useRef(actorId);
  const openService = (id: string) => {
    select({ game, building: id });
    requestAnimationFrame(() => {
      services.current?.focus({ preventScroll: true });
      if (services.current) services.current.scrollTop = 0;
    });
  };
  useEffect(() => {
    const before = previous.current;
    previous.current = actorId;
    if (formal && before && actorId && actorId !== before && !pendingChoice && handoff.current) {
      handoff.current.focus({ preventScroll: true });
      handoff.current.scrollIntoView({ block: "nearest" });
    }
  }, [actorId, formal, pendingChoice]);
  const hamletCard = currentHamletEvent(game);
  const recent = ui?.eventLog ?? events;
  const rollEvent =
    hamletCard?.runtime === "inGoodSpirits"
      ? [...recent].reverse().find((e) => e.hamletRolls)
      : undefined;
  const sequence = readFinalFormSequence(game);
  const darkestEntry = readDarkestDungeonEntryReadiness(game);
  if (!d.hamlet) return null;
  const day = d.hamlet;
  const drawn = pendingChoice?.id.startsWith("hamlet-next-quest:");
  const gear = day.phase === "preparationComplete" && !pendingChoice ? embarkGearIssues(game) : [];
  const receipt = [...new Set(events.slice(-5).map((ev) => playerEvent(game, ev)))].filter(
    (t) => t && (!pendingChoice || !t.includes(playerText(game, pendingChoice.prompt))),
  );
  const remaining = day.heroOrder.filter((id) => !day.actedHeroes?.includes(id));
  const current = currentHamletHero(game);
  const options = hamletActionOptions(game);
  const pass = options.find((o) => o.command.type === "passHamletDay");
  const choice = view?.game === game ? view.building : "";
  const listing = choice === "all";
  const queue = choice === "queue";
  const selected = listing || queue ? "" : choice;
  const showCatalog = !formal || listing;
  const smith = blacksmithOptions(game);
  const guild = current && guildVisitPreview(game, current.id);
  const wagon = current && canVisitNomadWagon(game, current.id);
  const guarding = isHauntedGraveyardGuard(d, currentHamletHero(game)?.id);
  const closures = buildingClosures(d);
  const status = (id: string) => {
    const closure = closures.get(id);
    if (closure) return closure.label;
    if (day.visitedBuildings?.includes(id)) return "今日已访问";
    if (id === "stagecoach") return "仅升级";
    if (day.phase === "awaitingCaretaker") return "待看守人";
    if (day.phase !== "heroActions" || pendingChoice) return "暂停访问";
    if (id === "guild" && guild && !guarding && !guild.available) return "暂无可升级项";
    const available =
      id === "guild"
        ? guild && !guarding
        : id === "nomadWagon"
          ? wagon && !guarding
          : id === "blacksmith"
            ? smith.some((o) => d.gold >= o.cost) && !guarding
            : options.some(
                (o) =>
                  o.command.type === "visitHamletBuilding" &&
                  serviceIcon(o.command.serviceId) === id,
              );
    return available ? "可访问" : "无可用服务";
  };
  const costHint = (id: string) => {
    const state = status(id);
    if (state !== "无可用服务" && state !== "可访问") return "";
    if (guarding && id !== "graveyard") return " · 守卫中";
    const min =
      id === "blacksmith"
        ? smith.length
          ? Math.min(...smith.map((o) => o.cost))
          : undefined
        : id === "nomadWagon"
          ? nomadWagonBuyPrice(d, 1)
          : serviceMinimum(d, id);
    if (min !== undefined && d.gold < min)
      return (
        (id === "nomadWagon" ? " · 买入" : " · ") + min + " 金起，差 " + (min - d.gold) + " 金"
      );
    return "";
  };
  const guardHero = d.heroes.find((h) => h.id === d.hamlet!.hauntedGraveyard?.guardHeroId);
  const guardName =
    d.battleCatalog?.heroStats.find((s) => s.id === guardHero?.heroStatId)?.name ?? guardHero?.id;
  const deckCount = hamletCard && (
    <span className="town-deck">
      村庄事件牌堆 {day.deck.length} 张（核心池16张，永久移出 {day.permanentlyRemoved.length} 张）
    </span>
  );
  const eventDescription = (
    <div className="town-event-text">
      <h3>{d.hamlet.finalPreparation ? "最后村庄准备" : hamletCard!.name}</h3>
      {d.hamlet.finalPreparation ? (
        <p>固定准备4天，不抽村庄事件。</p>
      ) : (
        <>
          <p>
            事件准备天数 · {hamletCard!.days ?? "？"}
            {hamletCard!.runtime === "militiaTraining" &&
              (day.preparationDays === null
                ? " · 须先决定是否训练"
                : ` · 本次准备 ${day.preparationDays} 天`)}{" "}
            {(!formal || (day.phase !== "heroActions" && day.phase !== "awaitingCaretaker")) &&
              deckCount}
          </p>
          <p>{eventSummary[hamletCard!.runtime]}</p>
          {rollEvent && (
            <strong className="town-winners" title={playerEvent(game, rollEvent)}>
              {virtueResults(game, [rollEvent])}
            </strong>
          )}
        </>
      )}
    </div>
  );
  const daySummary = day.phase === "heroActions" && (
    <div className="town-day-summary">
      {formal && deckCount}
      {current && remaining.length > 1 && (
        <p className="visit-warning">
          今日建筑共享一次 · 后续{" "}
          {remaining
            .slice(1)
            .map((id) => partyName(game, id))
            .join("、")}
        </p>
      )}
      <p>
        准备 {d.hamlet.preparationDays} 天 · 当前第 {d.hamlet.day} 天 · 剩余{" "}
        {d.hamlet.remainingDays ?? d.hamlet.preparationDays} 天
      </p>
      <p>
        看守人：
        {d.hamlet.caretaker
          ? buildingLabels[d.hamlet.caretaker]
          : d.hamlet.noCaretaker
            ? "Busy Week，本周不放置"
            : "已被移出，当天不再占用"}
        ；封锁建筑：
        {d.hamlet.blockedBuildings.map((id) => buildingLabels[id]).join("、") || "无"}
      </p>
      <p className="town-actor">
        当前行动英雄：
        {
          d.battleCatalog?.heroStats.find((stat) => stat.id === currentHamletHero(game)?.heroStatId)
            ?.name
        }{" "}
        {current && " · " + partyName(game, current.id)}
      </p>
      <p>
        当天已访问：
        {d.hamlet.visitedBuildings?.map((id) => buildingLabels[id]).join("、") || "无"}
      </p>
    </div>
  );
  const workspace =
    formal && !pendingChoice && (day.phase === "heroActions" || day.phase === "awaitingCaretaker");
  const actorStat =
    current && d.battleCatalog?.heroStats.find((stat) => stat.id === current.heroStatId);
  const queueButton = (
    <button
      type="button"
      className="day-detail"
      aria-expanded={queue}
      onClick={(event) => {
        if (queue) return showMap();
        buildingTrigger.current = event.currentTarget;
        openService("queue");
      }}
    >
      今日剩余 {remaining.length} 人行动 · 队列与照料
    </button>
  );
  const entryPenalties = new Map<string, string[]>();
  if (day.day === 1 && day.phase === "heroActions") {
    for (const h of byStance(d.heroes)) {
      for (const effect of origins?.[h.id] ?? []) {
        if (!effect.skill || effect.kind !== "debuff") continue;
        const key = effect.skill + " · " + effect.remaining + " 回合";
        const affected = entryPenalties.get(key) ?? [];
        affected.push(partyName(game, h.id));
        entryPenalties.set(key, affected);
      }
    }
  }
  const notices = (
    <>
      {Array.from(entryPenalties, ([label, names]) => (
        <p className="service-caution town-debuff" key={label}>
          入村减益 · {names.join("、")} · {label}
        </p>
      ))}
      {events
        ?.filter((e) => e.type === "dungeonUpdated" && e.message.includes("迫近威胁"))
        .map((e, i) => (
          <p key={i} className="service-caution">
            {playerEvent(game, e)}
          </p>
        ))}
    </>
  );
  const startDay = day.phase === "awaitingCaretaker" && (
    <button
      ref={caretaker}
      data-intent="primary"
      disabled={!!pendingChoice}
      onClick={() => dispatch({ type: "rollHamletCaretaker" })}
    >
      {d.hamlet.day === 1 ? "开始首日看守人" : `开始第 ${d.hamlet.day} 天看守人`}
    </button>
  );
  const townMap = formal && day.phase !== "preparationComplete" && (
    <nav hidden={!!pendingChoice} className="town-map" aria-label="选择村庄建筑">
      {buildings.map((id) => (
        <button
          type="button"
          key={id}
          data-building={id}
          data-status={status(id)}
          title={closures.get(id)?.detail}
          disabled={day.phase !== "heroActions" || !!pendingChoice}
          aria-pressed={selected === id}
          onClick={(event) => {
            buildingTrigger.current = event.currentTarget;
            openService(id);
          }}
        >
          <CampaignIcon name={"town" + id.toLowerCase()} />
          <b>
            {buildingLabels[id]}{" "}
            {id === "guild" || id === "graveyard"
              ? ""
              : ["I", "II", "III"][recoveryBuildingLevel(d, id) - 1]}
          </b>
          <span>
            {status(id)}
            {costHint(id)}
            {day.buildingWounds?.[id] ? " · 伤口 " + day.buildingWounds[id] : ""}
          </span>
        </button>
      ))}
    </nav>
  );
  const careList = (
    <div className="care-list" aria-label="需要照料的英雄">
      {byStance(d.heroes)
        .filter((h) => !h.dead && (h.wounds || h.stress || h.diseaseId))
        .map((h) => (
          <p key={h.id}>
            <strong>{partyName(game, h.id)}</strong>
            {!!h.wounds && (
              <span title={"伤口 " + h.wounds}>
                <AidIcon kind="wound" />
                <span className="care-label">伤口</span> {h.wounds}
              </span>
            )}
            {!!h.stress && (
              <span title={"压力 " + h.stress}>
                <AidIcon kind="stress" />
                <span className="care-label">压力</span> {h.stress}
              </span>
            )}
            {h.diseaseId && (
              <span>
                <CampaignIcon name="statusdisease" />
                患病
              </span>
            )}
          </p>
        ))}
    </div>
  );
  const actionPanel = (
    <>
      {d.hamlet.phase === "heroActions" && (
        <>
          {d.hamlet.day === 1 && d.hamlet.hauntedGraveyard && (
            <p className="town-guard" data-testid="haunted-graveyard">
              Haunted Graveyard：
              {d.hamlet.hauntedGraveyard.guardHeroId
                ? !guardHero || guardHero.dead
                  ? "原守卫英雄已阵亡，取消其个人守卫义务。"
                  : `${guardName}${d.hamlet.actedHeroes?.includes(d.hamlet.hauntedGraveyard.guardHeroId) ? "已完成墓地守卫。" : "首日去墓地守卫；服务仍受封锁和每日一次限制。"}`
                : "请从并列最低点数的英雄中选择一名墓地守卫。"}
            </p>
          )}
          {!formal && daySummary}
          <div
            ref={services}
            className="town-services"
            data-selected={!!selected}
            tabIndex={-1}
            role="region"
            aria-label={
              queue
                ? "行动队列与照料"
                : selected
                  ? buildingLabels[selected] + "服务"
                  : showCatalog
                    ? "所有村庄服务"
                    : "英雄行动"
            }
            data-mode={queue ? "queue" : selected ? "building" : showCatalog ? "list" : "skills"}
            onKeyDown={(event) => {
              if (
                choice &&
                event.key === "Escape" &&
                !event.defaultPrevented &&
                !document.querySelector('[data-testid="card-inspect-modal"]')
              ) {
                event.preventDefault();
                showMap();
              }
            }}
          >
            {formal && (
              <div className="day-queue" hidden={!queue}>
                <h3>今日行动与照料</h3>
                {queue && careList}
                {daySummary}
                {pass && !pendingChoice && remaining.length > 1 && (
                  <div className="pass-rest">
                    <p>结束今天后，剩余英雄将失去今天的行动机会。</p>
                    <button
                      type="button"
                      data-intent="danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "全队同意跳过今天剩余行动吗？" +
                              remaining.map((id) => partyName(game, id)).join("、") +
                              " 今天将不再行动。",
                          )
                        )
                          dispatch(pass.command, "passDay");
                      }}
                    >
                      跳过今日剩余 {remaining.length} 人
                    </button>
                  </div>
                )}
              </div>
            )}
            {formal && !choice && !pendingChoice && (
              <div className="town-prompt">
                <h3>选择建筑或使用英雄技能</h3>
                <p>选择建筑查看服务、花费与本次效果。</p>
                {options.some((o) => o.command.type === "useHamletSkill") && (
                  <h4 className="hero-action-heading">
                    英雄技能 <small>消耗本次行动</small>
                  </h4>
                )}
              </div>
            )}
            {selected && (
              <div
                className="town-selection"
                style={{ backgroundImage: sceneArt("inside" + selected.toLowerCase(), "region") }}
              >
                <div
                  className="town-keeper"
                  aria-hidden="true"
                  style={{
                    backgroundImage: sceneArt("keeper" + selected.toLowerCase(), "region"),
                  }}
                />
                <div>
                  <h3>{buildingLabels[selected]}</h3>
                  <p>
                    {closures.get(selected)?.detail ?? status(selected)}
                    {costHint(selected)}
                  </p>
                  <small>Esc 返回英雄行动</small>
                </div>
                <ServiceUpgrade id={selected} game={game} send={dispatch} />
              </div>
            )}
            {selected && (
              <BuildingService
                key={selected}
                id={selected}
                game={game}
                status={status(selected)}
                smith={guarding ? [] : smith}
                send={dispatch}
                go={(building) => {
                  select({ game, building });
                  services.current?.focus();
                }}
              />
            )}
            <div
              aria-label="村庄行动"
              hidden={queue || pendingChoice?.id.startsWith("hamlet-haunted:")}
            >
              {(listing ? [...buildings, "skills"] : [selected]).map((group) => {
                const actions = options.flatMap((option) => {
                  if (formal && option === pass) return [];
                  const icon =
                    option.command.type === "visitHamletBuilding" &&
                    serviceIcon(option.command.serviceId);
                  if (
                    listing
                      ? group !== (icon || "skills")
                      : !showCatalog && (selected ? selected !== icon : icon)
                  )
                    return [];
                  return [
                    <ServiceAction
                      key={JSON.stringify(option.command)}
                      game={game}
                      option={option}
                      icon={icon}
                      send={dispatch}
                    />,
                  ];
                });
                const withGuild =
                  !guarding && ((showCatalog && !listing) || group === "guild") && guild && current;
                const withWagon =
                  !guarding && ((showCatalog && !listing) || group === "nomadWagon") && wagon;
                const withSmith =
                  !guarding &&
                  showCatalog &&
                  (!listing || group === "blacksmith") &&
                  smith.length > 0;
                const content = (
                  <>
                    {withGuild && guild && current && (
                      <GuildVisit actorId={current.id} offer={guild} send={dispatch} />
                    )}

                    {withWagon && (
                      <button
                        onClick={() =>
                          dispatch({
                            type: "visitNomadWagon",
                            actorId: currentHamletHero(game)!.id,
                          })
                        }
                      >
                        <CampaignIcon name="nomadwagon" />
                        访问游商马车
                        {["I", "II", "III"][(d.buildingLevels?.nomadWagon ?? 1) - 1]}
                        ：陈列与购买饰品
                      </button>
                    )}

                    {withSmith &&
                      smith.map((option) => (
                        <ForgePurchase
                          key={option.command.skillId}
                          game={game}
                          send={dispatch}
                          option={option}
                          enabled={
                            !d.hamlet?.blockedBuildings.includes("blacksmith") &&
                            !d.hamlet?.visitedBuildings?.includes("blacksmith")
                          }
                        />
                      ))}

                    {actions}
                  </>
                );
                if (!listing) return <Fragment key={group}>{content}</Fragment>;
                if (group === "skills" && !actions.length) return null;
                return (
                  <section className="service-group" key={group}>
                    <h4>{group === "skills" ? "英雄技能" : buildingLabels[group]}</h4>
                    {content}
                    {group !== "skills" &&
                      !actions.length &&
                      !withGuild &&
                      !withWagon &&
                      !withSmith && (
                        <span>
                          {status(group)}
                          {costHint(group)}
                        </span>
                      )}
                  </section>
                );
              })}
            </div>
            {formal && !choice && !pendingChoice && (
              <section className="town-care">
                <h4>需要照料</h4>
                {careList}
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
  return (
    <section
      onClickCapture={(e) => {
        if (
          e.detail > 1 &&
          (e.target as HTMLElement).closest(".town-services, .day-pass, .pass-rest")
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.repeat && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className="town-week"
      data-workspace={workspace || undefined}
      data-phase={day.phase}
      data-view={choice || "map"}
      aria-label="村庄事件"
      data-testid="hamlet-event"
    >
      {workspace ? (
        <div className="town-workbench">
          <div className="town-district">
            {eventDescription}
            <div className="town-directory">
              <h3>村庄建筑</h3>
              <span>每栋建筑全队每天可访问一次</span>
            </div>
            {townMap}
            <div className="town-notices">
              {notices}
              {day.phase === "heroActions" && (
                <details className="day-history">
                  <summary>
                    {receipt.length ? "上一步 · " + receipt[receipt.length - 1] : "事件记录与牌堆"}
                  </summary>
                  <p>{receipt.join(" ｜ ")}</p>
                  {deckCount}
                </details>
              )}
            </div>
          </div>
          <div className="town-operation">
            {day.phase === "awaitingCaretaker" ? (
              <div className="town-start">
                <CampaignIcon name="townstagecoach" />
                <h3>安排看守人</h3>
                <p>先安排看守人，再按姿态顺序行动。</p>
                <p>含今天还剩 {day.remainingDays ?? day.preparationDays} 天</p>
                {startDay}
                <details className="day-history">
                  <summary>事件记录与牌堆</summary>
                  {receipt.length > 0 && <p>{receipt.join(" ｜ ")}</p>}
                  {deckCount}
                </details>
              </div>
            ) : (
              <>
                <div className="day-plan" ref={handoff} tabIndex={-1} aria-live="polite">
                  {current && (
                    <div className="town-current" key={current.id}>
                      {actorStat?.name && <HeroPortrait name={actorStat.name as FormalHeroName} />}
                      <div className="handoff-action">
                        <strong>轮到 {partyName(game, current.id)}</strong>
                        <small>
                          {ui?.owners?.get(current.id)}{" "}
                          {current.stance && stanceLabelZh(current.stance)}{" "}
                        </small>
                      </div>
                      <span>
                        共享金币 <b>{d.gold}</b>
                      </span>
                    </div>
                  )}
                  <div className="town-tabs">
                    <button
                      type="button"
                      className="town-list-toggle"
                      aria-pressed={listing}
                      onClick={(e) => {
                        if (listing || selected) {
                          showMap();
                          return;
                        }
                        buildingTrigger.current = e.currentTarget;
                        openService("all");
                      }}
                    >
                      {listing ? "返回村庄地图" : selected ? "返回英雄行动" : "全部服务"}
                    </button>

                    {queueButton}
                  </div>
                </div>
                {actionPanel}
                {pass && current && (
                  <div className="day-pass">
                    <span>
                      {remaining.length > 1
                        ? "下一位 · " + partyName(game, remaining[1]!)
                        : "今日最后一位"}
                    </span>
                    <button
                      type="button"
                      data-intent="danger"
                      onClick={() => dispatch(pass.command)}
                    >
                      跳过{partyName(game, current.id)}今天的行动
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {formal && day.phase !== "preparationComplete" && (
            <div className="day-plan" ref={handoff} tabIndex={-1} aria-live="polite">
              {day.phase === "awaitingCaretaker" ? (
                <details className="day-history">
                  <summary>事件记录与牌堆</summary>
                  {receipt.length > 0 && <p>{receipt.join(" ｜ ")}</p>}
                  {deckCount}
                </details>
              ) : (
                receipt.length > 0 && <p className="last-visit">上一步 · {receipt.join(" ｜ ")}</p>
              )}
              {day.phase === "heroActions"
                ? queueButton
                : day.phase === "awaitingCaretaker"
                  ? "先安排看守人，再按姿态顺序行动。"
                  : "先完成村庄事件决定。"}
            </div>
          )}
          {notices}
          {formal && day.phase === "preparationComplete" ? (
            <details className="completed-event">
              <summary>回看村庄事件</summary>
              {eventDescription}
            </details>
          ) : (
            eventDescription
          )}
          {d.hamlet.phase === "eventBlocked" &&
            !(
              formal &&
              pendingChoice &&
              /^hamlet-(guild-training|feast):/.test(pendingChoice.id)
            ) && (
              <p>
                {pendingChoice?.id.startsWith("hamlet-medical:")
                  ? "请在下方选择一名英雄移除疾病；结算后开始三天准备。"
                  : pendingChoice?.id.startsWith("hamlet-caregivers:")
                    ? "请逐个英雄选择免费移除一张怪癖，或放弃；全部结算后开始两天准备。"
                    : pendingChoice?.id.startsWith("hamlet-labor-force:")
                      ? "请选择免费升级一栋建筑，或放弃；事件永久移出后开始三天准备。"
                      : pendingChoice
                        ? playerText(game, pendingChoice.prompt)
                        : "本事件效果尚未接通，保留原卡；准备天数与看守人尚未开始。"}
              </p>
            )}

          {startDay}
          <div>
            {townMap}
            {actionPanel}
          </div>
        </>
      )}
      {d.trinkets?.display !== undefined && !pendingChoice?.id.startsWith("hamlet-nomad:shop:") && (
        <details className="remaining-display" data-testid="nomad-display">
          <summary>查看游商剩余陈列 · {d.trinkets.display.length} 件</summary>
          {d.trinkets.display.length ? (
            <div className="trinket-held-row">
              {d.trinkets.display.map((id) => {
                const card = d.trinkets!.cards.find((c) => c.id === id)!;
                const price = card.verification.unverified
                  ? "待核实，暂不可购买"
                  : `${nomadWagonBuyPrice(d, card.level)} 金`;
                return (
                  <CoreboxPrintCardFace
                    key={id}
                    deck="trinket"
                    cardId={id}
                    size="sm"
                    label={`${card.name} ${["I", "II", "III"][card.level - 1]}（${price}）`}
                  />
                );
              })}
            </div>
          ) : (
            <p>已售空，不补货</p>
          )}
        </details>
      )}
      <div className="town-loadouts">
        {formal && day.phase !== "preparationComplete" && canSetHamletStances(game) && (
          <details>
            <summary>免费调整站位</summary>
            <DungeonStanceOrder game={game} dispatch={dispatch} />
          </details>
        )}
        {d.hamlet.phase !== "eventBlocked" &&
          !pendingChoice &&
          !d.finalBattleProvisions &&
          d.battleCatalog && (
            <details
              data-testid="hamlet-skill-loadout"
              open={d.heroes.some(
                (h) => !!h.level && (h.skillIds?.length ?? 0) < heroSkillSlotCount(h.level),
              )}
            >
              <summary>村庄技能换装（免费，出征前可调整）</summary>
              {byStance(d.heroes).map((hero) => (
                <Loadout
                  key={hero.id + ":" + hero.level + ":" + hero.skillIds?.join(",")}
                  game={game}
                  id={hero.id}
                  send={dispatch}
                />
              ))}
            </details>
          )}
      </div>
      {formal &&
        day.phase === "preparationComplete" &&
        !pendingChoice &&
        !d.finalBattleProvisions && (
          <>
            <PartyReadiness game={game} send={dispatch} />
            <DungeonStanceOrder game={game} dispatch={dispatch} />
          </>
        )}
      <EmbarkGearWarning issues={gear} send={dispatch} />
      {d.hamlet.phase === "preparationComplete" && !drawn && (
        <section
          className="next-expedition"
          ref={embarkActions}
          tabIndex={-1}
          aria-label="出征操作"
        >
          {d.hamlet.finalPreparation ? (
            <div>
              <p>
                {d.finalBattleProvisions
                  ? "已出征 · 技能与姿态已锁定，各场连续战斗之间无法补员。"
                  : "开始准备最终战补给后将锁定技能与姿态，请先确认全队装备。"}
              </p>
              {!d.finalBattleProvisions && (
                <button
                  disabled={gear.length > 0 || !!pendingChoice}
                  onClick={() => dispatch({ type: "beginFinalBattleProvisions" })}
                >
                  准备最终战补给
                </button>
              )}
              {d.finalBattleProvisions === "awaiting" && !pendingChoice && (
                <button onClick={() => dispatch({ type: "rollDungeonProvisions" })}>
                  掷最终战补给骰
                </button>
              )}
              {d.finalBattleProvisions === "ready" && (
                <p>
                  最终战补给已就绪 ·{" "}
                  {provisionGroups(d.explorationSetup?.provisions ?? [])
                    .groups.map((g) => g.label + " " + g.items.length)
                    .join(" · ")}
                </p>
              )}
              {d.finalBattleProvisions === "ready" && !d.finalFormSequence && (
                <button onClick={() => dispatch({ type: "prepareFinalBattleForms" })}>
                  确认补给，查看迎战顺序
                </button>
              )}
              {sequence && (
                <div aria-label="最终战形态流程">
                  <p>形态顺序：{sequence.forms.map((f) => finalFormNames[f.id]).join(" → ")}</p>
                  <p>跳过形态：{finalFormNames[sequence.skippedForm]}</p>
                  <p>
                    {sequence.progress.status === "complete"
                      ? "最终战全部形态完成。"
                      : sequence.progress.status === "fighting"
                        ? `当前形态：${sequence.current ? finalFormNames[sequence.current.id] : "—"}；${game.battle?.encounter ? "先攻已就绪，请在战斗面板抽取先攻。" : "已部署，请在战斗面板开始战斗。"}`
                        : `当前形态：${sequence.current ? finalFormNames[sequence.current.id] : "—"}；可部署 Ancestor Room，再开始战斗。`}
                  </p>
                  {sequence.progress.status === "awaitingDeployment" && sequence.current && (
                    <button
                      onClick={() => dispatch({ type: "deployFinalBattleForm", startBattle: true })}
                    >
                      部署并开始第一战
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : darkestEntry.kind === "ok" ? (
            <>
              <p>
                第四幕只进行一项最暗任务。随机抽 1 张最暗任务，抽到的任务将决定跳过哪个最终战形态。
              </p>
              <button
                data-testid="enter-darkest-dungeon"
                disabled={!!pendingChoice || gear.length > 0}
                onClick={() => dispatch({ type: "enterDarkestDungeon" })}
              >
                进入最暗地牢（随机抽 1 张最暗任务）
              </button>
            </>
          ) : (
            <>
              <p>
                准备天数已用完。第 {d.campaignLevel ?? 1} 幕 ·
                抽取后可先比较任务，确认出征时永久弃置未选的卡。铁匠临时技能与奖励补给在出征时生效。
              </p>
              {!formal && (d.campaignLevel ?? 1) === 1 && (
                <button
                  data-testid="advance-campaign-level"
                  onClick={() => dispatch({ type: "advanceCampaignLevel" })}
                >
                  沙盒预览 I→II（跳过未实现的 Boss，不支持正式存档）
                </button>
              )}
              <button
                data-testid="offer-next-quest"
                disabled={!!pendingChoice || gear.length > 0}
                onClick={() => dispatch({ type: "offerNextQuest" })}
              >
                抽取下一任务
              </button>
            </>
          )}
        </section>
      )}
    </section>
  );
}
