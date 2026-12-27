import { useRef, useState } from "react";
import { HeroFigure } from "../../card-art/campaign-art";
import { formalPartySlot } from "./formal-party";
import { FORMAL_HERO_NAMES, type FormalHeroName } from "@ddbg/engine";
import { menuArrowUrl } from "../../card-art/resolve-assets-plus-art";
import { HeroStatCardFace } from "../../card-art/hero-stat-card-face";

export const heroTitles: Record<FormalHeroName, string> = {
  CRUSADER: "十字军",
  HELLION: "恶女",
  HIGHWAYMAN: "强盗",
  VESTAL: "修女",
  ABOMINATION: "憎恶",
  ANTIQUARIAN: "古董商人",
  ARBALEST: "弩手",
  "BOUNTY HUNTER": "赏金猎人",
  FLAGELLANT: "苦修者",
  "GRAVE ROBBER": "盗墓贼",
  HOUNDMASTER: "驯犬大师",
  JESTER: "小丑",
  LEPER: "麻风剑客",
  "MAN-AT-ARMS": "老兵",
  MUSKETEER: "火枪手",
  OCCULTIST: "神秘学者",
  "PLAGUE DOCTOR": "瘟疫医生",
  SHIELDBREAKER: "破盾者",
};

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
  readonly stance: string;
  readonly partyNames: readonly FormalHeroName[];
  readonly heroLocked: boolean;
  readonly onSelect: (name: FormalHeroName) => void;
};

export function EmbarkHeroToken({
  seatIndex,
  heroName,
  stance,
  partyNames,
  heroLocked,
  onSelect,
}: EmbarkHeroSeatProps) {
  const seatLabel = `席位 ${seatIndex + 1} 英雄`;
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [missingArrow, setMissingArrow] = useState(false);
  const [candidate, setCandidate] = useState(heroName);
  const occupied = seatHoldingHero(partyNames, candidate, seatIndex);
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
              {missingArrow ? (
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
        席位 {seatIndex + 1} · {stance}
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
                席位 {seatIndex + 1} · {stance}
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
                <button
                  className="campaign-primary"
                  type="button"
                  disabled={!!occupied || heroLocked || heroName === candidate}
                  onClick={() => {
                    onSelect(candidate);
                    dialog.current?.close();
                  }}
                >
                  {occupied
                    ? `已在席位 ${occupied}`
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
