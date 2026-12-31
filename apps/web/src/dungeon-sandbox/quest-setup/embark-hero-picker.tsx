import { useRef, useState } from "react";
import { HeroFigure } from "../../card-art/campaign-art";
import { art } from "../../card-art/private-art";
import { formalPartySlot, formalHeroLevel1Skills, stanceFit, stanceLabels } from "./formal-party";
import type { FormalHeroName } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { menuArrowUrl } from "../../card-art/resolve-assets-plus-art";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";
import { heroTitles } from "../../shared/hero-name";

const FORMAL_HERO_NAMES = roster.heroes.map((hero) => hero.name);

function seatHoldingHero(
  partyNames: readonly FormalHeroName[],
  hero: FormalHeroName,
  seatIndex: number,
): number | null {
  for (let i = 0; i < partyNames.length; i++) {
    if (i !== seatIndex && partyNames[i] === hero) return i + 1;
  }
  return null;
}

export function cycleEmbarkHero(
  heroName: FormalHeroName,
  direction: -1 | 1,
  partyNames: readonly FormalHeroName[],
  seatIndex: number,
): FormalHeroName {
  const names = FORMAL_HERO_NAMES;
  let i = names.indexOf(heroName);
  for (let step = 0; step < names.length; step++) {
    i = (i + direction + names.length) % names.length;
    const candidate = names[i]!;
    if (seatHoldingHero(partyNames, candidate, seatIndex) === null) return candidate;
  }
  return heroName;
}

type EmbarkHeroSeatProps = {
  readonly seatIndex: number;
  readonly heroName: FormalHeroName;
  readonly stance: keyof typeof stanceLabels;
  readonly selectedSkills: readonly string[];
  readonly partyNames: readonly FormalHeroName[];
  readonly heroLocked: boolean;
  readonly slots?: readonly { skillIds: readonly string[] }[];
  readonly lockedSeats?: readonly boolean[];
  readonly onSelect: (name: FormalHeroName) => void;
};

export function EmbarkHeroToken({
  seatIndex,
  heroName,
  stance,
  selectedSkills,
  partyNames,
  heroLocked,
  slots,
  lockedSeats,
  onSelect,
}: EmbarkHeroSeatProps) {
  const seatLabel = `席位 ${seatIndex + 1} 英雄`;
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [missingArrow, setMissingArrow] = useState(false);
  const [candidate, setCandidate] = useState(heroName);
  const occupied = seatHoldingHero(partyNames, candidate, seatIndex);
  const compare = (hero: FormalHeroName, ids: readonly string[]) =>
    formalHeroLevel1Skills(hero)
      .filter((s) => ids.includes(s.id))
      .map((s) => (
        <div key={s.id} style={{ opacity: s.stances.includes(stance) ? 1 : 0.76 }}>
          <span>{s.name}</span>{" "}
          <span>
            {s.stances.includes(stance)
              ? [
                  s.reach,
                  s.healing
                    ? s.healing.self
                      ? "自疗"
                      : "治疗 " + s.healing.targets + " 人"
                    : s.targets?.monster
                      ? "敌方 " + s.targets.monster
                      : s.targets?.hero
                        ? "我方 " + s.targets.hero
                        : "自身",
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "需换位"}
          </span>
        </div>
      ));
  const current = stanceFit(heroName, selectedSkills, stance);
  const proposedSkills =
    occupied && slots
      ? slots[occupied - 1]!.skillIds
      : formalPartySlot(candidate, seatIndex).skillIds;
  const proposed = stanceFit(candidate, proposedSkills, stance);
  const newReach = [
    ...new Set(
      proposed.picked
        .filter(
          (s) =>
            s.stances.includes(stance) &&
            s.reach &&
            !current.picked.some((old) => old.stances.includes(stance) && old.reach === s.reach),
        )
        .map((s) => s.reach),
    ),
  ];
  const swapLocked = !!occupied && (!slots || lockedSeats?.[occupied - 1]);
  return (
    <div role="group" aria-label={seatLabel} className="embark-seat-hero">
      <button
        type="button"
        className="hero-window"
        aria-label={`查看或更换${heroTitles[heroName]}`}
        aria-haspopup="dialog"
        onClick={() => {
          setCandidate(heroName);
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        <HeroFigure name={heroName} />
        <span>英雄图鉴</span>
      </button>
      <div className="embark-hero-cycle">
        {([-1, 1] as const).map((direction) => {
          const prev = direction === -1;
          return (
            <button
              key={direction}
              type="button"
              className="embark-hero-cycle__btn"
              aria-label={`${seatLabel} · ${prev ? "上一名" : "下一名"}`}
              data-testid={`embark-hero-${prev ? "prev" : "next"}-${seatIndex}`}
              disabled={heroLocked}
              onClick={() => onSelect(cycleEmbarkHero(heroName, direction, partyNames, seatIndex))}
            >
              {!art.extras || missingArrow ? (
                prev ? (
                  "‹"
                ) : (
                  "›"
                )
              ) : (
                <img
                  src={menuArrowUrl(prev ? "left" : "right")}
                  onError={() => setMissingArrow(true)}
                  alt=""
                />
              )}
            </button>
          );
        })}
        <strong aria-live="polite">{heroTitles[heroName]}</strong>
      </div>
      <p className="seat-caption">
        席位 {seatIndex + 1} · {stanceLabels[stance]}
      </p>
      <dialog
        className="hero-book"
        onClose={() => setOpened(false)}
        ref={dialog}
        aria-label={`席位 ${seatIndex + 1} 英雄图鉴`}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        {opened && (
          <div>
            <header>
              <h2>英雄图鉴</h2>
              <span>
                席位 {seatIndex + 1} · {stanceLabels[stance]}
              </span>
              <button type="button" onClick={() => dialog.current?.close()}>
                关闭
              </button>
            </header>
            <div className="hero-book__body">
              <div className="hero-library">
                {FORMAL_HERO_NAMES.map((name) => {
                  const seat = seatHoldingHero(partyNames, name, seatIndex);
                  return (
                    <button
                      type="button"
                      key={name}
                      aria-pressed={name === candidate}
                      onClick={() => setCandidate(name)}
                    >
                      <HeroFigure name={name} />
                      <span>{heroTitles[name]}</span>
                      {seat && <small>席 {seat}</small>}
                    </button>
                  );
                })}
              </div>
              <div className="hero-book__page">
                <HeroStatCardFace
                  key={candidate}
                  heroStatId={formalPartySlot(candidate, seatIndex).heroStatId}
                  label={candidate}
                  testId={`embark-hero-stat-${seatIndex}`}
                />
                <div className="candidate-fit" aria-live="polite">
                  <strong>
                    {stanceLabels[stance]}位 · {heroTitles[heroName]} {current.count}/
                    {selectedSkills.length} → {heroTitles[candidate]} {proposed.count}/
                    {proposedSkills.length}
                  </strong>
                  {newReach.length > 0 && <p>本姿态新增射程选项 · {newReach.join("、")}</p>}
                  {occupied && <small>互换保留各自技能，玩家与姿态留在原席位</small>}
                  <div className="candidate-pair">
                    <div>
                      <b>当前 · {heroTitles[heroName]}</b>
                      {compare(heroName, selectedSkills)}
                    </div>
                    <div>
                      <b>
                        {occupied ? "互换后" : "默认"} · {heroTitles[candidate]}
                      </b>
                      {compare(candidate, proposedSkills)}
                    </div>
                  </div>
                  {proposed.usable.length > proposed.picked.length && (
                    <p>
                      候选还可选用 ·{" "}
                      {proposed.usable
                        .filter((s) => !proposed.picked.includes(s))
                        .map((s) => s.name)
                        .join("、")}
                    </p>
                  )}
                </div>
                <button
                  className="campaign-primary"
                  type="button"
                  disabled={swapLocked || heroLocked || heroName === candidate}
                  onClick={() => {
                    onSelect(candidate);
                    dialog.current?.close();
                  }}
                >
                  {occupied
                    ? swapLocked || heroLocked
                      ? `已在席位 ${occupied} · 请先解锁双方`
                      : `与席位 ${occupied} 互换英雄`
                    : heroLocked
                      ? "解锁技能后可换人"
                      : heroName === candidate
                        ? "当前英雄"
                        : `选用${heroTitles[candidate]}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
