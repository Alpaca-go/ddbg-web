import { printIcon, printSourceIcon } from "../../shared/print-icons";

/** R-COVE-230：印刷效果签名（构建时核对；语义效果另按词典裁定）。 */
export const COVE_ATTACK_SIGNATURES: Readonly<Partial<Record<string, readonly string[]>>> = {
  "monster_medium:cove:p001:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:22")}}Self{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:19")}}Push1{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:23")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:20")}}+1`,
  ],
  "monster_medium:cove:p001:2": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:23")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:27")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:29")}}9,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:28")}}2t`,
  ],
  "monster_medium:cove:p004:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:18")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:17")}}+1`,
  ],
  "monster_medium:cove:p004:2": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:33")}}Self{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:29")}}Pull1,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:18")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:17")}}+1`,
    `afterresolvingtheattack:{amount}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:32")}}`,
  ],
  "monster_medium:cove:p010:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:21")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:11")}}1t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:19")}}1t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:20")}}`,
  ],
  "monster_medium:cove:p010:2": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:21")}}2{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:28")}}2t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:29")}}2t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:20")}}`,
  ],
  "monster_medium:cove:p013:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p013:front:26")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p013:front:24")}}2t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p013:front:25")}}`,
  ],
  "monster_medium:cove:p016:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:26")}}2{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:25")}}2t`,
  ],
  "monster_medium:cove:p016:2": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:33")}}Self{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:31")}}1t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:30")}}2t`,
  ],
  "monster_medium:cove:p020:1": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:24")}}Self{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:20")}}Pull2{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:25")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:21")}}2t,{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:22")}}+2`,
  ],
  "monster_medium:cove:p020:2": [
    `{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:24")}}Self{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:38")}}Push2{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:25")}}{${printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:22")}}+1,{${printIcon("negative_quirk", 1245)}}`,
  ],
  "monster_large:cove:p001:1": [
    `{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:36")}}3{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:33")}}3t,{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:34")}}2t`,
  ],
  "monster_large:cove:p001:2": [
    `{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:36")}}{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:8")}}1t,{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:35")}}Push3`,
  ],
  "monster_large:cove:p002:1": [
    `{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:36")}}3{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:33")}}3t,{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:34")}}2t`,
  ],
  "monster_large:cove:p002:2": [
    `{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:36")}}{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:8")}}1t,{${printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:35")}}Push3`,
  ],
};
