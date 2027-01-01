export function levelLabel(level: number | undefined) {
  return level ? (["I", "II", "III"][level - 1] ?? String(level)) : "";
}
