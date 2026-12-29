import { useRef, useState, type ReactNode } from "react";
import { TabletopRasterImage } from "../../tabletop/tabletop-raster-image";
import { resolveRoomTileFaceUrl } from "../resolve-print-room-tile-art";

/** 整块战斗区底：单张印刷 room-tile face，内层网格叠在上方（不裁分区）。 */
export function BattleRoomTileBoard({
  roomTileId,
  tileLabel,
  inspectable = false,
  children,
  overlay,
  zoomDetails,
}: {
  readonly roomTileId?: string;
  readonly tileLabel: string;
  readonly inspectable?: boolean;
  readonly zoomDetails?: ReactNode;
  readonly overlay?: ReactNode;
  readonly children: ReactNode;
}) {
  const faceUrl = resolveRoomTileFaceUrl(roomTileId);
  const zoom = useRef<HTMLDialogElement>(null);
  const [missingUrl, setMissingUrl] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const canZoom = inspectable && faceUrl && faceUrl !== missingUrl;

  return (
    <div className="battle-room-tile-board" data-testid="battle-room-tile-board">
      <div className="battle-room-tile-board__face" aria-hidden={!canZoom && !overlay}>
        <TabletopRasterImage
          key={faceUrl}
          onLoadError={() => setMissingUrl(faceUrl)}
          {...(faceUrl ? { src: faceUrl } : {})}
          label={tileLabel}
          placeholderLabel="无房间板块图"
          assetType="room_tile"
          className="battle-room-tile-board__img"
          testId="battle-room-tile-face"
        />
        {!expanded && overlay}
        {canZoom && (
          <>
            <button
              type="button"
              className="tile-zoom"
              aria-label={`放大房间板块 ${tileLabel}`}
              onClick={() => {
                setExpanded(true);
                zoom.current?.showModal();
              }}
            >
              <span>放大板块</span>
            </button>
            <dialog
              ref={zoom}
              onClose={() => setExpanded(false)}
              className="battle-tile-dialog"
              aria-label={`房间板块 ${tileLabel}`}
              onClick={(e) => {
                if (e.target === e.currentTarget) zoom.current?.close();
              }}
            >
              <header>
                <h2>{tileLabel}</h2>
                <button type="button" onClick={() => zoom.current?.close()}>
                  关闭
                </button>
              </header>
              <div className="expanded-tile">
                <img src={faceUrl} alt={tileLabel} />
                {expanded && overlay}
              </div>
              {expanded && zoomDetails}
            </dialog>
          </>
        )}
      </div>
      <div className="area-grid battle-room-tile-board__grid">{children}</div>
    </div>
  );
}
