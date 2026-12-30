/**
 * 逐个核对这一套牌的归属。未洗牌时未分配的牌隐含在牌堆里。
 * 待入手牌必须已离开一份实际牌堆，不能与持牌、弃牌或陈列重复。
 */
export function completeCardPartition(
  ids: ReadonlySet<string>,
  deck: readonly string[] | null | undefined,
  assigned: readonly (readonly string[])[],
  incoming?: string,
) {
  const seen = new Set<string>();
  for (const group of assigned) {
    for (const id of group) {
      if (!ids.has(id) || seen.has(id)) return false;
      seen.add(id);
    }
  }
  if (deck == null) return incoming === undefined;
  if (incoming !== undefined) {
    if (!ids.has(incoming) || seen.has(incoming)) return false;
    seen.add(incoming);
  }
  if (deck.length + seen.size !== ids.size) return false;
  for (const id of deck) {
    if (!ids.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return true;
}
