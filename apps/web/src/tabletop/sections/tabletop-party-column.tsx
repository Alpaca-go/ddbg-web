import { useTabletopFormalUi } from "../tabletop-formal-ui-context";
import { seatOwner, usePlayers } from "../../shared/table-players";
import { StatusTray } from "../../shared/status-tray";
import { heroName } from "../../shared/hero-name";
import type { DungeonState, FormalHeroName } from "@ddbg/engine";
import { byStance } from "../../shared/party-order";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { lookupPrintHeroSkillFace } from "../../card-art/resolve-print-hero-skill-art";
import { levelLabel } from "../../battle/skill-labels";
import { lookupResolveCardRule } from "../../shared/card-rule-catalog";
import { sceneArt } from "../../card-art/campaign-art";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";
import { lookupHeroStandeeArt } from "../../card-art/resolve-print-hero-standee-art";
import { PhasePlaceholder } from "../phase/phase-placeholder";
import type { FlowPhaseId } from "../phase/flow-phase";
import { StandeeToken } from "../standee-token";
import { stanceLabelZh } from "../tabletop-stance-label";
import {
  iconBadgeTone,
  statusStackTooltip,
  formatStatusStackLabel,
} from "../../shared/semantic-icon-badge";
import { atDeathsDoor, deathsDoorHint } from "../tabletop-detail-status";
import type { TabletopHeroState } from "../tabletop-types";

function StressTrack({
  stress,
  stressFace,
  compact = false,
}: {
  readonly compact?: boolean;
  readonly stress: number;
  readonly stressFace: TabletopHeroState["stressFace"];
}) {
  const faceLabel =
    stressFace === "white"
      ? "白面"
      : stressFace === "red"
        ? "红面"
        : stressFace === null
          ? "面未知"
          : "";
  return (
    <div className={compact ? "stress-track" : "tt-stress-row"}>
      <div
        className="tt-stress tt-stat-animate"
        aria-label={`压力 ${stress}/10${faceLabel && !compact ? ` · ${faceLabel}` : ""}`}
        data-asset-type="punchboard_token"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={stress}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            style={
              compact
                ? { backgroundImage: sceneArt(i < stress ? "stressfull" : "stressempty", "icon") }
                : undefined
            }
            className={i < stress ? "tt-stress__seg tt-stress__seg--filled" : "tt-stress__seg"}
          />
        ))}
      </div>
      {!compact && (
        <span className="tt-stress-face muted" data-testid="tt-stress-face-indicator">
          {stressFace === "white" && "白"}
          {stressFace === "red" && "红"}
          {stressFace === null && "—"}
        </span>
      )}
    </div>
  );
}

function TrinketSlots({ hero }: { readonly hero: TabletopHeroState }) {
  const slots = hero.trinketSlotCount;
  if (hero.isEmpty || slots <= 0) return null;
  const filled = hero.trinkets;
  return (
    <div className="tt-trinket-slots" aria-label={`饰品槽 ${filled.length}/${slots}`}>
      {Array.from({ length: slots }, (_, i) => {
        const t = filled[i];
        if (!t) {
          return <span key={i} className="tt-trinket-slot tt-trinket-slot--empty" />;
        }
        return (
          <span key={t.cardId} className="tt-trinket-slot" title={t.cardId}>
            <CoreboxPrintCardFace
              deck="trinket"
              cardId={t.cardId}
              face={t.face === "inverted" ? "back" : "front"}
              size="sm"
              testId={`tt-trinket-${hero.id}-${i}`}
            />
          </span>
        );
      })}
    </div>
  );
}

export function TabletopPartyColumn({
  day,
  members,
  hints,
  nextHeroId,
  phase,
  phaseCaption,
  heroes,
  activeHeroId,
  handoff,
  dataSource = "mock",
  compact = false,
  onSelectHero,
}: {
  readonly day?: DungeonState["hamlet"];
  readonly members?: DungeonState["heroes"] | undefined;
  readonly nextHeroId?: string | undefined;
  readonly hints?: ReadonlyMap<string, string>;
  readonly phase: FlowPhaseId;
  readonly phaseCaption: string;
  readonly heroes: readonly TabletopHeroState[];
  readonly activeHeroId: string;
  readonly handoff?:
    | {
        owners: ReadonlyMap<string, string | undefined>;
        actor: string | undefined;
        seats: readonly string[];
      }
    | undefined;
  readonly dataSource?: "mock" | "engine" | "setup";
  readonly compact?: boolean;
  readonly onSelectHero: (id: string) => void;
}) {
  const table = usePlayers((s) => s.table);
  const ui = useTabletopFormalUi();
  const seats = ui?.seats ?? handoff?.seats;
  const ordered = byStance(heroes);
  const queue =
    day?.phase === "heroActions"
      ? day.heroOrder.filter((id) => !day.actedHeroes?.includes(id))
      : [];

  const schedule =
    compact &&
    phase === "hamlet" &&
    day &&
    (day.phase === "heroActions" || day.phase === "awaitingCaretaker") &&
    day.preparationDays
      ? day
      : undefined;
  const showRoster =
    phase === "battle" ||
    phase === "dungeonExploration" ||
    phase === "hamlet" ||
    phase === "expeditionPrep" ||
    phase === "questReturn";

  return (
    <aside
      className="tt-party"
      aria-label="队伍"
      data-testid="tabletop-party"
      data-source={dataSource}
    >
      {!showRoster && <PhasePlaceholder label={phaseCaption} testId="tabletop-party-phase-ph" />}
      {showRoster &&
        ordered.map((hero) => {
          if (hero.isEmpty) {
            return (
              <div
                key={hero.id}
                className="tt-hero-row tt-hero-row--empty"
                data-testid={`tabletop-hero-row-${hero.id}`}
              >
                <span className="muted">空席位 {hero.seat}</span>
              </div>
            );
          }
          const seat = seats?.indexOf(hero.id) ?? -1;
          const standee = lookupHeroStandeeArt(hero.hero);
          const owner =
            handoff?.owners.get(hero.id) ??
            (dataSource === "setup" ? seatOwner(table, hero.seat - 1) : undefined);
          const active = hero.id === activeHeroId;
          const hint = phase === "battle" && hints?.get(hero.id);
          const titleStatuses = compact && (phase === "battle" || !!schedule);
          const danger = compact && atDeathsDoor(hero);
          const resolve = hero.resolveCardId
            ? lookupResolveCardRule(hero.resolveCardId)
            : undefined;
          const upgrades = members?.find((h) => h.id === hero.id)?.nextQuestSkillUpgrades;
          const reviewing = ui?.turnReview && ui.decisionActor === hero.id;
          const turn = queue.indexOf(hero.id);
          const agenda =
            day?.phase === "heroActions" &&
            !hero.dead &&
            (day.actedHeroes?.includes(hero.id)
              ? "已行动"
              : turn === 0
                ? "当前行动"
                : turn > 0
                  ? "等待 · " + (turn === 1 ? "下一位" : "前面 " + turn + " 人")
                  : null);
          const woundsLabel = hero.lifeKnown
            ? `伤口 ${hero.wounds}/${hero.life}`
            : `伤口 ${hero.wounds}/—`;
          return (
            <button
              key={hero.id}
              type="button"
              className={[
                "tt-hero-row",
                active ? "tt-hero-row--active" : "",
                hero.actedThisRound && !reviewing ? "tt-hero-row--acted" : "",
                hero.isCurrentActor || reviewing ? "tt-hero-row--turn" : "",
                hero.dead ? "tt-hero-row--dead" : "",
                danger ? "tt-hero-row--death-door" : "",
              ].join(" ")}
              onClick={() => onSelectHero(hero.id)}
              data-testid={`tabletop-hero-row-${hero.id}`}
              data-party-id={hero.id}
              data-decision={handoff?.actor === hero.id || undefined}
              data-target-hint={hint || undefined}
              aria-pressed={active}
              disabled={hero.dead && !compact}
            >
              <div className="tt-hero-row__art">
                {owner && (
                  <span className="owner-chip" title={owner} data-now={handoff?.actor === hero.id}>
                    {owner}
                  </span>
                )}
                {compact ? (
                  <>
                    <span aria-hidden="true" className="party-portrait">
                      <HeroPortrait key={hero.hero} name={hero.hero as FormalHeroName} />
                    </span>
                    {danger && (
                      <span className="death-door" title={deathsDoorHint}>
                        <span
                          aria-hidden="true"
                          style={{ backgroundImage: sceneArt("deathsdoor", "icon") }}
                        />
                        死门
                      </span>
                    )}
                  </>
                ) : hero.heroStatId ? (
                  <HeroStatCardFace
                    heroStatId={hero.heroStatId}
                    label={hero.hero}
                    size="sm"
                    className="tt-hero-row__stat-face"
                    testId={`tabletop-hero-stat-${hero.id}`}
                  />
                ) : (
                  <StandeeToken
                    label={hero.hero}
                    {...(standee?.pngRel ? { pngRel: standee.pngRel } : {})}
                    size="row"
                  />
                )}
              </div>
              <div className="tt-hero-row__body">
                {agenda && (
                  <span className="party-agenda" data-turn={turn}>
                    {agenda}
                  </span>
                )}
                <div className="tt-hero-row__title">
                  {phase === "battle" && (hero.isCurrentActor || reviewing) && (
                    <span className="tt-hero-row__turn-tag">{reviewing ? "待确认" : "行动中"}</span>
                  )}
                  {phase === "battle" &&
                    !reviewing &&
                    !hero.isCurrentActor &&
                    !hero.dead &&
                    (hero.actedThisRound ? (
                      <span className="muted">已行动</span>
                    ) : hero.id === nextHeroId ? (
                      <span className="tt-hero-row__turn-tag">英雄候选</span>
                    ) : null)}
                  <span className="tt-hero-row__name">
                    {compact ? heroName(hero.hero) : hero.hero}
                  </span>
                  {hero.form && (
                    <span className="muted">{hero.form === "beast" ? "兽形" : "人形"}</span>
                  )}
                  {compact && hero.dead && <span className="tt-hero-row__dead-tag">阵亡</span>}
                  <span className="tt-hero-row__level">
                    {hero.heroLevel > 0
                      ? (["I", "II", "III"][hero.heroLevel - 1] ?? hero.heroLevel)
                      : "—"}
                  </span>
                  {titleStatuses && !!hero.statusStacks.length && (
                    <div className="tt-hero-row__conditions">
                      <StatusTray stacks={hero.statusStacks} id={hero.id} />
                    </div>
                  )}
                  {hint && <span className="party-target">{hint}</span>}
                  {(hero.quirkCount > 0 || hero.diseaseCount > 0) && (
                    <span className="tt-hero-row__badges muted">
                      {hero.quirkCount > 0 && `怪癖×${hero.quirkCount}`}
                      {hero.diseaseCount > 0 && ` 病×${hero.diseaseCount}`}
                    </span>
                  )}
                </div>
                {compact && !hero.lifeKnown ? (
                  hero.skillIds.length !== 3 && (
                    <span className="loadout-count">{hero.skillIds.length} 项起始技能</span>
                  )
                ) : (
                  <>
                    <div
                      title={phase === "battle" ? woundsLabel : undefined}
                      className="tt-hero-row__wounds tt-stat-animate"
                      data-asset-type="punchboard_token"
                    >
                      {compact
                        ? `生命 ${Math.max(0, hero.life - hero.wounds)}/${hero.life}`
                        : woundsLabel}
                      {!compact && hero.dead && <span className="tt-hero-row__dead-tag">阵亡</span>}
                    </div>
                    {compact && (
                      <span className="tt-hero-row__stress">
                        压力 {hero.lifeKnown ? `${hero.stress}/10` : "—"}
                      </span>
                    )}
                    {compact && hero.lifeKnown && (
                      <>
                        <meter
                          className="life-track"
                          min={0}
                          max={hero.life}
                          value={Math.max(0, hero.life - hero.wounds)}
                          aria-label="剩余生命"
                        />
                        <StressTrack compact stress={hero.stress} stressFace={hero.stressFace} />
                      </>
                    )}
                  </>
                )}
                {!compact && <StressTrack stress={hero.stress} stressFace={hero.stressFace} />}
                {!titleStatuses && (
                  <div
                    className="tt-hero-row__conditions"
                    hidden={compact && !hero.statusStacks.length}
                  >
                    {compact ? (
                      <StatusTray stacks={hero.statusStacks} id={hero.id} />
                    ) : hero.statusStacks.length ? (
                      hero.statusStacks.map((s, index) => {
                        const tone = iconBadgeTone(s.kind, "effect");
                        const tip = statusStackTooltip(s);
                        return (
                          <span
                            key={`${s.kind}-${index}`}
                            className={`tt-condition-chip tt-stat-animate sem-badge sem-badge--${tone}`}
                            data-asset-type="punchboard_token"
                            title={tip}
                            data-tooltip={tip}
                          >
                            {formatStatusStackLabel(s)}
                          </span>
                        );
                      })
                    ) : (
                      <span className="tt-hero-row__cond-empty muted">无状态</span>
                    )}
                  </div>
                )}
                {!compact && <TrinketSlots hero={hero} />}
                <div className="tt-hero-row__meta">
                  {!hero.inCauldron && <span>{stanceLabelZh(hero.stance)}</span>}
                  {compact && hero.lifeKnown && hero.wounds > 0 && (
                    <span className="party-wounds">伤口 {hero.wounds}</span>
                  )}
                  <span>席{seat >= 0 ? seat + 1 : hero.seat}</span>
                  {(!compact || phase === "battle") && (
                    <span>
                      {hero.inCauldron
                        ? "锅内"
                        : (phase === "battle" ? "区域 " : "区") + hero.areaId}
                    </span>
                  )}
                  {compact && hero.trinkets.length > 0 && <span>饰品×{hero.trinkets.length}</span>}
                  {compact && resolve && (
                    <span
                      className="party-resolve"
                      data-virtue={resolve.role === "virtue"}
                      title={resolve.name}
                    >
                      {resolve.role === "virtue" ? "美德" : "苦难"} · {resolve.name}
                    </span>
                  )}
                  {!agenda && hero.isCurrentActor && phase !== "battle" && (
                    <span className="tt-hero-row__turn-tag">行动中</span>
                  )}
                </div>
                {compact && phase !== "battle" && !hero.dead && hero.skillIds.length > 0 && (
                  <span className="party-loadout" aria-hidden="true">
                    {hero.skillIds.map((id) => {
                      const card = lookupPrintHeroSkillFace(id);
                      const upgrade = upgrades?.find((s) => s.originalSkillId === id);
                      const boosted = upgrade && lookupPrintHeroSkillFace(upgrade.temporarySkillId);
                      return (
                        <span
                          key={id}
                          data-party-skill={id}
                          title={
                            boosted
                              ? "下次任务 · " + boosted.name + " " + levelLabel(boosted.level)
                              : card && card.name + " " + levelLabel(card.level)
                          }
                        >
                          <SkillEmblem id={id} />
                          {boosted && <b className="skill-boost">{levelLabel(boosted.level)}</b>}
                        </span>
                      );
                    })}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      {schedule && (
        <section className="hamlet-calendar" aria-label="村庄准备天数">
          <div>
            <strong>村庄准备</strong>
            <span>含今天剩 {schedule.remainingDays ?? schedule.preparationDays} 天</span>
          </div>
          <ol>
            {Array.from({ length: schedule.preparationDays ?? 0 }, (_, i) => (
              <li
                key={i}
                aria-current={schedule.day === i + 1 ? "step" : undefined}
                data-past={i + 1 < schedule.day}
              >
                第 {i + 1} 天
              </li>
            ))}
          </ol>
        </section>
      )}
    </aside>
  );
}
