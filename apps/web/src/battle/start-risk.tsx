import type { BattleEntity, BattleState } from "@ddbg/engine";
export function StartRisk({
  hero,
  supplies,
}: {
  hero: BattleEntity;
  supplies: NonNullable<BattleState["provisions"]>;
}) {
  const effects = hero.statusStacks?.filter((s) => s.kind === "bleed" || s.kind === "blight") ?? [];
  if (!effects.length) return null;
  const hp = hero.life === undefined ? undefined : Math.max(0, hero.life - hero.wounds);
  const damage = effects.reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const tools = [...new Set(effects.map((s) => (s.kind === "bleed" ? "bandage" : "potion")))]
    .filter((f) => supplies.some((s) => s.face === f))
    .map((f) => (f === "bandage" ? "绷带清流血" : "药水清腐蚀"));
  return (
    <strong role="alert" className="risk-alert">
      回合开始 · 持续伤害基础 {damage} 点
      {hp === 0
        ? " · 已在死门，再受伤须掷死门骰，可能阵亡"
        : hp !== undefined && damage >= hp
          ? " · 可能进入死门"
          : ""}{" "}
      · {tools.length ? "可先用" + tools.join("、") : "现有补给不能清除此伤害"}
      {hp === 0 && supplies.some((s) => s.face === "food" || s.face === "bandage")
        ? " · 可先检查治疗机会"
        : ""}
    </strong>
  );
}
