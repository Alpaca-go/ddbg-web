/**
 * 数字由旁边的标签读出。起点和终点都来自相同的预览，短色段表示变化量。
 */
export function ResourceTrack({
  kind,
  value,
  limit,
  before = value,
}: {
  kind: "life" | "stress" | "xp";
  value: number;
  limit: number;
  before?: number;
}) {
  if (limit <= 0) return null;
  const clamp = (n: number) => Math.max(0, Math.min(100, (n / limit) * 100));
  const from = clamp(before);
  const to = clamp(value);
  return (
    <span className="resource-track" data-kind={kind} aria-hidden="true">
      <span style={{ width: Math.min(from, to) + "%" }} />
      {from !== to && (
        <span
          data-change={to > from !== (kind === "stress") ? "gain" : "loss"}
          style={{ width: Math.abs(to - from) + "%" }}
        />
      )}
    </span>
  );
}
