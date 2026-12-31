import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  canUpgradeHamletBuilding,
  hamletUpgradeCost,
  recoveryBuildingLevel,
  type GameState,
  type upgradableBuildings,
} from "@ddbg/engine";
import { buildingLabels } from "../labels";
import type { DungeonDispatch } from "../view-props";

type Building = (typeof upgradableBuildings)[number];

/** 核心规格 §4.5（规则书 33–34 页）。价格由引擎按本次战役计算。 */
export function buildingBenefit(building: Building, rank: number) {
  if (rank >= 3) return;
  const benefits = {
    abbey: ["新增获得正面怪癖", "移除怪癖降价，新增减压服务"],
    sanitarium: ["基础治疗提高至 7 或 14", "基础治疗提高至 9 或 18"],
    tavern: ["新增减压 9", "新增治疗和移除疾病"],
    survivalist: ["可选 2 颗补给骰", "可选 3 颗，1 颗免费"],
    blacksmith: ["下次任务可将技能临时强化至 III 级", "强化技能时额外获得 1 颗补给骰"],
    nomadWagon: ["陈列新增 II 级饰品", "陈列新增 III 级饰品"],
    stagecoach: ["增加 1 枚等待英雄代币", "增加 1 枚等待英雄代币"],
  };
  return benefits[building][rank - 1];
}

export function BuildingUpgrade({
  game,
  building,
  send,
  children,
  className,
}: {
  game: GameState;
  building: Building;
  send: DungeonDispatch;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const d = game.dungeon!;
  const name = buildingLabels[building];
  const rank = recoveryBuildingLevel(d, building);
  const cost = hamletUpgradeCost(building, d);
  const allowed = canUpgradeHamletBuilding(game, building);
  const levels = ["I", "II", "III"];
  // 连按不能从打开报价直接进入支付。价格、余额或等级变化时旧报价失效。
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={className}
        disabled={!allowed}
        onKeyDown={(e) => {
          if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
        }}
        onClick={(e) => {
          if (e.detail <= 1) dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      {allowed &&
        typeof document !== "undefined" &&
        createPortal(
          <dialog
            key={[building, rank, d.gold, cost].join("/")}
            className="building-quote"
            ref={dialog}
            aria-label={`升级${name}`}
            onClickCapture={(e) => {
              // 紧凑窗口内，原按钮可能恰好位于取消或支付键下方。
              if (e.detail > 1) e.stopPropagation();
            }}
            onKeyDown={(e) => {
              if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
            }}
          >
            <h2>
              {name} {levels[rank - 1]} → {levels[rank]}
            </h2>
            <p>{buildingBenefit(building, rank)}</p>
            <p>
              共享金币{" "}
              <strong>
                {d.gold} → {d.gold - cost}
              </strong>{" "}
              · 不消耗英雄行动
            </p>
            <footer>
              <button type="button" onClick={() => dialog.current?.close()}>
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!dialog.current?.open) return;
                  dialog.current.close();
                  send({ type: "upgradeHamletBuilding", building });
                }}
              >
                确认支付 {cost} 金
              </button>
            </footer>
          </dialog>,
          document.body,
        )}
    </>
  );
}
