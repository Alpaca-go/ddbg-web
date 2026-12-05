/** Public URL path served by Vite from the gitignored print cache dir. */
export const PRINT_CARD_ART_PUBLIC_PREFIX = "/print-card-art";

/** Map a print-art relative path to the local cache URL. */
export function printCardArtUrl(pngRel: string): string {
  return `${PRINT_CARD_ART_PUBLIC_PREFIX}/${pngRel.replace(/^\//, "")}`;
}
