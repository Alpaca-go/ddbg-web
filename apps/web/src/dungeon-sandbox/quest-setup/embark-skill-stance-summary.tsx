import { useState } from "react";
import { EMBARK_FRONT_STANCE_PRIORITY } from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import { art } from "../../card-art/private-art";
import { embarkRosterPositionUrl } from "../../card-art/resolve-assets-plus-art";
import { stanceLabels } from "./formal-party";

type Stance = keyof typeof stanceLabels;

export function EmbarkSkillStanceSummary({
  title,
  stance,
  counts,
  onMove,
}: {
  title: string;
  stance: Stance;
  counts: Record<Stance, number>;
  onMove: (next: Stance) => void;
}) {
  const [showIcons, setShowIcons] = useState(art.extras);
  return (
    <div className="stance-choices" role="group" aria-label={title + "换位"}>
      {EMBARK_FRONT_STANCE_PRIORITY.map((next) => {
        const current = stance === next;
        const hint = `${current ? "当前" : "换到"}${stanceLabels[next]}位，可用 ${counts[next]} 项技能`;
        return (
          <button
            type="button"
            key={next}
            aria-label={hint}
            aria-pressed={current}
            title={hint}
            data-empty={counts[next] === 0}
            onClick={() => !current && onMove(next)}
          >
            {stanceLabels[next]}
            <b>
              {showIcons && (
                <img
                  src={embarkRosterPositionUrl(next) + "?thumb=icon"}
                  alt=""
                  onError={() => setShowIcons(false)}
                />
              )}
              {counts[next]}
            </b>
          </button>
        );
      })}
    </div>
  );
}
