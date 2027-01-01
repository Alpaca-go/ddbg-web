import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { art } from "../../card-art/private-art";
import type { FormalHeroName } from "@ddbg/engine";
import { HeroSkillCardFace } from "../../card-art/hero-skill-card-face";
import {
  cachedPrintHeroSkillUrl,
  lookupPrintHeroSkillFace,
} from "../../card-art/resolve-print-hero-skill-art";
import { selectedAbilityFrameUrl } from "../../card-art/resolve-assets-plus-art";
import { heroSkillIconUrl } from "../../card-art/resolve-hero-skill-icon-art";
import { stanceLabels, type EmbarkSkill } from "./formal-party";
import { EmbarkSkillStanceSummary } from "./embark-skill-stance-summary";
import { heroTitles } from "../../shared/hero-name";

type Stance = keyof typeof stanceLabels;

export function EmbarkSkillIconPicker({
  editor,
  editing,
  onEdit,
  seatIndex,
  heroName,
  skills,
  selectedSkillIds,
  skillsConfirmed,
  stance,
  counts,
  onMove,
  onAuto,
  onSkillsConfirmedChange,
  onToggleSkill,
}: {
  editor: HTMLDivElement | null;
  editing: boolean;
  onEdit: (() => void) | undefined;
  readonly seatIndex: number;
  readonly heroName: FormalHeroName;
  readonly skills: readonly EmbarkSkill[];
  readonly selectedSkillIds: readonly string[];
  stance: Stance;
  counts: Record<Stance, number>;
  onMove: (stance: Stance) => void;
  onAuto: () => void;
  readonly skillsConfirmed: boolean;
  readonly onSkillsConfirmedChange: (confirmed: boolean) => void;
  readonly onToggleSkill: (skillId: string, replace?: string) => void;
}) {
  const swap = useRef<HTMLDialogElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (editor) back.current?.focus({ preventScroll: true });
  }, [editor]);
  const [incoming, setIncoming] = useState<EmbarkSkill>();
  const picker = (list: boolean) =>
    skills.map((skill) => {
      const selected = selectedSkillIds.includes(skill.id);
      if ((!editing || (editor && !list)) && !selected) return null;
      return (
        <EmbarkSkillIcon
          editing={editing}
          list={list}
          summary={!!editor && !list}
          key={skill.id}
          heroName={heroName}
          skillId={skill.id}
          skillName={skill.name}
          positions={skill.stances.map((s) => stanceLabels[s]).join("、")}
          inPosition={skill.stances.includes(stance)}
          selected={selected}
          full={selectedSkillIds.length === 3}
          locked={skillsConfirmed}
          onToggle={() => {
            if (!editing) onEdit?.();
            else if (!selected && selectedSkillIds.length === 3) {
              setIncoming(skill);
              swap.current?.showModal();
            } else onToggleSkill(skill.id);
          }}
        />
      );
    });
  const placement = editing && (
    <>
      <EmbarkSkillStanceSummary
        title={heroTitles[heroName]!}
        stance={stance}
        counts={counts}
        onMove={onMove}
      />
      <div className="preferred-stances">
        <strong>
          姿态符合 {counts[stance]}/{selectedSkillIds.length}
        </strong>
        <button type="button" onClick={onAuto} disabled={selectedSkillIds.length !== 3}>
          本席选位
        </button>
      </div>
    </>
  );
  const close = () => {
    onEdit?.();
    editButton.current?.focus();
  };
  return (
    <div
      className={[
        "embark-skill-loadout",
        skillsConfirmed ? "embark-skill-loadout--locked" : "",
      ].join(" ")}
    >
      <div className="embark-skill-position-row">
        {onEdit ? (
          <button
            type="button"
            className="edit-seat"
            ref={editButton}
            onClick={onEdit}
            aria-expanded={editing}
            aria-label={(editing ? "收起" : "调整") + heroTitles[heroName] + "技能"}
          >
            {editing ? (
              <>
                已选 <b>{selectedSkillIds.length}/3</b>
              </>
            ) : (
              <>
                姿态符合{" "}
                <b>
                  {counts[stance]}/{selectedSkillIds.length}
                </b>
              </>
            )}
          </button>
        ) : (
          <span>
            已选 <b>{selectedSkillIds.length}/3</b>
          </span>
        )}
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
          {skillsConfirmed ? "解锁本席" : "锁定本席"}
        </button>
      </div>
      <div className="embark-skill-icons-row">
        <div className="embark-skill-icons-scroll">
          <div className="embark-skill-icons">{picker(false)}</div>
        </div>
      </div>
      <dialog className="swap-skill" aria-label="替换技能" ref={swap}>
        {incoming && (
          <>
            <h3>换入 {incoming.name}</h3>
            <p>
              {incoming.stances.includes(stance) ? "当前姿态可用" : "需要换姿态"} · 选择要卸下的一招
            </p>
            {skills
              .filter((s) => selectedSkillIds.includes(s.id))
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onToggleSkill(incoming.id, s.id);
                    swap.current?.close();
                  }}
                >
                  换出 {s.name} {s.stances.includes(stance) ? "" : "（当前未点亮）"}
                </button>
              ))}
            <button type="button" onClick={() => swap.current?.close()}>
              取消
            </button>
          </>
        )}
      </dialog>
      {editor
        ? createPortal(
            <aside
              className="seat-editor"
              aria-label={heroTitles[heroName] + "技能与站位"}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.stopPropagation();
                  close();
                }
              }}
            >
              <header>
                <strong>
                  {heroTitles[heroName]} · {stanceLabels[stance]} ·{" "}
                  {skillsConfirmed ? "已锁定" : "已选 " + selectedSkillIds.length + "/3"}
                </strong>
                <button type="button" ref={back} onClick={close}>
                  返回设置
                </button>
              </header>
              <div className="seat-options">{picker(true)}</div>
              <footer>{placement}</footer>
            </aside>,
            editor,
          )
        : placement}
    </div>
  );
}

function EmbarkSkillIcon({
  list,
  summary,
  editing,
  heroName,
  skillId,
  skillName,
  positions,
  inPosition,
  selected,
  full,
  locked,
  onToggle,
}: {
  list: boolean;
  summary: boolean;
  readonly heroName: FormalHeroName;
  editing: boolean;
  readonly skillId: string;
  positions: string;
  inPosition: boolean;
  readonly skillName: string;
  readonly selected: boolean;
  readonly full: boolean;
  readonly locked: boolean;
  readonly onToggle: () => void;
}) {
  const iconUrl = heroSkillIconUrl(heroName, skillName);
  const [iconMissing, setIconMissing] = useState(false);
  const [cardMissing, setCardMissing] = useState(false);
  const printed = art.print && !cardMissing && lookupPrintHeroSkillFace(skillId);
  // 破盾者在当前游戏素材库中没有独立目录。缺其他独立图标时也可用本张卡面。
  const preferPrint = printed && (heroName === "SHIELDBREAKER" || !art.icons || iconMissing);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [previewAnchor, setPreviewAnchor] = useState<{
    x: number;
    y: number;
    above: boolean;
  } | null>(null);

  const syncPreviewAnchor = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const above = rect.top > window.innerHeight - rect.bottom;
    setPreviewAnchor({
      x:
        list && rect.left > 320
          ? rect.left - 162
          : Math.max(152, Math.min(window.innerWidth - 152, rect.left + rect.width / 2)),
      y: above ? rect.top - 8 : rect.bottom + 8,
      above,
    });
  }, [list]);

  return (
    <div
      ref={wrapRef}
      className="embark-skill-icon-wrap"
      onFocus={syncPreviewAnchor}
      onKeyDown={(event) => {
        if (event.key === "Escape" && previewAnchor) {
          event.stopPropagation();
          setPreviewAnchor(null);
        }
      }}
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
        data-testid={summary ? undefined : `embark-skill-icon-${skillId}`}
        aria-pressed={selected}
        data-in-position={inPosition}
        aria-label={summary ? "卸下 " + skillName : skillName}
        aria-disabled={locked}
        aria-description={
          (inPosition ? "当前姿态可用，适用位置为" + positions : "需要换至" + positions + "位") +
          (locked
            ? "，技能已锁定"
            : !editing
              ? "，展开技能调整"
              : full && !selected
                ? "，点击选择替换哪一招"
                : "")
        }
        onClick={(e) => {
          if (locked) return;
          setPreviewAnchor(null);
          onToggle();
          if (e.detail) e.currentTarget.blur();
        }}
      >
        {selected && !inPosition && !list && (
          <span className="skill-mismatch" aria-hidden="true" title={"适用姿态 · " + positions}>
            {positions.includes("、") ? <span className="mismatch-short">需换位</span> : null}
            <span className={positions.includes("、") ? "mismatch-list" : undefined}>
              {positions.includes("、")
                ? "需" +
                  positions
                    .split("、")
                    .map((s) => s[0])
                    .join("/")
                : "需" + positions}
            </span>
          </span>
        )}
        <span className="embark-skill-icon__frame-slot">
          {selected && art.extras && (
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
            {preferPrint ? (
              <img
                className="embark-skill-icon__img printed-skill-icon"
                alt=""
                src={cachedPrintHeroSkillUrl(printed) + "?thumb=skill"}
                onError={() => setCardMissing(true)}
              />
            ) : art.icons && !iconMissing ? (
              <img
                src={iconUrl + "?thumb=icon"}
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
        {!list && (!editing || summary) && (
          <span className="muster-skill-caption">{skillName}</span>
        )}
        {list && (
          <>
            <span className="seat-skill-name">
              {skillName}
              <small>
                {inPosition ? "可用" : "需换位"} · {positions}
              </small>
            </span>
            {selected && <b>已选</b>}
          </>
        )}
      </button>
      {previewAnchor &&
        createPortal(
          <div
            className="embark-skill-icon-preview embark-skill-icon-preview--fixed"
            data-above={previewAnchor.above}
            style={{ left: previewAnchor.x, top: previewAnchor.y }}
            aria-hidden="true"
          >
            <p>
              <strong>{inPosition ? "当前姿态可用" : "需要换位"}</strong> ·{" "}
              {positions || "查阅卡面"}
            </p>
            <HeroSkillCardFace skillId={skillId} size="md" />
            {full && !selected && !locked && <p>点击后选择要替换的技能。</p>}
          </div>,
          document.body,
        )}
    </div>
  );
}
