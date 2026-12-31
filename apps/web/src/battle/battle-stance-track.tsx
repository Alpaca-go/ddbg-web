import type { GameState, SkillStance } from "@ddbg/engine";
import { battleData } from "virtual:battle-data";
import { BattleEntityCardThumb } from "../card-art/battle/battle-entity-card-thumb";
import { MonsterStanceBoard } from "../card-art/monster-stance-board";
import { listMonsterStanceSlots } from "../card-art/resolve-print-monster-stance-art";

const stances: SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

const statusLabels = {
  bleed: "流血",
  blight: "腐蚀",
  stun: "眩晕",
  buff: "增益",
  debuff: "减益",
  mark: "标记",
  guard: "守护",
  riposte: "反击",
  protection: "防护",
} as const;

type BattleEntity = NonNullable<GameState["battle"]>["entities"][number];

export function BattleStanceTrack({
  battle,
  entityName,
  actorId,
  compactSide,
  onSelectEntity,
}: {
  readonly battle: NonNullable<GameState["battle"]>;
  readonly entityName: (id: string) => string;
  readonly actorId?: string | undefined;
  readonly compactSide?: "hero" | "monster";
  readonly onSelectEntity?: ((side: "hero" | "monster", entityId: string) => void) | undefined;
}) {
  const stanceRows = listMonsterStanceSlots();

  if (compactSide) {
    const occupants = battle.entities.flatMap((entity) => {
      if (entity.side !== compactSide || entity.dead || !entity.stance) return [];
      const column = stanceRows.findIndex((row) => row.stance === entity.stance);
      if (column < 0) return [];
      const slots = Math.min(stanceRows.length - column, entity.stanceSlots === 2 ? 2 : 1);
      return [{ entity, column, slots }];
    });
    return (
      <section
        className="tt-battle-stances"
        aria-label={compactSide === "hero" ? "英雄站位" : "怪物站位"}
      >
        <h3>{compactSide === "hero" ? "英雄站位" : "怪物站位"}</h3>
        <div className="tt-battle-stances__slots">
          {stanceRows.map((slot, index) => (
            <h4 key={slot.stance} style={{ gridColumn: index + 1, gridRow: 1 }}>
              {slot.labelZh}
            </h4>
          ))}
          {stanceRows.map((slot, index) =>
            occupants.some(
              ({ column, slots }) => index >= column && index < column + slots,
            ) ? null : (
              <div
                key={slot.stance}
                className="tt-battle-stances__slot muted"
                style={{ gridColumn: index + 1, gridRow: 2 }}
              >
                空
              </div>
            ),
          )}
          {occupants.map(({ entity, column, slots }) => (
            <div
              key={entity.id}
              data-actor={actorId === entity.id}
              className="tt-battle-stances__slot"
              style={{ gridColumn: `${column + 1} / span ${slots}`, gridRow: 2 }}
            >
              <EntityChip
                entity={entity}
                entityName={entityName}
                isActor={actorId === entity.id}
                battle={battle}
                compact
              />
              {onSelectEntity && (
                <button
                  type="button"
                  className="tt-battle-stances__detail"
                  onClick={() => onSelectEntity(entity.side, entity.id)}
                >
                  <span className="sr-only">查看 {entityName(entity.id)} 详情</span>
                </button>
              )}
            </div>
          ))}
        </div>
        {compactSide === "hero" && battle.entities.some((entity) => entity.dead) && (
          <p className="muted">
            阵亡：
            {battle.entities
              .filter((entity) => entity.dead)
              .map((entity) => entityName(entity.id))
              .join("、")}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="stance-track" aria-label="站位轨道">
      <p className="muted stance-track-note">
        四格站位（进攻→支援）：背景为印刷 Monster Stance 整板 TrimBox PNG（
        <code>.cache/print-card-art</code>）；英雄立牌为 DH 冲压板 Rubine 刀线 bbox
        PNG，无本地图时占位，不回退 TTS <code>hero-token-*</code>。怪物头像为印刷
        PNG，缺图时占位（无 TTS 回退）。
      </p>
      <div className="stance-track-grid">
        {(["hero", "monster"] as const).map((side) => {
          const occupantCountByStance = Object.fromEntries(
            stances.map((stance) => [
              stance,
              battle.entities.filter((e) => e.side === side && !e.dead && e.stance === stance)
                .length,
            ]),
          ) as Record<SkillStance, number>;

          return (
            <div className={`stance-track-side stance-track-${side}`} key={side}>
              <h3>{side === "hero" ? "英雄站位" : "怪物站位"}</h3>
              <MonsterStanceBoard
                sideLabel={side === "hero" ? "英雄" : "怪物"}
                testIdPrefix={`stance-${side}`}
                slots={stanceRows}
                occupantCountByStance={occupantCountByStance}
                renderOccupants={(stance) => {
                  const occupants = battle.entities.filter(
                    (e) => e.side === side && !e.dead && e.stance === stance,
                  );
                  return (
                    <>
                      {occupants.length === 0 && <span className="stance-empty muted">空</span>}
                      {occupants.map((e) => (
                        <EntityChip
                          key={e.id}
                          entity={e}
                          entityName={entityName}
                          isActor={actorId === e.id}
                          battle={battle}
                        />
                      ))}
                    </>
                  );
                }}
              />
            </div>
          );
        })}
      </div>
      {battle.entities.some((e) => e.dead) && (
        <p className="muted">
          阵亡：
          {battle.entities
            .filter((e) => e.dead)
            .map((e) => entityName(e.id))
            .join("、")}
        </p>
      )}
    </section>
  );
}

function EntityChip({
  entity,
  entityName,
  isActor,
  battle,
  testId,
  compact = false,
}: {
  readonly entity: BattleEntity;
  readonly entityName: (id: string) => string;
  readonly isActor: boolean;
  readonly battle: NonNullable<GameState["battle"]>;
  readonly testId?: string;
  readonly compact?: boolean;
}) {
  const widthLabel =
    entity.side === "monster" && entity.stanceSlots && entity.stanceSlots > 1
      ? `占${entity.stanceSlots}格`
      : null;
  const name = entityName(entity.id);

  return (
    <div
      className={[
        "stance-entity-chip",
        entity.side,
        compact ? "stance-entity-chip--compact" : "",
      ].join(" ")}
      data-testid={testId ?? `entity-${entity.id}`}
    >
      <BattleEntityCardThumb entity={entity} label={name} testId={`entity-thumb-${entity.id}`} />
      <div className="stance-entity-text">
        <strong>
          {name}
          {isActor ? " ← 当前" : ""}
          {widthLabel ? ` · ${widthLabel}` : ""}
        </strong>
        <p>
          区域 {entity.areaId} · 伤口 {entity.wounds}/{entity.life}
          {!compact && (
            <>
              {" "}
              · Dodge {entity.dodge}
              {entity.side === "hero"
                ? ` · 压力 ${entity.stress}/10${entity.wounds === entity.life ? " · 死门" : ""}`
                : ""}
            </>
          )}
        </p>
        {!compact && !!entity.statusStacks?.length && (
          <p className="muted">
            状态：
            {entity.statusStacks
              .map(
                (stack) =>
                  `${statusLabels[stack.kind]}${stack.amount === undefined ? "" : ` ${stack.amount}`} / ${stack.remaining} 回合`,
              )
              .join("；")}
          </p>
        )}
        {!compact && entity.side === "hero" && !!(entity.diseaseId || entity.quirkIds?.length) && (
          <p className="muted" data-testid={`conditions-${entity.id}`}>
            疾病：
            {battle.conditions?.diseases.find((c) => c.id === entity.diseaseId)?.name ?? "无"} ·
            怪癖：
            {entity.quirkIds
              ?.map((id) => battle.conditions?.quirks.find((q) => q.id === id)?.name ?? id)
              .join("、") || "无"}
          </p>
        )}
        {!compact && entity.resolveCardId && (
          <p className="muted">
            意志卡：
            {battleData.resolveCards.find((card) => card.id === entity.resolveCardId)?.name ??
              entity.resolveCardId}{" "}
            · 压力红面
          </p>
        )}
      </div>
    </div>
  );
}
