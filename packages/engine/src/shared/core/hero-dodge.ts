import { hasQuirk, type PassiveHolder } from "./passive";

export const lightHeroDodgeBonus = (light: number | undefined) => Number(light === 5);

/** 反射类怪癖作用于陷阱攻击，不改变英雄常驻属性。 */
export function trapReflexModifiers(holder: PassiveHolder) {
  return [
    ...(hasQuirk(holder, "Quick Reflexes") ? [{ name: "Quick Reflexes", value: 2 }] : []),
    ...(hasQuirk(holder, "Slow Reflexes") ? [{ name: "Slow Reflexes", value: -2 }] : []),
  ];
}
