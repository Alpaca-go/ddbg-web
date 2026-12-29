import { art } from "./private-art";
/** Public URL path served by Vite from the gitignored print cache dir. */
export const PRINT_CARD_ART_PUBLIC_PREFIX = "/print-card-art";

/** Map a print-art relative path to the local cache URL. */
export function printCardArtUrl(pngRel: string): string {
  // 沿用各卡面已有的解码失败占位，无映射时不向服务器发送图片请求。
  if (!art.print) return "data:,";
  return `${PRINT_CARD_ART_PUBLIC_PREFIX}/${pngRel.replace(/^\//, "")}`;
}
