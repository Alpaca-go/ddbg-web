import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";
import { lookupHeroStandeeArt } from "../../card-art/resolve-print-hero-standee-art";
import { PhasePlaceholder } from "../phase/phase-placeholder";
import type { FlowPhaseId } from "../phase/flow-phase";
import { StandeeToken } from "../standee-token";
import { stanceLabelZh } from "../tabletop-stance-label";
import { iconBadgeTone, statusStackTooltip } from "../../shared/semantic-icon-badge";
import { formatStatusStack } from "../tabletop-detail-status";
import type { TabletopHeroState } from "../tabletop-types";

function StressTrack({
  stress,
  stressFace,
}: {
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
    <div className="tt-stress-row">
      <div
        className="tt-stress tt-stat-animate"
        aria-label={`压力 ${stress}/10${faceLabel ? ` · ${faceLabel}` : ""}`}
        data-asset-type="punchboard_token"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={stress}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={i < stress ? "tt-stress__seg tt-stress__seg--filled" : "tt-stress__seg"}
          />
        ))}
      </div>
      <span className="tt-stress-face muted" data-testid="tt-stress-face-indicator">
        {stressFace === "white" && "白"}
        {stressFace === "red" && "红"}
        {stressFace === null && "—"}
      </span>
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
  phase,
  phaseCaption,
  heroes,
  activeHeroId,
  dataSource = "mock",
  compact = false,
  onSelectHero,
}: {
  readonly phase: FlowPhaseId;
  readonly phaseCaption: string;
  readonly heroes: readonly TabletopHeroState[];
  readonly activeHeroId: string;
  readonly dataSource?: "mock" | "engine" | "setup";
  readonly compact?: boolean;
  readonly onSelectHero: (id: string) => void;
}) {
  const ordered = [...heroes].sort(
    (a, b) =>
      ["aggressive", "defensive", "ranged", "support"].indexOf(a.stance) -
      ["aggressive", "defensive", "ranged", "support"].indexOf(b.stance),
  );

  const showRoster =
    phase === "battle" ||
    phase === "dungeonExploration" ||
    phase === "hamlet" ||
    phase === "expeditionPrep" ||
    phase === "questReturn";

  return (
    <aside
      className="tt-party ov-frame"
      aria-label="队伍"
      data-testid="tabletop-party"
      data-source={dataSource}
    >
      {showRoster && <p className="ov-party-kicker">远征队 · PARTY</p>}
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
          const standee = lookupHeroStandeeArt(hero.hero);
          const active = hero.id === activeHeroId;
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
                hero.actedThisRound ? "tt-hero-row--acted" : "",
                hero.isCurrentActor ? "tt-hero-row--turn" : "",
                hero.dead ? "tt-hero-row--dead" : "",
              ].join(" ")}
              onClick={() => onSelectHero(hero.id)}
              data-testid={`tabletop-hero-row-${hero.id}`}
              aria-pressed={active}
              disabled={hero.dead && !compact}
            >
              <div className="tt-hero-row__art">
                {hero.heroStatId ? (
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
                <div className="tt-hero-row__title">
                  <span className="tt-hero-row__name">{hero.hero}</span>
                  {hero.form && (
                    <span className="muted">{hero.form === "beast" ? "兽形" : "人形"}</span>
                  )}
                  <span className="tt-hero-row__level">
                    {hero.heroLevel > 0
                      ? (["I", "II", "III"][hero.heroLevel - 1] ?? hero.heroLevel)
                      : "—"}
                  </span>
                  {(hero.quirkCount > 0 || hero.diseaseCount > 0) && (
                    <span className="tt-hero-row__badges muted">
                      {hero.quirkCount > 0 && `怪癖×${hero.quirkCount}`}
                      {hero.diseaseCount > 0 && ` 病×${hero.diseaseCount}`}
                    </span>
                  )}
                </div>
                <div
                  className="tt-hero-row__wounds tt-stat-animate"
                  data-asset-type="punchboard_token"
                >
                  {compact && !hero.lifeKnown ? "伤口 —" : woundsLabel}
                  {hero.dead && <span className="tt-hero-row__dead-tag">阵亡</span>}
                </div>
                {compact && (
                  <span className="tt-hero-row__stress">
                    压力 {hero.lifeKnown ? `${hero.stress}/10` : "—"}
                  </span>
                )}
                {hero.lifeKnown && hero.life > 0 && (
                  <div className="ov-hp" aria-hidden="true">
                    <span
                      className="ov-hp__fill"
                      style={{
                        width: `${Math.max(0, Math.min(100, ((hero.life - hero.wounds) / hero.life) * 100))}%`,
                      }}
                    />
                  </div>
                )}
                {compact && hero.lifeKnown && (
                  <div className="ov-pips" aria-hidden="true">
                    {Array.from({ length: 10 }, (_, idx) => (
                      <span
                        key={idx}
                        className={[
                          "ov-pips__seg",
                          idx < hero.stress
                            ? hero.stressFace === "red"
                              ? "ov-pips__seg--red"
                              : "ov-pips__seg--fill"
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    ))}
                  </div>
                )}
                {!compact && <StressTrack stress={hero.stress} stressFace={hero.stressFace} />}
                <div className="tt-hero-row__conditions">
                  {hero.statusStacks.length ? (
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
                          {compact ? formatStatusStack(s) : `${s.kind}/${s.remaining}t`}
                        </span>
                      );
                    })
                  ) : (
                    <span className="tt-hero-row__cond-empty muted">无状态</span>
                  )}
                </div>
                {!compact && <TrinketSlots hero={hero} />}
                <div className="tt-hero-row__meta">
                  <span>{stanceLabelZh(hero.stance)}</span>
                  {!compact && <span>席{hero.seat}</span>}
                  {(!compact || phase === "battle") && <span>区{hero.areaId}</span>}
                  {compact && hero.trinkets.length > 0 && <span>饰品×{hero.trinkets.length}</span>}
                  {hero.isCurrentActor && <span className="tt-hero-row__turn-tag">行动中</span>}
                </div>
              </div>
            </button>
          );
        })}
      {showRoster && <p className="ov-party-hint">数字键 1–4 查看英雄</p>}
    </aside>
  );
}
