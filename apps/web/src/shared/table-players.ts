import { create } from "zustand";

export type TablePlayers = { names: string[]; owners: number[] };

export function assignOwner(table: TablePlayers, seat: number, player: number) {
  return table.owners.map((owner, i) =>
    i === seat
      ? player
      : table.names.length === 4 && owner === player
        ? table.owners[seat]!
        : owner,
  );
}
const key = "ddbg.table-players";
export function splitSeats(count: number, previous?: TablePlayers): TablePlayers {
  return {
    names: Array.from({ length: count }, (_, i) => previous?.names[i] ?? "玩家 " + (i + 1)),
    owners: [0, 1, 2, 3].map((i) => i % count),
  };
}
export function validPlayers(value: unknown): value is TablePlayers {
  const p = value as Partial<TablePlayers> | null;
  return (
    !!p &&
    Array.isArray(p.names) &&
    p.names.length > 0 &&
    p.names.length <= 4 &&
    p.names.every((s) => typeof s === "string" && s.trim() && s.length <= 12) &&
    new Set(p.names.map((s) => s.trim())).size === p.names.length &&
    Array.isArray(p.owners) &&
    p.owners.length === 4 &&
    p.owners.every((n) => Number.isInteger(n) && n >= 0 && n < p.names!.length) &&
    new Set(p.owners).size === p.names.length
  );
}
function read() {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (validPlayers(saved)) return saved;
  } catch {
    /* 无存储权限时保留本页设置。 */
  }
  return splitSeats(1);
}
export const usePlayers = create<{ table: TablePlayers; apply: (table: TablePlayers) => void }>(
  (set) => ({
    table: read(),
    apply(table) {
      if (!validPlayers(table)) return;
      set({ table });
      try {
        if (table.names.length === 1) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, JSON.stringify(table));
      } catch {
        /* 本页仍能使用。 */
      }
    },
  }),
);

export function seatOwner(table: TablePlayers, seat: number) {
  const owner = table.owners[seat];
  return table.names.length > 1 && owner !== undefined ? table.names[owner] : undefined;
}
