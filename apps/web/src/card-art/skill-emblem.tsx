import { useEffect, useState, type ReactNode } from "react";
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

/** 只在主动移入或键盘聚焦时预览。回合切换后按钮出现在静止的指针下不弹卡。 */
export function SkillPrintPreview({
  id,
  back = false,
  children,
}: {
  id: string;
  back?: boolean;
  children: ReactNode;
}) {
  const [board, setBoard] = useState<HTMLElement | null>(null);
  const [failed, setFailed] = useState<string>();
  const face = back ? "back" : "front";
  const previewKey = id + "/" + face;
  useEffect(() => {
    if (!board) return;
    // 鼠标预览时焦点可能仍在棋子上。先消费预览的 Esc，避免一起取消已选目标。
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || document.querySelector("dialog:modal"))
        return;
      event.preventDefault();
      setBoard(null);
    };
    document.addEventListener("keydown", dismiss, true);
    const onRoll = () => setBoard(null);
    board.addEventListener("battle-dice-start", onRoll);
    return () => {
      board.removeEventListener("battle-dice-start", onRoll);
      document.removeEventListener("keydown", dismiss, true);
    };
  }, [board]);
  const show = (element: HTMLElement) => {
    if (!board && art.print && failed !== previewKey && lookupPrintHeroSkillFace(id))
      setBoard(element.closest(".tt-root")?.querySelector<HTMLElement>(".tactical-board") ?? null);
  };
  const hide = () => setBoard(null);
  return (
    <span
      className="skill-hover"
      onPointerMove={(e) => {
        if (e.pointerType !== "touch" && !e.buttons && (e.movementX || e.movementY))
          show(e.currentTarget);
      }}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) show(e.currentTarget);
      }}
      onPointerLeave={hide}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {board &&
        createPortal(
          <LoadedSkillCard
            key={previewKey}
            id={id}
            face={face}
            onFailure={() => {
              setFailed(previewKey);
              hide();
            }}
          />,
          board,
        )}
    </span>
  );
}

function LoadedSkillCard({
  id,
  face,
  onFailure,
}: {
  id: string;
  face: "front" | "back";
  onFailure: () => void;
}) {
  const [ready, setReady] = useState(false);
  return (
    <div
      className="skill-print-preview"
      aria-hidden="true"
      style={{ visibility: ready ? "visible" : "hidden" }}
      onLoadCapture={() => setReady(true)}
      onErrorCapture={onFailure}
    >
      <HeroSkillCardFace skillId={id} face={face} />
    </div>
  );
}
