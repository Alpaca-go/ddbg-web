import { useState, type CSSProperties } from "react";
import { art } from "./private-art";
import type { ExplorationFace } from "../../../../packages/data/src/shared/exploration";
import type { provisionLabels } from "../shared/provision-labels";
import "./provision-icon.css";

export type SupplyFace = keyof typeof provisionLabels;
const sheet =
  "/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_01_DD_DICE_COREBOX_DD_COREBOX_DICE_D6_Provision.pdf_p001.png";
// D6 Provision p1 展开图 534 × 809，按各面中心裁去外侧刀线。只用于显示。
const glyphs = {
  food: [266, 360, 0, "食", "#e7c68e"],
  bandage: [266, 612, 0, "绷", "#ffaaa0"],
  potion: [266, 486, 90, "药", "#95d5af"],
  torch: [140, 360, 0, "火", "#ffc063"],
  tool: [392, 360, 0, "铲", "#b3c9e1"],
  wild: [266, 234, -90, "选", "#ffe2a1"],
} as const;

export function ProvisionIcon({ face }: { face: SupplyFace | "wild" }) {
  return <DieSymbol face={face} coordinates={glyphs[face]} src={sheet} width={534} height={809} />;
}

// DD_COREBOX_DICE_D6_Exploration p1，方向对照 PLAYER_AIDS_BACK p1 的 Exploration。
const explorationSheet =
  "/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_01_DD_DICE_COREBOX_DD_COREBOX_DICE_D6_Exploration.pdf_p001.png";
type Coordinates = readonly [number, number, number, string, string];
const explorationFaces = {
  curio: [267, 199, 0, "奇", "#efc274"],
  rubble: [141, 325, 0, "石", "#d6b794"],
  hunger: [393, 325, -90, "饥", "#ecc171"],
  trap: [267, 451, 0, "陷", "#ff8670"],
  darkness: [267, 577, 90, "暗", "#d4b5ea"],
} as const satisfies Record<Exclude<ExplorationFace, "blank">, Coordinates>;

export function ExplorationIcon({ face }: { face: ExplorationFace }) {
  if (face === "blank") return <span className="provision-symbol die-blank" aria-hidden="true" />;
  return (
    <DieSymbol
      face={face}
      coordinates={explorationFaces[face]}
      src={explorationSheet}
      width={548}
      height={762}
    />
  );
}

function DieSymbol({
  face,
  coordinates,
  src,
  width,
  height,
}: {
  face: string;
  coordinates: Coordinates;
  src: string;
  width: number;
  height: number;
}) {
  const [failed, setFailed] = useState(false);
  const [x, y, rotation, label, tint] = coordinates;
  const tileSize = 114;
  return (
    <span
      aria-hidden="true"
      className={src === explorationSheet ? "provision-symbol die-exploration" : "provision-symbol"}
      data-face={face}
      style={{ "--supply-tint": tint } as CSSProperties}
    >
      {art.print && !failed ? (
        <img
          src={src}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
          style={{
            width: (width / tileSize) * 100 + "%",
            left: (0.5 - x / tileSize) * 100 + "%",
            top: (0.5 - y / tileSize) * 100 + "%",
            transformOrigin: (x / width) * 100 + "% " + (y / height) * 100 + "%",
            transform: "rotate(" + rotation + "deg)",
          }}
        />
      ) : (
        <b>{label}</b>
      )}
    </span>
  );
}
