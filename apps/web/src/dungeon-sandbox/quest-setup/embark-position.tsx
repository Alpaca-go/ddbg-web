import { useState } from "react";
import type { EmbarkRosterSlotIndex } from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";

const DRAG_SEAT = "application/x-ddbg-embark-roster-seat";

export function EmbarkPosition({
  seat,
  slot,
  title,
  stance,
  selected,
  select,
  onMoveRosterSeat,
}: {
  seat: number;
  slot: EmbarkRosterSlotIndex;
  title: string;
  stance: string;
  selected: number | null;
  select: (seat: number | null) => void;
  onMoveRosterSeat: (fromSeat: number, toSlot: EmbarkRosterSlotIndex) => void;
}) {
  const [target, setTarget] = useState(false);
  const move = (from: number) => {
    if (from !== seat) onMoveRosterSeat(from, slot);
    select(null);
    setTarget(false);
  };
  return (
    <button
      type="button"
      className="embark-position"
      draggable
      title="拖动或依次点选两个位置互换"
      onDragLeave={() => setTarget(false)}
      aria-pressed={selected === seat}
      data-target={target}
      data-testid={`embark-party-roster-portrait-${seat}`}
      aria-label={`${stance} · ${title}`}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData(DRAG_SEAT, String(seat));
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DRAG_SEAT)) {
          e.preventDefault();
          setTarget(true);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        const value = e.dataTransfer.getData(DRAG_SEAT);
        if (/^[0-3]$/.test(value)) move(Number(value));
      }}
      onDragEnd={() => setTarget(false)}
      onClick={() => (selected === null ? select(seat) : move(selected))}
    >
      <span>席 {seat + 1}</span>
      <strong>{stance}</strong>
      <span aria-hidden="true">⇄</span>
    </button>
  );
}
