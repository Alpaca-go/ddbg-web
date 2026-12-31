const order = ["aggressive", "defensive", "ranged", "support"];
export function byStance<T extends { readonly stance?: string | undefined }>(heroes: readonly T[]) {
  return [...heroes].sort(
    (a, b) => order.indexOf(a.stance ?? "support") - order.indexOf(b.stance ?? "support"),
  );
}
