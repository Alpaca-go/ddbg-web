import { heroTitles } from "../../shared/hero-name";
import { useState } from "react";
import {
  EMBARK_ROSTER_SLOT_STANCES,
  type EmbarkRosterSlotIndex,
} from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import type { FormalHeroName } from "@ddbg/engine";
import { HeroFigure } from "../../card-art/campaign-art";
import {
  heroHasPortraitRoster,
  heroPortraitRosterUrl,
} from "../../card-art/resolve-hero-portrait-roster-art";
import { stanceLabels } from "./formal-party";

const DRAG_SEAT = "application/x-ddbg-embark-roster-seat";

function Portrait({ name }: { name: FormalHeroName }) {
  const [failed, setFailed] = useState(false);
  return heroHasPortraitRoster(name) && !failed ? (
    <img
      src={heroPortraitRosterUrl(name)}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  ) : (
    <HeroFigure name={name} />
  );
}

export function EmbarkPartyRosterBar({
  partyNames,
  selected,
  select,
  focusSeat,
  focus,
  rosterSlotBySeat,
  onMoveRosterSeat,
}: {
  selected: number | null;
  select: (seat: number | null) => void;
  focusSeat: number | null;
  focus: (seat: number | null) => void;
  readonly partyNames: readonly FormalHeroName[];
  readonly rosterSlotBySeat: readonly number[];
  readonly onMoveRosterSeat: (fromSeat: number, toSlot: EmbarkRosterSlotIndex) => void;
}) {
  const [target, setTarget] = useState<number | null>(null);
  const move = (from: number, slot: number) => {
    if (from !== rosterSlotBySeat.indexOf(slot))
      onMoveRosterSeat(from, slot as EmbarkRosterSlotIndex);
    select(null);
    setTarget(null);
  };
  return (
    <div className="embark-party-roster" data-testid="embark-party-roster">
      <div>
        <h2>出战阵型</h2>
        <p aria-live="polite">
          {selected === null
            ? "拖动或依次点选两人换位"
            : `已选${heroTitles[partyNames[selected]!]!}，请选择位置`}
        </p>
      </div>
      <ol aria-label="编队头像">
        {[...EMBARK_ROSTER_SLOT_STANCES].reverse().map((stance) => {
          const slot = EMBARK_ROSTER_SLOT_STANCES.indexOf(stance);
          const seat = rosterSlotBySeat.indexOf(slot);
          const name = partyNames[seat]!;
          return (
            <li key={stance} data-testid={`embark-party-roster-slot-${slot}`}>
              <button
                type="button"
                draggable
                aria-pressed={selected === seat}
                data-target={target === slot || focusSeat === seat}
                onMouseEnter={() => focus(seat)}
                onMouseLeave={() => focus(null)}
                onFocus={() => focus(seat)}
                onBlur={() => focus(null)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") select(null);
                }}
                data-testid={`embark-party-roster-portrait-${seat}`}
                aria-label={`${stanceLabels[stance]} · ${heroTitles[name]}`}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData(DRAG_SEAT, String(seat));
                }}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes(DRAG_SEAT)) {
                    e.preventDefault();
                    setTarget(slot);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const value = e.dataTransfer.getData(DRAG_SEAT);
                  if (/^[0-3]$/.test(value)) move(Number(value), slot);
                }}
                onDragEnd={() => setTarget(null)}
                onClick={() => (selected === null ? select(seat) : move(selected, slot))}
              >
                <Portrait key={name} name={name} />
                <span>
                  席 {seat + 1}
                  <br />
                  {stanceLabels[stance]}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
