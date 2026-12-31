import { createContext, useContext, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { GameState } from "@ddbg/engine";
import { DungeonQuestMapFrame } from "../dungeon-map/dungeon-quest-map-frame";
import "./exploration-stage.css";

// 选择与预览由同一个待选决定生成。普通面板和沙盒仍在原处渲染。
export const ExplorationStage = createContext<HTMLDivElement | null>(null);

export function OnStage({ children }: { children: ReactNode }) {
  const host = useContext(ExplorationStage);
  return host ? createPortal(children, host) : children;
}

export function RouteReview({ game }: { game: GameState }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const d = game.dungeon!;
  const route =
    d.exploration?.from === d.position
      ? d.position + " → " + d.exploration.to + " · 未抵达"
      : "当前房间 " + d.position;
  return (
    <>
      <button
        type="button"
        className="route-review"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <strong>{route}</strong> 查看探索地图
      </button>
      <dialog className="route-map" aria-label="查看探索地图" ref={dialog}>
        <header>
          <strong>{route}</strong>
          <button type="button" onClick={() => dialog.current?.close()}>
            返回结算
          </button>
        </header>
        <div className="tt-formal-exploration__map-slab">
          <DungeonQuestMapFrame game={game} map={d.layout} preview={false} />
        </div>
      </dialog>
    </>
  );
}
