export { sameJsonValue } from "../../../../data/src/shared/stable-json";

/** 跨区域确定性字符串比较（按 UTF-16 码元，不依赖宿主 ICU localeCompare）。 */
export function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
