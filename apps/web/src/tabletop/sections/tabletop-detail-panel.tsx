import { QuirkAdvice } from "../../shared/condition-advice";
import { HeroSheet } from "../hero/hero-sheet";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  hamletUpgradeCost,
  isAbsoluteNothingnessMonsterCardId,
  recoveryBuildingLevel,
  upgradableBuildings,
  type GameState,
  type Command,
  readHeroProfile,
  readActiveStygianRoom,
} from "@ddbg/engine";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";
import { MonsterCardFace } from "../../card-art/monster-card-face";
import {
  cachedPrintExplorationUrl,
  lookupRoomCardArt,
} from "../../card-art/resolve-exploration-art";
import {
  cachedPrintHamletBuildingTileUrl,
  lookupHamletBuildingTileArt,
} from "../../card-art/resolve-print-hamlet-building-tile-art";
import {
  cachedPrintHeroStatUrl,
  lookupPrintHeroStatFace,
} from "../../card-art/resolve-print-hero-stat-art";
import {
  cachedPrintMonsterUrl,
  lookupPrintMonsterFace,
} from "../../card-art/resolve-print-monster-art";
import { cachedPrintQuestUrl, lookupPrintQuestFace } from "../../card-art/resolve-print-quest-art";
import {
  cachedPrintTrinketUrl,
  lookupPrintTrinketFace,
} from "../../card-art/resolve-print-trinket-art";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import {
  lookupDiseaseRule,
  lookupQuestRule,
  lookupQuirkRule,
  lookupResolveCardRule,
  lookupRoomRule,
  lookupTrinketHalfRule,
} from "../../shared/card-rule-catalog";
import {
  SemanticIconBadge,
  SemanticSegmentsLines,
  SemanticTextLines,
} from "../../shared/semantic-icon-badge";
import { HAMLET_BUILDING_MARKERS } from "../hamlet-building-markers";
import { TabletopRasterImage } from "../tabletop-raster-image";
import { stanceLabelZh } from "../tabletop-stance-label";
import type { TabletopDetailTargetKind } from "../tabletop-detail-types";
import {
  TabletopStatusList,
  woundsLine,
  atDeathsDoor,
  deathsDoorHint,
} from "../tabletop-detail-status";
import type { TabletopHeroState, TabletopMonsterState, TabletopQuestMeta } from "../tabletop-types";

const LOCATION_ZH: Readonly<Record<string, string>> = {
  ruins: "遗迹",
  darkestDungeon: "最暗地牢",
  weald: "荒野",
  cove: "海湾",
  warrens: "Warrens",
};

const BUILDING_SUMMARY_ZH: Readonly<Record<string, string>> = {
  abbey: "移除怪癖。升级后可获得正面怪癖，III 级可减压。",
  tavern: "为英雄减压，III 级还可治疗伤口或移除疾病。",
  sanitarium: "治疗伤口或移除疾病。移除正面或负面怪癖请前往修道院。",
  guild: "永久升级英雄或技能，一次访问最多两项。",
  stagecoach: "升级时增加等待英雄代币。查看可用替补与累计经验。",
  blacksmith: "临时强化已装备技能，下次任务结束后归还原卡。",
  nomadWagon: "购买饰品卡（升级提升饰品等级与供应）",
  survivalist: "购买下次任务的奖励补给骰。",
  graveyard: "为下次任务取得美德。此后压力升至 10 会死亡。",
};

function buildingLabel(buildingId: string): string {
  return HAMLET_BUILDING_MARKERS.find((m) => m.id === buildingId)?.label ?? buildingId;
}

type UpgradableBuildingId = (typeof upgradableBuildings)[number];

function isUpgradableBuilding(id: string): id is UpgradableBuildingId {
  return (upgradableBuildings as readonly string[]).includes(id);
}

function romanLevel(level: number): string {
  return level === 1 ? "I" : level === 2 ? "II" : level === 3 ? "III" : String(level);
}

function HeroDetail({
  game,
  send,
  hero,
  onInspect,
}: {
  game: GameState | null | undefined;
  send: ((c: Command) => void) | undefined;
  readonly hero: TabletopHeroState;
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  const quirkIds = hero.quirkIds ?? [];
  const disease = hero.diseaseId ? lookupDiseaseRule(hero.diseaseId) : undefined;
  const resolveCard = hero.resolveCardId ? lookupResolveCardRule(hero.resolveCardId) : undefined;
  const attrParts: string[] = [];
  if (hero.dodge !== undefined) attrParts.push(`闪避 ${hero.dodge}`);
  if (hero.speed !== undefined) attrParts.push(`速度 ${hero.speed}`);
  const heroArtEntry = hero.heroStatId ? lookupPrintHeroStatFace(hero.heroStatId) : undefined;
  const heroArtUrl = heroArtEntry ? cachedPrintHeroStatUrl(heroArtEntry) : undefined;
  const heroNotes: string[] = [
    hero.lifeKnown
      ? `${woundsLine(hero.wounds, hero.life, true)} · 压力 ${hero.stress}/10`
      : "伤口 — · 压力 —",
    hero.inCauldron
      ? "锅内"
      : `姿态 ${stanceLabelZh(hero.stance)} · 区 ${hero.areaId}${attrParts.length ? ` · ${attrParts.join(" · ")}` : ""}`,
  ];
  if (atDeathsDoor(hero)) heroNotes.push(deathsDoorHint);
  if (resolveCard) heroNotes.push(`意志状态：${resolveCard.name}`);
  if (disease) heroNotes.push(`疾病：${disease.name}`);

  const statFace = (
    <div className="tt-detail__card-slot" data-asset-type="hero_stat">
      <button
        type="button"
        className="tt-detail__zoom-btn"
        aria-label={`放大查看 ${hero.hero} 英雄卡`}
        data-testid={`inspect-hero-stat-${hero.id}`}
        onClick={() =>
          onInspect({
            title: `${hero.hero} 英雄卡`,
            subtitle: hero.inCauldron
              ? "锅内"
              : `区 ${hero.areaId} · ${stanceLabelZh(hero.stance)}`,
            imageUrl: heroArtUrl,
            imageAlt: `${hero.hero} 英雄卡`,
            extraNotes: heroNotes,
          })
        }
      >
        <HeroStatCardFace
          {...(hero.heroStatId ? { heroStatId: hero.heroStatId } : {})}
          label={`${hero.hero} 英雄卡`}
          className="tt-detail__hero-stat"
          testId={`hero-stat-face-${hero.id}`}
        />
        <span className="tt-detail__zoom-hint" aria-hidden="true">
          点击放大
        </span>
      </button>
    </div>
  );
  const resolve = (
    <>
      {" "}
      {resolveCard && (
        <>
          <h4 className="tt-detail__section">
            {resolveCard.role === "virtue"
              ? "美德（Virtue）"
              : resolveCard.role === "affliction"
                ? "折磨（Affliction）"
                : "意志状态"}
          </h4>
          <div className="tt-rule-box" data-testid="tabletop-detail-hero-resolve">
            <p className="tt-rule-box__title">{resolveCard.name}</p>
            <SemanticSegmentsLines lines={resolveCard.effectLines} />
          </div>
        </>
      )}
    </>
  );
  const trinkets = (
    <>
      {" "}
      <h4 className="tt-detail__section">
        饰品 {hero.trinkets.length}/{hero.trinketSlotCount}
      </h4>
      {hero.trinkets.length > 0 ? (
        <div className="tt-detail__trinket-list" data-testid="tabletop-detail-hero-trinkets">
          {hero.trinkets.map((trinket) => {
            const info = lookupTrinketHalfRule(trinket.cardId, trinket.face);
            const face = trinket.face === "inverted" ? "back" : "front";
            const artEntry = lookupPrintTrinketFace(trinket.cardId, face);
            const artUrl = artEntry ? cachedPrintTrinketUrl(artEntry.faceEntry) : undefined;
            return (
              <div key={`${trinket.cardId}-${trinket.face}`} className="tt-rule-box">
                <button
                  type="button"
                  className="tt-detail__zoom-btn"
                  aria-label={`放大查看饰品 ${info?.name ?? trinket.cardId}`}
                  onClick={() =>
                    onInspect({
                      title: info?.name ?? trinket.cardId,
                      subtitle: info
                        ? `饰品 · 等级 ${info.level}（${trinket.face === "inverted" ? "倒置面" : "正面"}）`
                        : trinket.face === "inverted"
                          ? "倒置面"
                          : "正面",
                      imageUrl: artUrl,
                      segmentLines: info?.effectLines,
                    })
                  }
                >
                  <CoreboxPrintCardFace
                    deck="trinket"
                    cardId={trinket.cardId}
                    face={face}
                    size="sm"
                  />
                  <span className="tt-detail__zoom-hint" aria-hidden="true">
                    放大
                  </span>
                </button>
                {info && (
                  <div className="tt-rule-box__meta">
                    <p className="tt-rule-box__title">
                      {info.name} · 等级 {info.level}（
                      {trinket.face === "inverted" ? "倒置面" : "正面"}）
                    </p>
                    <SemanticSegmentsLines lines={info.effectLines} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="tt-detail__muted muted">未装备饰品</p>
      )}
    </>
  );
  const traits = (
    <>
      {" "}
      {(quirkIds.length > 0 || hero.quirkCount > 0) && (
        <>
          {quirkIds.filter((id) => lookupQuirkRule(id)?.polarity === "negative").length === 3 && (
            <strong className="estate-risk">
              已有三张负面怪癖，再获得一张负面怪癖会发疯阵亡。
            </strong>
          )}
          <h4 className="tt-detail__section">怪癖（{quirkIds.length || hero.quirkCount}）</h4>
          {quirkIds.length > 0 ? (
            <div className="tt-detail__rule-list" data-testid="tabletop-detail-hero-quirks">
              {quirkIds.map((id) => {
                const quirk = lookupQuirkRule(id);
                if (!quirk) {
                  return (
                    <div key={id} className="tt-rule-box">
                      <p className="tt-rule-box__title">{id}</p>
                    </div>
                  );
                }
                const polarityTag =
                  quirk.polarity === "positive"
                    ? "正面"
                    : quirk.polarity === "negative"
                      ? "负面"
                      : "怪癖";
                return (
                  <div key={id} className="tt-rule-box">
                    <p className="tt-rule-box__title">
                      <span
                        className={`sem-badge sem-badge--${quirk.polarity === "positive" ? "gold" : "violet"}`}
                      >
                        {polarityTag}
                      </span>{" "}
                      {quirk.name}
                    </p>
                    <QuirkAdvice id={id} level={hero.heroLevel} />
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="tt-detail__muted muted">已持有 {hero.quirkCount} 项怪癖</p>
          )}
        </>
      )}
      {(disease || hero.diseaseCount > 0) && (
        <>
          <h4 className="tt-detail__section">疾病</h4>
          {disease ? (
            <div className="tt-rule-box" data-testid="tabletop-detail-hero-disease">
              <p className="tt-rule-box__title">
                <SemanticIconBadge iconKey="disease" bracketed={false} /> {disease.name}
              </p>
              {disease.name === "Vertigo" ? (
                <p>被强制位移（Shuffle）后，自身基础压力 +2。</p>
              ) : (
                <SemanticSegmentsLines lines={disease.effectLines} />
              )}
            </div>
          ) : (
            <p className="tt-detail__muted muted">已感染 {hero.diseaseCount} 项疾病</p>
          )}
        </>
      )}
    </>
  );
  const profile = game && readHeroProfile(game, hero.id);
  if (game && profile)
    return (
      <HeroSheet
        hero={hero}
        profile={profile}
        game={game}
        send={send}
        statFace={statFace}
        resolve={resolve}
        trinkets={trinkets}
        traits={traits}
        inspect={onInspect}
      />
    );
  return (
    <div className="tt-detail__body" data-testid="tabletop-detail-hero">
      {statFace}
      <p className="tt-detail__stat" data-testid="tabletop-detail-wounds">
        {hero.lifeKnown
          ? `${woundsLine(hero.wounds, hero.life, true)} · 压力 ${hero.stress}/10`
          : "伤口 — · 压力 —"}
      </p>
      {atDeathsDoor(hero) && <p className="death-warning">{deathsDoorHint}</p>}
      <p className="tt-detail__stat">
        姿态 {stanceLabelZh(hero.stance)} · 区 {hero.areaId}
        {attrParts.length ? ` · ${attrParts.join(" · ")}` : ""}
        {hero.dead ? " · 阵亡" : ""}
      </p>
      <h4 className="tt-detail__section">当前状态</h4>
      <TabletopStatusList
        stacks={hero.statusStacks}
        entityId={hero.id}
        testId="tabletop-detail-hero-status"
      />

      {resolve}
      {trinkets}
      {traits}
    </div>
  );
}

function MonsterDetail({
  monster,
  entityName,
  onInspect,
}: {
  readonly monster: TabletopMonsterState;
  readonly entityName: (id: string) => string;
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  if (isAbsoluteNothingnessMonsterCardId(monster.monsterCardId)) {
    return (
      <div className="tt-detail__body" data-testid="tabletop-detail-monster">
        <h4 className="tt-detail__section">{monster.name}</h4>
        <p className="tt-detail__stat">区域 {monster.areaId} · 占 1 格</p>
        <p className="tt-rule-box">这枚棋子不能被选为技能目标。它没有先攻，也不执行怪物行动。</p>
      </div>
    );
  }
  const prepared = monster.preparedSkill;
  const attrParts: string[] = [];
  if (monster.dodge !== undefined) attrParts.push(`闪避 ${monster.dodge}`);
  if (monster.speed !== undefined) attrParts.push(`速度 ${monster.speed}`);
  if (monster.innateProtection) attrParts.push("天生防护");
  const resistances = monster.resistances ?? [];
  const immunities = monster.immunities ?? [];
  const monsterArtEntry = lookupPrintMonsterFace(monster.monsterCardId);
  const monsterArtUrl = monsterArtEntry ? cachedPrintMonsterUrl(monsterArtEntry) : undefined;
  const monsterNotes: string[] = [
    `${woundsLine(monster.wounds, monster.life, monster.lifeKnown)}${attrParts.length ? ` · ${attrParts.join(" · ")}` : ""}`,
  ];
  if (prepared) {
    monsterNotes.push(
      `本回合选招：技能位 ${prepared.skillSlot} ${prepared.skillName} → 目标 ${entityName(prepared.targetId)}`,
    );
  }

  return (
    <div className="tt-detail__body" data-testid="tabletop-detail-monster">
      <div className="tt-detail__card-slot" data-asset-type="monster_medium">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看怪物卡 ${monster.name}`}
          data-testid={`inspect-monster-${monster.id}`}
          onClick={() =>
            onInspect({
              title: monster.name,
              subtitle: monster.stance
                ? `姿态 ${stanceLabelZh(monster.stance)} · 区 ${monster.areaId}`
                : `区 ${monster.areaId}`,
              imageUrl: monsterArtUrl,
              imageAlt: monster.name,
              segmentLines: prepared?.lines,
              extraNotes: monsterNotes,
            })
          }
        >
          <MonsterCardFace monsterCardId={monster.monsterCardId} label={monster.name} size="md" />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
      </div>
      <p className="tt-detail__stat" data-testid="tabletop-detail-wounds">
        {woundsLine(monster.wounds, monster.life, monster.lifeKnown)}
        {attrParts.length ? ` · ${attrParts.join(" · ")}` : ""}
      </p>
      {monster.stance && (
        <p className="tt-detail__stat">
          姿态 {stanceLabelZh(monster.stance)} · 区 {monster.areaId}
        </p>
      )}
      {(resistances.length > 0 || immunities.length > 0) && (
        <div className="tt-detail__defences" data-testid="tabletop-detail-monster-defences">
          {resistances.length > 0 && (
            <p className="tt-detail__stat">
              抗性：
              {resistances.map((key) => (
                <SemanticIconBadge
                  key={key}
                  iconKey={key}
                  bracketed={false}
                  extraHint="抗性：持续状态回合数 -1（最低 1t）；位移抗性减免位移"
                />
              ))}
            </p>
          )}
          {immunities.length > 0 && (
            <p className="tt-detail__stat">
              免疫：
              {immunities.map((key) => (
                <SemanticIconBadge
                  key={key}
                  iconKey={key}
                  bracketed={false}
                  extraHint="免疫：完全不受该状态或位移影响"
                />
              ))}
            </p>
          )}
        </div>
      )}
      <h4 className="tt-detail__section">当前状态 / 修正</h4>
      <TabletopStatusList
        stacks={monster.statusStacks}
        entityId={monster.id}
        testId="tabletop-detail-monster-status"
      />
      <h4 className="tt-detail__section">本回合选招（只读）</h4>
      {prepared ? (
        <div
          className="tt-detail__ai-skill tt-rule-box"
          data-testid="tabletop-detail-monster-skill"
        >
          <p className="tt-rule-box__title">
            技能位 {prepared.skillSlot}：{prepared.skillName}
          </p>
          <p>
            {prepared.selectionRoll === null
              ? "固定技能（不掷选招骰）"
              : `选招 d10=${prepared.selectionRoll}`}
          </p>
          <p>
            {prepared.targetPriority ? `卡面目标优先级：${prepared.targetPriority} · ` : ""}
            目标：{entityName(prepared.targetId)}
          </p>
          {prepared.printedLabels && prepared.printedLabels.length > 0 && (
            <p className="tt-detail__stat">
              {prepared.printedLabels
                .filter((l) => l.value !== null)
                .map((l) => `${l.label} ${l.value}`)
                .join(" · ")}
            </p>
          )}
          {prepared.lines && prepared.lines.length > 0 && (
            <SemanticSegmentsLines lines={prepared.lines} />
          )}
        </div>
      ) : (
        <p className="muted">本回合尚未确定招式</p>
      )}
    </div>
  );
}

function RoomDetail({
  roomCardId,
  engineGame,
  onInspect,
}: {
  readonly roomCardId: string;
  readonly engineGame?: GameState | null | undefined;
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  // 选中对象沿用地图房间的身份，图像和规则文字只看本局实际启用的面。
  const d = engineGame?.dungeon;
  const shown =
    d?.roomCards?.active?.cardId === roomCardId
      ? (readActiveStygianRoom(d)?.id ?? roomCardId)
      : roomCardId;
  const entry = lookupRoomCardArt(shown);
  const src = entry ? cachedPrintExplorationUrl(entry) : undefined;
  const info = lookupRoomRule(shown);
  const caption = info?.name ?? entry?.name ?? "房间卡";
  const locationText = info ? (LOCATION_ZH[info.location] ?? info.location) : undefined;
  const kindTag = info
    ? info.isBoss
      ? "Boss 房"
      : info.isStygian
        ? "Stygian 替换房"
        : "普通房"
    : undefined;
  const battleAreas = engineGame?.battle?.areas ?? [];
  const highGroundIds = battleAreas.filter((a) => a.elevation === "high").map((a) => a.id);

  return (
    <div className="tt-detail__body" data-testid="tabletop-detail-room">
      <div className="tt-detail__card-slot" data-asset-type="room">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看房间卡 ${caption}`}
          data-testid={`inspect-room-${roomCardId}`}
          onClick={() =>
            onInspect({
              title: info ? `${info.number}—${caption}` : caption,
              subtitle: [locationText, kindTag].filter(Boolean).join(" · ") || undefined,
              imageUrl: src,
              imageAlt: caption,
              summaryZh: info?.summaryZh,
              textLines: info?.ruleLines,
            })
          }
        >
          <TabletopRasterImage
            {...(src ? { src } : {})}
            label={caption}
            placeholderLabel={caption}
            assetType="room"
            className="tt-detail__room-img"
            testId={`tabletop-detail-room-img-${roomCardId}`}
          />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
      </div>
      <p className="tt-detail__stat">
        {info ? `${info.number}—${caption}` : caption}
        {locationText ? ` · ${locationText}` : ""}
        {kindTag ? ` · ${kindTag}` : ""}
      </p>
      {info?.summaryZh && (
        <div className="tt-rule-box" data-testid="tabletop-detail-room-summary">
          <p className="tt-rule-box__title">中文规则要点</p>
          <p className="tt-rule-box__text">{info.summaryZh}</p>
        </div>
      )}
      {info && info.ruleLines.length > 0 ? (
        <div className="tt-rule-box" data-testid="tabletop-detail-room-rules">
          <p className="tt-rule-box__title">卡面规则正文</p>
          <SemanticTextLines lines={info.ruleLines} />
        </div>
      ) : (
        <p className="tt-detail__muted muted">本房间卡面无额外特殊文字规则</p>
      )}
      {battleAreas.length > 0 && (
        <p className="tt-detail__stat muted" data-testid="tabletop-detail-room-geometry">
          当前战斗板块：{battleAreas.length} 个区域
          {highGroundIds.length > 0 ? ` · 高地 ${highGroundIds.join("/")}` : ""}
        </p>
      )}
    </div>
  );
}

function BuildingDetail({
  buildingId,
  engineGame,
  onInspect,
}: {
  readonly buildingId: string;
  readonly engineGame?: GameState | null | undefined;
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  const dungeon = engineGame?.dungeon;
  const upgradable = isUpgradableBuilding(buildingId);
  const level = dungeon && upgradable ? recoveryBuildingLevel(dungeon, buildingId) : 1;
  const tile = lookupHamletBuildingTileArt(buildingId, level === 3 ? 3 : 2);
  const src = tile ? cachedPrintHamletBuildingTileUrl(tile) : undefined;
  const label = buildingLabel(buildingId);
  const hamlet = dungeon?.hamlet;
  const caretakerHere = hamlet?.caretaker === buildingId;
  const blocked = Boolean(hamlet?.blockedBuildings?.includes(buildingId));
  const visitedToday = Boolean(hamlet?.visitedBuildings?.includes(buildingId));
  const woundsOnBuilding = hamlet?.buildingWounds?.[buildingId] ?? 0;
  const upgradeCost = upgradable && level < 3 ? hamletUpgradeCost(buildingId, dungeon) : null;

  return (
    <div className="tt-detail__body" data-testid="tabletop-detail-building">
      <div className="tt-detail__card-slot" data-asset-type="hamlet_building">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看 ${label} 建筑板块`}
          data-testid={`inspect-building-${buildingId}`}
          onClick={() =>
            onInspect({
              title: `${label} 建筑板块`,
              subtitle: upgradable ? `等级 ${romanLevel(level)}` : "固定建筑",
              imageUrl: src,
              imageAlt: `${label} 建筑板块`,
              summaryZh: BUILDING_SUMMARY_ZH[buildingId] ?? "村庄设施",
            })
          }
        >
          <TabletopRasterImage
            {...(src ? { src } : {})}
            label={`${label} 建筑板块`}
            placeholderLabel={`${label} 建筑板块`}
            assetType="hamlet_building"
            className="tt-detail__building-tile"
            testId={`tabletop-detail-building-${buildingId}`}
          />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
      </div>
      <h4 className="tt-detail__section">
        {label} · {upgradable ? `等级 ${romanLevel(level)}` : "固定建筑"}
      </h4>
      <div className="tt-rule-box">
        <p className="tt-rule-box__text">{BUILDING_SUMMARY_ZH[buildingId] ?? "村庄设施"}</p>
      </div>
      <ul className="tt-detail__service-list" data-testid="tabletop-detail-building-info">
        <li>
          今日占用：
          {caretakerHere
            ? "看守人占用（今日不可访问）"
            : blocked
              ? "已封锁（不可访问）"
              : visitedToday
                ? "今日已访问"
                : "可访问"}
        </li>
        {woundsOnBuilding > 0 && <li>建筑伤口标记：{woundsOnBuilding}（进入时转移至英雄）</li>}
        <li>
          升级费用：
          {!upgradable
            ? "无需升级"
            : level >= 3
              ? "已满级（III 级）"
              : `升至 ${romanLevel(level + 1)} 级需 ${upgradeCost} 金币`}
        </li>
      </ul>
    </div>
  );
}

function QuestDetail({
  questCardId,
  quest,
  onInspect,
}: {
  readonly questCardId: string;
  readonly quest: TabletopQuestMeta;
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  const info = lookupQuestRule(questCardId);
  const questArtEntry = lookupPrintQuestFace(questCardId, "front");
  const questArtUrl = questArtEntry ? cachedPrintQuestUrl(questArtEntry.faceEntry) : undefined;
  const questNotes: string[] = [];
  if (info && info.restPoints !== null) {
    questNotes.push(`休息点 / 柴火：${info.restPoints > 0 ? info.restPoints : "无"}`);
  }
  if (info?.xpLine) questNotes.push(`XP 条件：${info.xpLine}`);

  return (
    <div className="tt-detail__body" data-testid="tabletop-detail-quest">
      <div className="tt-detail__card-slot" data-asset-type="quest">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看任务卡 ${quest.questLabel}`}
          data-testid={`inspect-quest-${questCardId}`}
          onClick={() =>
            onInspect({
              title: quest.questLabel,
              subtitle: `${quest.locationLabel} · ${quest.dungeonLevel} · XP ${quest.xpProgress}`,
              imageUrl: questArtUrl,
              imageAlt: quest.questLabel,
              textLines: info?.specialRuleLines,
              extraNotes: questNotes.length > 0 ? questNotes : undefined,
            })
          }
        >
          <CoreboxPrintCardFace
            deck="quest"
            cardId={questCardId}
            label={quest.questLabel}
            size="md"
          />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
      </div>
      <p className="tt-detail__stat">{quest.questLabel}</p>
      <p className="tt-detail__stat">
        {quest.locationLabel} · {quest.dungeonLevel} · XP {quest.xpProgress}
      </p>
      <p className="tt-detail__stat" data-testid="tabletop-detail-quest-rest">
        {info && info.restPoints !== null
          ? `休息点 / 柴火：${info.restPoints > 0 ? info.restPoints : "无"}`
          : "通用 Boss 出征"}
        {quest.roomTotal > 0 ? ` · 已清理 ${quest.roomsCleared}/${quest.roomTotal}` : ""}
      </p>
      {info && info.distribution.length > 0 && (
        <div className="tt-rule-box" data-testid="tabletop-detail-quest-distribution">
          <p className="tt-rule-box__title">房间构成</p>
          <div className="tt-detail__badge-row">
            {info.distribution.map((item) => (
              <SemanticIconBadge
                key={item.kind}
                iconKey={item.iconKey}
                bracketed={false}
                suffix={` ×${item.count}`}
              />
            ))}
          </div>
        </div>
      )}
      {info?.xpLine && (
        <p className="tt-detail__stat" data-testid="tabletop-detail-quest-xp">
          XP 条件：{info.xpLine}
        </p>
      )}
      {info && info.specialRuleLines.length > 0 && (
        <div className="tt-rule-box" data-testid="tabletop-detail-quest-special">
          <p className="tt-rule-box__title">任务特殊规则</p>
          <SemanticTextLines lines={info.specialRuleLines} />
        </div>
      )}
    </div>
  );
}

export function TabletopDetailPanel({
  collapsible = false,
  onClose,
  detailCaption,
  kind,
  targetId,
  quest,
  heroes,
  monsters,
  entityName,
  engineGame,
  onCommand,
}: {
  readonly onCommand?: ((c: Command) => void) | undefined;
  readonly collapsible?: boolean;
  readonly onClose?: () => void;
  readonly detailCaption: string;
  readonly kind: TabletopDetailTargetKind;
  readonly targetId: string | null;
  readonly quest: TabletopQuestMeta;
  readonly heroes: readonly TabletopHeroState[];
  readonly monsters: readonly TabletopMonsterState[];
  readonly entityName: (id: string) => string;
  readonly engineGame?: GameState | null | undefined;
}) {
  const [inspectPayload, setInspectPayload] = useState<CardInspectPayload | null>(null);
  const closeInspect = useCallback(() => setInspectPayload(null), []);
  const [reading, setReading] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!collapsible || !targetId) return;
    if (scroll.current) scroll.current.scrollTop = 0;
    closeButton.current?.focus({ preventScroll: true });
  }, [collapsible, kind, targetId]);

  const hero = kind === "hero" && targetId ? heroes.find((h) => h.id === targetId) : undefined;
  const monster =
    kind === "monster" && targetId ? monsters.find((m) => m.id === targetId) : undefined;

  const showObject =
    Boolean(hero && !hero.isEmpty) ||
    Boolean(monster) ||
    (kind === "room" && targetId) ||
    (kind === "building" && targetId) ||
    (kind === "quest" && targetId);

  if (collapsible && !showObject) return null;

  return (
    <aside
      className="tt-detail tt-phase-surface"
      data-hero-open={!!(hero && engineGame?.dungeon)}
      data-reading={!!(hero && engineGame?.battle && reading)}
      aria-label="选中目标详情"
      data-testid="tabletop-detail"
    >
      <div className="tt-detail__header">
        <h3 className="tt-detail__title">{hero && engineGame?.dungeon ? "英雄详情" : "详情"}</h3>
        {collapsible && hero && engineGame?.battle && engineGame.dungeon && (
          <button
            type="button"
            className="sheet-expand"
            aria-expanded={reading}
            onClick={() => {
              setReading(!reading);
              scroll.current?.scrollTo({ top: 0 });
            }}
          >
            {reading ? "收起档案" : "展开档案"}
          </button>
        )}
        {onClose && (
          <button ref={closeButton} type="button" onClick={onClose} aria-label="关闭详情">
            关闭
          </button>
        )}
      </div>
      <div className="tt-detail__scroll" ref={scroll}>
        {!showObject && (
          <p className="tt-detail__hint muted" data-testid="tabletop-detail-phase-hint">
            {detailCaption}
          </p>
        )}
        {hero && !hero.isEmpty && (
          <HeroDetail
            key={hero.id}
            hero={hero}
            game={engineGame}
            send={onCommand}
            onInspect={setInspectPayload}
          />
        )}
        {monster && (
          <MonsterDetail monster={monster} entityName={entityName} onInspect={setInspectPayload} />
        )}
        {kind === "room" && targetId && (
          <RoomDetail roomCardId={targetId} engineGame={engineGame} onInspect={setInspectPayload} />
        )}
        {kind === "building" && targetId && (
          <BuildingDetail
            buildingId={targetId}
            engineGame={engineGame}
            onInspect={setInspectPayload}
          />
        )}
        {kind === "quest" && targetId && (
          <QuestDetail questCardId={targetId} quest={quest} onInspect={setInspectPayload} />
        )}
      </div>
      <CardInspectModal payload={inspectPayload} onClose={closeInspect} />
    </aside>
  );
}
