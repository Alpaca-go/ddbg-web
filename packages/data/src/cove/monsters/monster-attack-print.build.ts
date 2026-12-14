/** 经表 B → 表 A 归类后的 Cove 怪物技能语义效果签名（构建时核对）。 */
export const COVE_ATTACK_SIGNATURES: Readonly<Partial<Record<string, readonly string[]>>> = {
  "monster_medium:cove:p001:1": ["{self_effects}Self{shuffle}Push1{target_effects}{stress}+1"],
  "monster_medium:cove:p001:2": ["{target_effects}{heal}{heal}9,{buff}2t"],
  "monster_medium:cove:p004:1": ["{target_effects}{stress}+1"],
  "monster_medium:cove:p004:2": [
    "{self_effects}Self{shuffle}Pull1,{target_effects}{stress}+1",
    "afterresolvingtheattack:{amount}{wound}",
  ],
  "monster_medium:cove:p010:1": ["{target_effects}{stun}1t,{debuff}1t,{disease}"],
  "monster_medium:cove:p010:2": ["{target_effects}2{bleed}2t,{debuff}2t,{disease}"],
  "monster_medium:cove:p013:1": ["{target_effects}{debuff}2t,{disease}"],
  "monster_medium:cove:p016:1": ["{target_effects}2{bleed}2t"],
  "monster_medium:cove:p016:2": ["{self_effects}Self{guard}1t,{buff}2t"],
  "monster_medium:cove:p020:1": [
    "{self_effects}Self{shuffle}Pull2{target_effects}{debuff}2t,{stress}+2",
  ],
  "monster_medium:cove:p020:2": [
    "{self_effects}Self{shuffle}Push2{target_effects}{stress}+1,{negative_quirk}",
  ],
  "monster_large:cove:p001:1": ["{target_effects}3{bleed}3t,{debuff}2t"],
  "monster_large:cove:p001:2": ["{target_effects}{stun}1t,{shuffle}Push3"],
  "monster_large:cove:p002:1": ["{target_effects}3{bleed}3t,{debuff}2t"],
  "monster_large:cove:p002:2": ["{target_effects}{stun}1t,{shuffle}Push3"],
};
