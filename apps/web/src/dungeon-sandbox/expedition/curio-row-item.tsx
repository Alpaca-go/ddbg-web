import { curioEffectLabel } from "../curio-effect-label";
import {
  isNegativeCurioEffect,
  type CurioCard,
  type CurioEffect,
} from "../../../../../packages/data/src/shared/curios/curio";
import { SemanticIconBadge, SemanticTextLine } from "../../shared/semantic-icon-badge";

/**
 * 单条奇物卡效果行：并排展示语义图标卡面行（带悬停规则浮层）与中文结算说明。
 */
export function CurioRowItem({
  row,
  protectedByTorch = false,
}: {
  readonly row: CurioCard["rows"][number];
  readonly protectedByTorch?: boolean;
}) {
  const effect = row.effect as CurioEffect | null;
  const torchProtected = Boolean(effect && protectedByTorch && isNegativeCurioEffect(effect));
  const summary = effect ? curioEffectLabel(effect) : `待确认（${row.reason}）`;

  return (
    <li className="curio-row-item" data-protected={torchProtected}>
      {effect?.type === "status" ? (
        <SemanticIconBadge iconKey={effect.kind} bracketed={false} />
      ) : (
        !effect && (
          <span className="curio-row-item__printed">
            <SemanticTextLine text={row.printed} />
          </span>
        )
      )}
      <span className="curio-row-item__summary">
        {torchProtected ? <s>{summary}</s> : summary}
        {torchProtected && (
          <>
            {" "}
            <SemanticIconBadge
              iconKey="torch_provision"
              suffix="保护 · 已抵消"
              bracketed={false}
              extraHint="抽卡前已使用火把：此负面行将被抵消"
            />
          </>
        )}
      </span>
    </li>
  );
}
