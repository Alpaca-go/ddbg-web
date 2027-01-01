import { useRef, useState, type ReactNode } from "react";
import { TabletopRasterImage } from "../../tabletop/tabletop-raster-image";
import { resolveRoomTileFaceUrl } from "../resolve-print-room-tile-art";

/** 整块战斗区底：单张印刷 room-tile face，内层网格叠在上方（不裁分区）。 */
export function BattleRoomTileBoard({
  roomTileId,
  tileLabel,
  inspectable = false,
  children,
  header,
  overlay,
  zoomDetails,
}: {
  readonly roomTileId?: string;
  readonly tileLabel: string;
  readonly inspectable?: boolean;
  readonly header?: ReactNode;
  readonly zoomDetails?: ReactNode;
  readonly overlay?: ReactNode;
  readonly children: ReactNode;
}) {
  const faceUrl = resolveRoomTileFaceUrl(roomTileId);
  const zoom = useRef<HTMLDialogElement>(null);
  const [missingUrl, setMissingUrl] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState<string>();
  const canZoom = inspectable && faceUrl && faceUrl !== missingUrl;
  const zoomButton = canZoom && (
    <button
      type="button"
      className="tile-zoom"
      aria-label={`放大房间板块 ${tileLabel}`}
      title="放大房间板块"
      onClick={() => {
        setExpanded(true);
        zoom.current?.showModal();
      }}
    >
      <span>放大板块</span>
    </button>
  );

  const face = (
    <div
      className="battle-room-tile-board__face"
      aria-hidden={!canZoom && !overlay}
      onLoadCapture={(event) => {
        const image = event.target;
        if (
          overlay &&
          image instanceof HTMLImageElement &&
          image.classList.contains("battle-room-tile-board__img") &&
          image.naturalHeight
        ) {
          event.currentTarget.style.setProperty(
            "--tile-ratio",
            String(image.naturalWidth / image.naturalHeight),
          );
        }
      }}
    >
      {faceUrl && faceUrl !== loaded && faceUrl !== missingUrl && (
        <span className="battle-loading">正在载入房间图 · {tileLabel}</span>
      )}
      <TabletopRasterImage
        onReady={() => setLoaded(faceUrl)}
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
          {!header && zoomButton}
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
  );
  return (
    <div className="battle-room-tile-board" data-testid="battle-room-tile-board">
      {overlay ? <div className="battle-map-viewport">{face}</div> : face}
      <div className="area-grid battle-room-tile-board__grid">
        {header && (
          <header>
            {header}
            {zoomButton}
          </header>
        )}
        {children}
      </div>
    </div>
  );
}
