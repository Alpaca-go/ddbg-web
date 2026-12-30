import { HeroPortrait } from "../../card-art/hero-portrait";
import { AidIcon } from "../../card-art/player-aid-icon";
import type { FormalHeroName } from "@ddbg/engine";
import { eventSummary } from "./event-summary";
import { BuildingService, GuildVisit, ServiceAction } from "./building-services";
import { PartyReadiness } from "./party-readiness";
import "./hamlet.css";
import { EmbarkGearWarning, embarkGearIssues } from "./embark-gear";
import { useState, useRef, useEffect } from "react";
import { partyName, playerText } from "../../shared/hero-name";
import { CampaignIcon, sceneArt } from "../../card-art/campaign-art";
import {
  upgradableBuildings,
  recoveryBuildingLevel,
  currentHamletEvent,
  currentHamletHero,
  hamletActionOptions,
  blacksmithOptions,
  guildVisitPreview,
  canSetEquippedSkills,
  ownedHeroSkills,
  heroSkillSlotCount,
  canVisitNomadWagon,
  nomadWagonBuyPrice,
  isHauntedGraveyardGuard,
  readFinalFormSequence,
  readDarkestDungeonEntryReadiness,
} from "@ddbg/engine";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { buildingLabels } from "../labels";
import type { DungeonViewProps } from "../view-props";
import type { PendingChoice } from "@ddbg/engine";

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
  dispatch,
  formal,
  pendingChoice,
}: DungeonViewProps & { pendingChoice: PendingChoice | null | undefined }) {
  const [view, select] = useState<{ game: typeof game; building: string }>();
  const services = useRef<HTMLDivElement>(null);
  const buildingTrigger = useRef<HTMLButtonElement>(null);
  const showAll = () => {
    select(undefined);
    buildingTrigger.current?.focus();
  };
  const d = game.dungeon!;
  const caretaker = useRef<HTMLButtonElement>(null);
  const embarkActions = useRef<HTMLElement>(null);
  const readyToDepart = formal && !pendingChoice && d.hamlet?.phase === "preparationComplete";
  useEffect(() => {
    if (!readyToDepart || !embarkActions.current || document.querySelector("dialog[open]")) return;
    const section = embarkActions.current;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [readyToDepart]);
  const newDay =
    formal && !pendingChoice && d.hamlet?.phase === "awaitingCaretaker" ? d.hamlet.day : undefined;
  useEffect(() => {
    if (!newDay || !caretaker.current || document.querySelector("dialog[open]")) return;
    caretaker.current.focus({ preventScroll: true });
    caretaker.current.scrollIntoView({ block: "center" });
  }, [newDay]);
  const hamletCard = currentHamletEvent(game);
  const sequence = readFinalFormSequence(game);
  const darkestEntry = readDarkestDungeonEntryReadiness(game);
  if (!d.hamlet) return null;
  const day = d.hamlet;
  const drawn = pendingChoice?.id.startsWith("hamlet-next-quest:");
  const gear =
    day.phase === "preparationComplete" && (!pendingChoice || drawn) ? embarkGearIssues(game) : [];
  const remaining = day.heroOrder.filter((id) => !day.actedHeroes?.includes(id));
  const current = currentHamletHero(game);
  const options = hamletActionOptions(game);
  const buildings = [...upgradableBuildings, "guild", "graveyard"] as const;
  const selected = view?.game === game ? view.building : "";
  const smith = blacksmithOptions(game);
  const guild = current && guildVisitPreview(game, current.id);
  const wagon = current && canVisitNomadWagon(game, current.id);
  const guarding = isHauntedGraveyardGuard(d, currentHamletHero(game)?.id);
  const status = (id: string) => {
    if (day.weekBlockedBuildings?.includes(id)) return "本周封锁";
    if (day.blockedBuildings.includes(id)) return "今日封锁";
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
  const guardHero = d.heroes.find((h) => h.id === d.hamlet!.hauntedGraveyard?.guardHeroId);
  const guardName =
    d.battleCatalog?.heroStats.find((s) => s.id === guardHero?.heroStatId)?.name ?? guardHero?.id;
  return (
    <section className="town-week" aria-label="村庄事件" data-testid="hamlet-event">
      {formal && day.phase !== "preparationComplete" && (
        <>
          <div className="day-plan" aria-live="polite">
            {day.phase === "heroActions" ? (
              <>
                <strong>今日剩余 {remaining.length} 人行动</strong>
                <ol>
                  {day.heroOrder.map((id) => {
                    const member = d.heroes.find((h) => h.id === id);
                    if (!member || member.dead) return null;
                    const name = d.battleCatalog?.heroStats.find(
                      (card) => card.id === member.heroStatId,
                    )?.name;
                    const acted = day.actedHeroes?.includes(id),
                      active = id === current?.id;
                    return (
                      <li key={id} data-acted={!!acted} aria-current={active ? "step" : undefined}>
                        {name && <HeroPortrait name={name as FormalHeroName} />}
                        <span>
                          <b>{partyName(game, id)}</b>
                          <small>{acted ? "已行动" : active ? "当前行动" : "等待"}</small>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </>
            ) : day.phase === "awaitingCaretaker" ? (
              "先安排看守人，再按姿态顺序行动。"
            ) : (
              "先完成村庄事件决定。"
            )}
          </div>
          <div className="care-list" aria-label="需要照料的英雄">
            {d.heroes
              .filter((h) => !h.dead && (h.wounds || h.stress || h.diseaseId))
              .sort((a, b) => b.stress - a.stress)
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
        </>
      )}
      <div className="town-event-text">
        <h3>{d.hamlet.finalPreparation ? "最后村庄准备" : hamletCard!.name}</h3>
        {d.hamlet.finalPreparation ? (
          <p>固定准备4天，不抽村庄事件。</p>
        ) : (
          <>
            <p>
              卡面准备天数：{hamletCard!.days ?? "？"}
              {hamletCard!.runtime === "militiaTraining" &&
                (day.preparationDays === null
                  ? " · 须先决定是否训练"
                  : ` · 本次准备 ${day.preparationDays} 天`)}{" "}
              · 村庄事件牌堆 {d.hamlet.deck.length} 张（核心池16张，永久移出{" "}
              {d.hamlet.permanentlyRemoved.length} 张）
            </p>
            <p>{eventSummary[hamletCard!.runtime]}</p>
          </>
        )}
      </div>
      {d.hamlet.phase === "eventBlocked" && (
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
      {d.hamlet.phase === "awaitingCaretaker" && (
        <button
          ref={caretaker}
          disabled={!!pendingChoice}
          onClick={() => dispatch({ type: "rollHamletCaretaker" })}
        >
          {d.hamlet.day === 1 ? "开始首日看守人" : `开始第 ${d.hamlet.day} 天看守人`}
        </button>
      )}
      {formal && day.phase !== "preparationComplete" && (
        <>
          <nav className="town-map" aria-label="选择村庄建筑">
            {buildings.map((id) => (
              <button
                type="button"
                key={id}
                data-building={id}
                data-status={status(id)}
                disabled={day.phase !== "heroActions" || !!pendingChoice}
                aria-pressed={selected === id}
                onClick={(event) => {
                  buildingTrigger.current = event.currentTarget;
                  select({ game, building: selected === id ? "" : id });
                  if (selected !== id && day.phase === "heroActions") {
                    requestAnimationFrame(() => {
                      services.current?.focus({ preventScroll: true });
                      services.current?.scrollIntoView({ block: "nearest" });
                    });
                  }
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
                  {day.buildingWounds?.[id] ? " · 伤口 " + day.buildingWounds[id] : ""}
                </span>
              </button>
            ))}
          </nav>
        </>
      )}
      {d.hamlet.phase === "heroActions" && (
        <>
          {d.hamlet.day === 1 && d.hamlet.hauntedGraveyard && (
            <p data-testid="haunted-graveyard">
              Haunted Graveyard：
              {d.hamlet.hauntedGraveyard.guardHeroId
                ? !guardHero || guardHero.dead
                  ? "原守卫英雄已阵亡，取消其个人守卫义务。"
                  : `${guardName}${d.hamlet.actedHeroes?.includes(d.hamlet.hauntedGraveyard.guardHeroId) ? "已完成墓地守卫。" : "首日去墓地守卫；服务仍受封锁和每日一次限制。"}`
                : "请从并列最低点数的英雄中选择一名墓地守卫。"}
            </p>
          )}
          <div className="town-day-summary">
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
                d.battleCatalog?.heroStats.find(
                  (stat) => stat.id === currentHamletHero(game)?.heroStatId,
                )?.name
              }{" "}
              {current && " · " + partyName(game, current.id)}
            </p>
            <p>
              当天已访问：
              {d.hamlet.visitedBuildings?.map((id) => buildingLabels[id]).join("、") || "无"}
            </p>
          </div>
          <div
            ref={services}
            className="town-services"
            data-selected={!!selected}
            tabIndex={-1}
            role="region"
            aria-label={selected ? buildingLabels[selected] + "服务" : "所有村庄服务"}
            onKeyDown={(event) => {
              if (
                selected &&
                event.key === "Escape" &&
                !event.defaultPrevented &&
                !document.querySelector('[data-testid="card-inspect-modal"]')
              ) {
                event.preventDefault();
                showAll();
              }
            }}
          >
            {selected && (
              <div
                className="town-selection"
                style={{ backgroundImage: sceneArt("inside" + selected.toLowerCase(), "region") }}
              >
                <div
                  className="town-keeper"
                  aria-hidden="true"
                  style={{ backgroundImage: sceneArt("keeper" + selected.toLowerCase(), "region") }}
                />
                <div>
                  <h3>{buildingLabels[selected]}</h3>
                  <p>{status(selected)}</p>
                  <button type="button" onClick={showAll}>
                    显示全部行动
                  </button>
                </div>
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
            <div aria-label="村庄行动" hidden={pendingChoice?.id.startsWith("hamlet-haunted:")}>
              {!guarding && (!selected || selected === "guild") && guild && current && (
                <GuildVisit actorId={current.id} offer={guild} send={dispatch} />
              )}
              {!guarding && (!selected || selected === "nomadWagon") && wagon && (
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
              {!guarding &&
                !selected &&
                smith.map((option) => (
                  <button
                    key={option.command.skillId}
                    disabled={
                      d.gold < option.cost ||
                      d.hamlet?.blockedBuildings.includes("blacksmith") ||
                      d.hamlet?.visitedBuildings?.includes("blacksmith")
                    }
                    onClick={() => dispatch(option.command)}
                  >
                    <CampaignIcon name="blacksmith" />
                    {playerText(game, option.label)}
                  </button>
                ))}
              {options.map((option) => {
                const icon =
                  option.command.type === "visitHamletBuilding" &&
                  serviceIcon(option.command.serviceId);
                if (selected && selected !== icon) return null;
                return (
                  <ServiceAction
                    key={JSON.stringify(option.command)}
                    game={game}
                    option={option}
                    icon={icon}
                    send={dispatch}
                  />
                );
              })}
            </div>
          </div>
        </>
      )}
      {d.trinkets?.display !== undefined && !pendingChoice?.id.startsWith("hamlet-nomad:shop:") && (
        <div data-testid="nomad-display">
          <p>游商陈列：</p>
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
        </div>
      )}
      {d.hamlet.phase !== "eventBlocked" && !pendingChoice && d.battleCatalog && (
        <details
          data-testid="hamlet-skill-loadout"
          open={d.heroes.some(
            (h) => !!h.level && (h.skillIds?.length ?? 0) < heroSkillSlotCount(h.level),
          )}
        >
          <summary>村庄技能换装（7 选 2+HL，随时免费更换）</summary>
          {d.heroes.map((hero) => {
            const owned = ownedHeroSkills(hero, d.battleCatalog!);
            if (!owned || !hero.level || !hero.id) return null;
            const slots = heroSkillSlotCount(hero.level);
            const equippedIds = hero.skillIds ?? [];
            const unequipped = owned.filter((s) => !equippedIds.includes(s.id));
            const fillCandidate = [...equippedIds, ...unequipped.map((s) => s.id)].slice(0, slots);
            const needsFill =
              fillCandidate.length === slots &&
              !(
                equippedIds.length === slots &&
                equippedIds.every((id, i) => id === fillCandidate[i])
              ) &&
              canSetEquippedSkills(game, hero.id, fillCandidate);
            const heroName =
              d.battleCatalog!.heroStats.find((s) => s.id === hero.heroStatId)?.name ?? hero.id;
            return (
              <div key={`loadout-${hero.id}`}>
                <p>
                  <strong>
                    {heroName}（{partyName(game, hero.id)} · {equippedIds.length}/{slots} 槽）
                  </strong>
                  ：已装备{" "}
                  {equippedIds
                    .map((id) => {
                      const s = owned.find((entry) => entry.id === id);
                      return s ? `${s.name} ${["I", "II", "III"][s.level - 1] ?? s.level}` : id;
                    })
                    .join(" / ") || "无"}
                </p>
                {needsFill && (
                  <button
                    type="button"
                    data-testid={`set-skills-${hero.id}`}
                    onClick={() =>
                      dispatch({
                        type: "setEquippedSkills",
                        actorId: hero.id,
                        skillIds: fillCandidate,
                      })
                    }
                  >
                    {partyName(game, hero.id)}装满{slots}个技能槽
                  </button>
                )}
                {equippedIds.length === slots &&
                  unequipped.map((candidateSkill) =>
                    equippedIds.map((replaceId) => {
                      const nextIds = equippedIds.map((id) =>
                        id === replaceId ? candidateSkill.id : id,
                      );
                      if (!canSetEquippedSkills(game, hero.id, nextIds)) return null;
                      const oldName =
                        owned.find((entry) => entry.id === replaceId)?.name ?? replaceId;
                      return (
                        <button
                          key={`swap-${hero.id}-${replaceId}-${candidateSkill.id}`}
                          type="button"
                          onClick={() =>
                            dispatch({
                              type: "setEquippedSkills",
                              actorId: hero.id,
                              skillIds: nextIds,
                            })
                          }
                        >
                          {partyName(game, hero.id)}：{oldName} → {candidateSkill.name}{" "}
                          {["I", "II", "III"][candidateSkill.level - 1] ?? candidateSkill.level}
                        </button>
                      );
                    }),
                  )}
              </div>
            );
          })}
        </details>
      )}
      {formal &&
        day.phase === "preparationComplete" &&
        !pendingChoice &&
        !d.finalBattleProvisions && <PartyReadiness game={game} send={dispatch} />}
      {drawn && gear.length > 0 ? (
        <div role="alert" className="gear-warning">
          <h4>抽牌时有技能尚未装回</h4>
          <p>
            {gear
              .map(
                (g) => g.hero + (g.missing.length ? "缺少 " + g.missing.join("、") : "有空技能槽"),
              )
              .join("，")}
            。请在「存档文件」选择「另存抽牌前进度」，导入副本后调整技能。原档不变。
          </p>
        </div>
      ) : (
        <EmbarkGearWarning issues={gear} send={dispatch} />
      )}
      {d.hamlet.phase === "preparationComplete" && !drawn && (
        <section
          className="next-expedition"
          ref={embarkActions}
          tabIndex={-1}
          aria-label="出征操作"
        >
          {d.hamlet.finalPreparation ? (
            <div>
              <p>最后四天准备已完成。继续准备最终战补给与形态。</p>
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
              {d.finalBattleProvisions === "ready" && <p>最终战补给已就绪，等待开战。</p>}
              {d.finalBattleProvisions === "ready" && !d.finalFormSequence && (
                <button onClick={() => dispatch({ type: "prepareFinalBattleForms" })}>
                  准备最终战形态流程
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
                      部署并开始当前形态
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
