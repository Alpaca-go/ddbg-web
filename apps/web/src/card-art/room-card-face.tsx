import { useState } from "react";
import { cachedPrintExplorationUrl, lookupRoomCardArt } from "./resolve-exploration-art";

/**
 * Ruins room card face: Kyries-reviewed print PNG when cached; else placeholder (no TTS atlas).
 */
export function RoomCardFace({
  roomCardId,
  label,
}: {
  readonly roomCardId: string;
  readonly label?: string;
}) {
  const entry = lookupRoomCardArt(roomCardId);
  const caption = label ?? entry?.name ?? roomCardId;
  const coreStygianPage = /^stygian_room:p(00[1-9]|01[0-7])$/.exec(roomCardId)?.[1];
  const wealdStygianPage =
    /^stygian_room:weald:p(\d{3})$/.exec(roomCardId)?.[1] ??
    /^stygian_room:weald:(\d{2})$/.exec(roomCardId)?.[1];
  const coveStygianPage = /^stygian_room:cove:(\d{2})$/.exec(roomCardId)?.[1];
  const warrensStygianPage = /^stygian_room:warrens:(0[1-9])$/.exec(roomCardId)?.[1];
  const art =
    entry ??
    (coreStygianPage
      ? {
          pngRel: `png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_02_DD_CARDS_COREBOX_DD_EN_COREBOX_CARDS_63x88_rooms_Stygian_FRONT.pdf_p${coreStygianPage}.png`,
        }
      : wealdStygianPage
        ? {
            pngRel: `png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_06_EN_WEALD_DD_EN_WEALD_CARDS_63x88_rooms_Stygian_FRONT.pdf_p${Number(wealdStygianPage)}.png`,
          }
        : coveStygianPage
          ? {
              pngRel: `png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_05_EN_COVE_DD_EN_COVE_CARDS_63x88_rooms_Stygian_FRONT.pdf_p${Number(coveStygianPage)}.png`,
            }
          : warrensStygianPage
            ? {
                pngRel: `png/DARKEST_DUNGEON_PRINT_EN_WAVE_2_MG_DD_04_EN_WARRENS_DD_EN_WARRENS_CARDS_63x88_rooms_Stygian_FRONT.pdf_p0${warrensStygianPage}.png`,
              }
            : undefined);
  const [failed, setFailed] = useState(!art);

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
        onError={() => setFailed(true)}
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
