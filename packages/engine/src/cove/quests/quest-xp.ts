/** 印刷 XP：按任务计数，不按清目标房数。 */
export function coveSampleXpFromWounds(woundCount: number, roomsPerXp: number): number {
  return Math.min(3, Math.floor(woundCount / roomsPerXp));
}

export function coveUnitXpFromCount(count: number, roomsPerXp: number): number {
  return Math.min(3, count * roomsPerXp);
}
