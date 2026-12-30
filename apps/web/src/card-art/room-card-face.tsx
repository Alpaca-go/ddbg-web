import { useState } from "react";
import { cachedPrintExplorationUrl, lookupRoomCardArt } from "./resolve-exploration-art";

/**
 * 房间卡统一使用已核对的印刷页映射。缓存缺失时保留卡名。
 */
export function RoomCardFace({
  roomCardId,
  label,
}: {
  readonly roomCardId: string;
  readonly label?: string;
}) {
  const art = lookupRoomCardArt(roomCardId);
  const caption = label ?? art?.name ?? roomCardId;
  const [failedId, setFailedId] = useState<string>();
  const failed = !art || failedId === roomCardId;

  const className = [
    "card-face",
    "card-face--md",
    "room-card-face",
    failed ? "card-face--placeholder" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const body =
    art && !failed ? (
      <img
        src={cachedPrintExplorationUrl(art)}
        alt={caption}
        className="card-face__print"
        onError={() => setFailedId(roomCardId)}
      />
    ) : (
      <div className="card-face__placeholder" aria-hidden="true">
        <span>无本地卡图</span>
      </div>
    );

  return (
    <figure
      className={className}
      data-testid={`room-card-face-${roomCardId}`}
      data-card-art={failed ? "placeholder" : "print"}
    >
      {body}
      <figcaption className="card-face__caption">{caption}</figcaption>
    </figure>
  );
}
