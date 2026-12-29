import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { HeroSkillCardFace } from "./hero-skill-card-face";
import { art } from "./private-art";
import { heroSkillIconUrl } from "./resolve-hero-skill-icon-art";
import { cachedPrintHeroSkillUrl, lookupPrintHeroSkillFace } from "./resolve-print-hero-skill-art";

export function SkillEmblem({ id, back = false }: { id: string; back?: boolean }) {
  const card = lookupPrintHeroSkillFace(id);
  const [missing, setMissing] = useState<string[]>([]);
  const icon =
    art.icons && card && card.hero !== "SHIELDBREAKER" && heroSkillIconUrl(card.hero, card.name);
  const front = art.print && card && cachedPrintHeroSkillUrl(card);
  const print = front && back ? front.replace("_FRONT.pdf_", "_BACK.pdf_") : front;
  const src = icon && !missing.includes(icon) ? icon : print;
  return src && !missing.includes(src) ? (
    <img
      src={src}
      className="skill-emblem"
      data-art={src === icon ? "icon" : "print"}
      alt=""
      onError={() => setMissing((urls) => [...urls, src])}
    />
  ) : (
    <span className="skill-emblem" aria-hidden="true">
      {card?.name.slice(0, 2) ?? "◆"}
    </span>
  );
}

/** 卡图只在需要时载入。悬停层移至文档根部，以免被可滚动的行动栏裁切。 */
export function SkillPrintPreview({
  id,
  back = false,
  children,
}: {
  id: string;
  back?: boolean;
  children: ReactNode;
}) {
  const [anchor, setAnchor] = useState<{ left: number; top: number }>();
  const show = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const width = Math.min(390, window.innerWidth - 24);
    const height = Math.min(width * 0.72 + 20, window.innerHeight * 0.5);
    const left = Math.max(
      12,
      Math.min(window.innerWidth - width - 12, rect.left + (rect.width - width) / 2),
    );
    const top =
      rect.top > height + 12
        ? rect.top - height - 8
        : Math.min(rect.bottom + 8, window.innerHeight - height - 12);
    setAnchor({ left, top });
  };
  const hide = () => setAnchor(undefined);
  return (
    <span
      className="skill-hover"
      onMouseEnter={(e) => show(e.currentTarget)}
      onFocus={(e) => show(e.currentTarget)}
      onMouseLeave={hide}
      onBlur={hide}
      onClick={hide}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          hide();
        }
      }}
    >
      {children}
      {anchor &&
        art.print &&
        createPortal(
          <div className="skill-print-preview" aria-hidden="true" style={anchor}>
            <HeroSkillCardFace skillId={id} face={back ? "back" : "front"} />
          </div>,
          document.body,
        )}
    </span>
  );
}
