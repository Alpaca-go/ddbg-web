import type { BattleState, StatusStack } from "@ddbg/engine";
import { StatusImage } from "../shared/status-tray";
import { AidIcon } from "../card-art/player-aid-icon";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";

type Kind = StatusStack["kind"];
type Change = {
  life: number;
  stress: number;
  effects: { kind: Kind; count: number }[];
  shared: boolean;
};
export type UnitChanges = { individual: Map<string, Change>; pools: Map<string, Change> };
const signed = (n: number) => (n > 0 ? "+" + n : String(n));
function counts(stacks: readonly StatusStack[] = []) {
  const values = new Map<Kind, number>();
  for (const s of stacks) values.set(s.kind, (values.get(s.kind) ?? 0) + 1);
  return values;
}

// 仅比较同一场战斗的两个已提交状态。时长递减不算层数变化，共享生命只标一次。
export function unitChanges(
  before: BattleState | undefined,
  after: BattleState | undefined,
): UnitChanges {
  const changes: UnitChanges = { individual: new Map(), pools: new Map() };
  if (!before || !after || before.roomName !== after.roomName) return changes;
  const health = (u: { life?: number | undefined; wounds: number }) =>
    Math.max(0, (u.life ?? 0) - u.wounds);
  for (const e of after.entities) {
    const prev = before.entities.find(
      (p) =>
        p.id === e.id &&
        p.side === e.side &&
        p.monsterCardId === e.monsterCardId &&
        p.hero === e.hero,
    );
    if (!prev || e.dead) continue;
    const pool = e.oneBodyPoolId;
    const old = pool ? before.oneBodyPools?.[pool] : prev;
    const current = pool ? after.oneBodyPools?.[pool] : e;
    const delta = old && current ? health(current) - health(old) : 0;
    if (pool && delta)
      changes.pools.set(pool, { life: delta, shared: true, effects: [], stress: 0 });
    const life = pool ? 0 : delta;
    const stress = (e.stress ?? 0) - (prev.stress ?? 0);
    const a = counts(prev.statusStacks),
      b = counts(e.statusStacks);
    const effects = [...new Set([...a.keys(), ...b.keys()])]
      .map((kind) => ({ kind, count: (b.get(kind) ?? 0) - (a.get(kind) ?? 0) }))
      .filter((s) => s.count !== 0);
    if (life || stress || effects.length)
      changes.individual.set(e.id, { life, stress, effects, shared: false });
  }
  return changes;
}
export function ChangeNote({ change }: { change: Change | undefined }) {
  if (!change) return null;
  const { life, stress, effects, shared } = change;
  return (
    <span className="unit-change">
      {life !== 0 && (
        <span data-harm={life < 0}>
          {shared ? "" : "生命 "}
          {signed(life)}
        </span>
      )}
      {stress !== 0 && (
        <span data-harm={stress > 0}>
          <AidIcon kind="stress" />
          压力 {signed(stress)}
        </span>
      )}
      {effects.map(({ kind, count }) => {
        const label = (ICON_EFFECT_MAP[kind]?.zh ?? kind) + " " + signed(count) + " 层";
        return (
          <span key={kind} title={label} aria-label={label}>
            <StatusImage kind={kind} compact />
            {signed(count)}
          </span>
        );
      })}
    </span>
  );
}
