import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { FormalHeroName, HeroSkillCardView } from "@ddbg/engine";
import { HeroSkillCardFace } from "../../card-art/hero-skill-card-face";
import { selectedAbilityFrameUrl } from "../../card-art/resolve-assets-plus-art";
import { heroSkillIconUrl } from "../../card-art/resolve-hero-skill-icon-art";
import { aggregateLitHeroSkillStanceCounts } from "@ddbg/engine";
import { stanceLabels } from "./formal-party";

type EmbarkSkillOption = Pick<HeroSkillCardView, "id" | "top_row_icons"> & {
  readonly name: string;
};

export function EmbarkSkillIconPicker({
  seatIndex,
  heroName,
  skills,
  selectedSkillIds,
  skillsConfirmed,
  usable,
  onAuto,
  onSkillsConfirmedChange,
  onToggleSkill,
}: {
  readonly seatIndex: number;
  readonly heroName: FormalHeroName;
  readonly skills: readonly EmbarkSkillOption[];
  readonly selectedSkillIds: readonly string[];
  usable: number;
  onAuto: () => void;
  readonly skillsConfirmed: boolean;
  readonly onSkillsConfirmedChange: (confirmed: boolean) => void;
  readonly onToggleSkill: (skillId: string) => void;
}) {
  return (
    <div
      className={[
        "embark-skill-loadout",
        skillsConfirmed ? "embark-skill-loadout--locked" : "",
      ].join(" ")}
    >
      <div className="embark-skill-position-row">
        <span>
          技能 <b>{selectedSkillIds.length} / 3</b>
        </span>
        <button
          type="button"
          className="embark-skill-activity-btn"
          data-testid={`embark-skill-activity-btn-${seatIndex}`}
          aria-label={skillsConfirmed ? "解锁技能" : "锁定技能"}
          aria-pressed={skillsConfirmed}
          disabled={selectedSkillIds.length !== 3}
          title={skillsConfirmed ? "重新选择英雄和技能" : "锁定英雄与技能，保持站位"}
          onClick={() => onSkillsConfirmedChange(!skillsConfirmed)}
        >
          {skillsConfirmed ? "解锁技能" : "锁定技能"}
        </button>
      </div>
      <div className="embark-skill-icons-row">
        <div className="embark-skill-icons-scroll">
          <div className="embark-skill-icons">
            {skills.map((skill) => {
              const selected = selectedSkillIds.includes(skill.id);
              return (
                <EmbarkSkillIcon
                  key={skill.id}
                  heroName={heroName}
                  skillId={skill.id}
                  skillName={skill.name}
                  positions={Object.entries(aggregateLitHeroSkillStanceCounts([skill]))
                    .filter(([, n]) => n > 0)
                    .map(([k]) => stanceLabels[k as keyof typeof stanceLabels])
                    .join("、")}
                  selected={selected}
                  full={selectedSkillIds.length === 3}
                  locked={skillsConfirmed}
                  onToggle={() => onToggleSkill(skill.id)}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="preferred-stances">
        <strong>
          此位可用 {usable}/{selectedSkillIds.length}
        </strong>{" "}
        <button type="button" onClick={onAuto} disabled={selectedSkillIds.length !== 3}>
          自动站位
        </button>
      </div>
    </div>
  );
}

function EmbarkSkillIcon({
  heroName,
  skillId,
  skillName,
  positions,
  selected,
  full,
  locked,
  onToggle,
}: {
  readonly heroName: FormalHeroName;
  readonly skillId: string;
  positions: string;
  readonly skillName: string;
  readonly selected: boolean;
  readonly full: boolean;
  readonly locked: boolean;
  readonly onToggle: () => void;
}) {
  const iconUrl = heroSkillIconUrl(heroName, skillName);
  const [iconMissing, setIconMissing] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [previewAnchor, setPreviewAnchor] = useState<{ x: number; y: number } | null>(null);

  const syncPreviewAnchor = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPreviewAnchor({
      x: Math.max(152, Math.min(window.innerWidth - 152, rect.left + rect.width / 2)),
      y: rect.top > 284 ? rect.top - 274 : rect.bottom + 6,
    });
  }, []);

  return (
    <div
      ref={wrapRef}
      className="embark-skill-icon-wrap"
      onFocus={syncPreviewAnchor}
      onBlur={() => setPreviewAnchor(null)}
      onMouseEnter={() => {
        syncPreviewAnchor();
      }}
      onMouseLeave={() => {
        setPreviewAnchor(null);
      }}
    >
      <button
        type="button"
        className={["embark-skill-icon", selected ? "embark-skill-icon--selected" : ""].join(" ")}
        data-testid={`embark-skill-icon-${skillId}`}
        aria-pressed={selected}
        aria-label={skillName}
        aria-disabled={locked || (full && !selected)}
        aria-description={
          positions + (locked ? "，技能已锁定" : full && !selected ? "，先取消一项已选技能" : "")
        }
        onClick={(e) => {
          if (locked) return;
          onToggle();
          if (e.detail) e.currentTarget.blur();
        }}
      >
        <span className="embark-skill-icon__frame-slot">
          {selected && (
            <img
              src={selectedAbilityFrameUrl()}
              alt=""
              className="embark-skill-icon__selected-frame"
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
              aria-hidden="true"
            />
          )}
          <span className="embark-skill-icon__art">
            {!iconMissing ? (
              <img
                src={iconUrl}
                alt=""
                className="embark-skill-icon__img"
                onError={() => setIconMissing(true)}
              />
            ) : (
              <span className="embark-skill-icon__fallback" aria-hidden="true">
                {skillName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")}
              </span>
            )}
          </span>
        </span>
      </button>
      {previewAnchor &&
        createPortal(
          <div
            className="embark-skill-icon-preview embark-skill-icon-preview--fixed"
            style={{ left: previewAnchor.x, top: previewAnchor.y }}
            aria-hidden="true"
          >
            <p>
              {skillName} · {positions || "查阅卡面"}
            </p>
            <HeroSkillCardFace skillId={skillId} size="md" />
            {full && !selected && !locked && <p>技能已满，先取消一项已选技能。</p>}
          </div>,
          document.body,
        )}
    </div>
  );
}
