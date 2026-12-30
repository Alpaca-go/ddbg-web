import { useEffect, useState, useRef } from "react";
import type { SkillSegment } from "@ddbg/engine";
import { SemanticSegmentsLines, SemanticTextLines } from "./semantic-icon-badge";

export type CardInspectPayload = {
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly imageUrl?: string | undefined;
  readonly imageAlt?: string | undefined;
  readonly summaryZh?: string | undefined;
  readonly textLines?: readonly string[] | undefined;
  readonly segmentLines?: readonly (readonly SkillSegment[])[] | undefined;
  readonly extraNotes?: readonly string[] | undefined;
};

/**
 * 卡图点击放大镜模态框：左侧放大展示高分辨率印刷卡图，右侧并排显示中文语义规则。
 */
export function CardInspectModal({
  payload,
  onClose,
}: {
  readonly payload: CardInspectPayload | null;
  readonly onClose: () => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();

  const dialog = useRef<HTMLDialogElement>(null);
  const open = !!payload;
  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [open]);

  if (!payload) return null;

  const hasImage = Boolean(payload.imageUrl) && failedUrl !== payload.imageUrl;
  const hasRules = Boolean(
    payload.summaryZh ||
    (payload.textLines && payload.textLines.length > 0) ||
    (payload.segmentLines && payload.segmentLines.length > 0) ||
    (payload.extraNotes && payload.extraNotes.length > 0),
  );

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="card-lightbox-backdrop"
      aria-modal="true"
      aria-label={`卡面详情：${payload.title}`}
      data-testid="card-inspect-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="card-lightbox">
        <div className="card-lightbox__header">
          <div>
            <h2 className="card-lightbox__title">{payload.title}</h2>
            {payload.subtitle && <p className="card-lightbox__subtitle">{payload.subtitle}</p>}
          </div>
          <button
            type="button"
            className="card-lightbox__close"
            onClick={onClose}
            aria-label="关闭卡图放大视图"
          >
            关闭
          </button>
        </div>

        <div className="card-lightbox__body">
          <div className="card-lightbox__art">
            {hasImage && payload.imageUrl ? (
              <img
                src={payload.imageUrl}
                alt={payload.imageAlt ?? payload.title}
                className="card-lightbox__img"
                onError={() => setFailedUrl(payload.imageUrl)}
              />
            ) : (
              <div className="card-lightbox__placeholder">
                <span>无本地卡图</span>
              </div>
            )}
          </div>

          {hasRules && (
            <div className="card-lightbox__rules" data-testid="card-inspect-modal-rules">
              {payload.summaryZh && (
                <div className="tt-rule-box">
                  <p className="tt-rule-box__title">中文规则要点</p>
                  <p className="tt-rule-box__text">{payload.summaryZh}</p>
                </div>
              )}
              {payload.textLines && payload.textLines.length > 0 && (
                <div className="tt-rule-box">
                  <p className="tt-rule-box__title">卡面规则正文</p>
                  <SemanticTextLines lines={payload.textLines} />
                </div>
              )}
              {payload.segmentLines && payload.segmentLines.length > 0 && (
                <div className="tt-rule-box">
                  <p className="tt-rule-box__title">技能 / 卡面效果</p>
                  <SemanticSegmentsLines lines={payload.segmentLines} />
                </div>
              )}
              {payload.extraNotes && payload.extraNotes.length > 0 && (
                <div className="tt-rule-box">
                  <p className="tt-rule-box__title">状态与补充信息</p>
                  <ul className="card-lightbox__notes">
                    {payload.extraNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
