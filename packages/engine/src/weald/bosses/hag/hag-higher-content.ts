import printed from "../../../../../data/normalized/extension/weald/hag_higher.json";
import { wealdHagHigherContentSchema } from "../../../../../data/src/weald/bosses/hag/hag-higher";

/** 无战斗／注册器依赖的核准目录叶模块。 */
export const WEALD_HAG_HIGHER_CONTENT = wealdHagHigherContentSchema.parse(printed);

export function hagHigherPrintedFaceForRuntimeId(id: string) {
  return WEALD_HAG_HIGHER_CONTENT.cards
    .flatMap((card) => card.faces)
    .find((face) => face.role === "hag" && face.rawId === id);
}
