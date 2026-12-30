import { useState } from "react";
import { art } from "./private-art";
import {
  cachedPrintPlayerAidUrl,
  lookupPrintPlayerAidFace,
  PROVISION_PLAYER_AID_ID,
  ROOMS_PLAYER_AID_ID,
} from "./resolve-print-player-aid-art";
import "./player-aid-icon.css";

// 玩家辅助卡 552×946。取图标本身，不带旁边的数值、文字或其他效果。
const samples = {
  wound: [ROOMS_PLAYER_AID_ID, "back", 134, 144, 31],
  stress: [PROVISION_PLAYER_AID_ID, "front", 262, 605, 26],
  protection: [ROOMS_PLAYER_AID_ID, "back", 81, 808, 60],
  damage: [ROOMS_PLAYER_AID_ID, "back", 470, 659, 44],
} as const;

/** 仅装饰相邻文字。没有本机图或图片加载失败时，保留文字与读屏名称。 */
export function AidIcon({ kind }: { kind: keyof typeof samples }) {
  const [missing, setMissing] = useState(false);
  const [card, side, x, y, width] = samples[kind];
  const entry = art.print && lookupPrintPlayerAidFace(card, side);
  if (!entry || missing) return null;
  return (
    <span className="aid-icon" data-symbol={kind} aria-hidden="true">
      <img
        src={cachedPrintPlayerAidUrl(entry.faceEntry)}
        alt=""
        draggable={false}
        onError={() => setMissing(true)}
        style={{
          width: (552 / width) * 100 + "%",
          left: (0.5 - x / width) * 100 + "%",
          top: (0.5 - y / width) * 100 + "%",
        }}
      />
    </span>
  );
}
