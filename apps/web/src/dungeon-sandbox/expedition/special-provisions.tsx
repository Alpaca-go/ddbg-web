import { useState } from "react";
import {
  DUNGEON_HERO_STANCES,
  type GameState,
  type PendingChoice,
  type DungeonState,
  type FormalHeroName,
} from "@ddbg/engine";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { ProvisionIcon, type SupplyFace } from "../../card-art/provision-icon";
import { isSupplyFace, supplyFaces, supplyUses } from "../../shared/provision-groups";
import { provisionLabels } from "../../shared/provision-labels";
import { partyName } from "../../shared/hero-name";
import { stanceLabelZh } from "../../tabletop/tabletop-stance-label";

type Choose = (optionId: string) => void;
type Stock = NonNullable<DungeonState["explorationSetup"]>["provisions"];

/** 只列出引擎给出的常规骰和本次已经取消的骰。此时尚未掷骰。 */
export function lostShipment(game: GameState, choice: PendingChoice, choose: Choose) {
  const d = game.dungeon;
  if (!d || !choice.id.startsWith("dungeon-lost-shipment:")) return null;
  const rows = DUNGEON_HERO_STANCES.map((stance) => {
    const hero = d.heroes.find((h) => h.stance === stance);
    const title = d.battleCatalog?.heroStats.find((s) => s.id === hero?.heroStatId)?.name;
    const dice = [0, 1].map((i) => {
      const id = "dungeon-starting-provision:" + stance + ":" + i;
      const option = choice.options.find((o) => o.id === id);
      return {
        id,
        option,
        index: i + 1,
        omitted: d.startingProvisionOmittedIds?.includes(id),
        wild: d.mode === "radiant" && i === 1,
      };
    });
    return { stance, hero, title, dice };
  });
  if (rows.flatMap((row) => row.dice.filter((die) => die.option)).length !== choice.options.length)
    return null;
  return (
    <div className="shipment-grid">
      {rows.map(({ stance, hero, title, dice }) => {
        const name = hero ? partyName(game, hero.id) : stanceLabelZh(stance);
        return (
          <div key={stance} role="group" aria-label={name + "的常规补给"}>
            <div>
              {title && <HeroPortrait name={title as FormalHeroName} />}
              <strong>{name}</strong>
              <small>{stanceLabelZh(stance)}</small>
            </div>
            {dice.map(({ id, index, omitted, wild, option }) => {
              const kind = wild ? "自选骰" : "随机骰";
              return option ? (
                <button
                  key={id}
                  type="button"
                  aria-label={name + " · " + option.label}
                  onClick={() => choose(option.id)}
                >
                  <span>第 {index} 颗</span>
                  {wild && <ProvisionIcon face="wild" />}
                  {kind}
                </button>
              ) : (
                <span key={id}>{omitted ? kind + "已取消" : "—"}</span>
              );
            })}
          </div>
        );
      })}
      <small>点选要取消的骰子 · 额外奖励骰不受影响</small>
    </div>
  );
}

type Flip = { id: string; to: SupplyFace };
type Die = { id: string; face: SupplyFace; options: Flip[] };

/** 按当前骰面与允许的结果分组。保留每颗骰的真实实例及所有选项。 */
export function supplyExchange(choice: PendingChoice, items: Stock, choose: Choose) {
  const merchant = choice.id.startsWith("dungeon-traveling-merchants:");
  const torch = choice.id.startsWith("dungeon-warm-up-provision-torch:");
  if (!merchant && !torch && !choice.id.startsWith("cove-provision-flip:")) return null;
  const dice = new Map<string, Die>();
  const finish = choice.options.find((o) => o.id === "skip" || o.id === "done");
  if (!finish) return null;
  const prefix = merchant ? "set:" : torch ? "torch:" : "flip:";
  for (const { id } of choice.options) {
    if (id === finish.id) continue;
    if (!id.startsWith(prefix)) return null;
    const sep = id.lastIndexOf(":");
    const to = merchant ? id.slice(sep + 1) : torch ? "torch" : "potion";
    const from = id.slice(prefix.length, merchant ? sep : undefined);
    const item = items.find((p) => p.id === from);
    if (!item || !isSupplyFace(to)) return null;
    const die: Die = dice.get(from) ?? { id: from, face: item.face, options: [] };
    die.options.push({ id, to });
    dice.set(from, die);
  }
  const rows = new Map<string, Die[]>();
  for (const die of dice.values()) {
    const key = die.face + ":" + die.options.map((o) => o.to).join("/");
    const group = rows.get(key) ?? [];
    group.push(die);
    rows.set(key, group);
  }
  return (
    <div className="supply-exchange" data-multiple={merchant}>
      {[...rows]
        .sort((a, b) => supplyFaces.indexOf(a[1][0]!.face) - supplyFaces.indexOf(b[1][0]!.face))
        .map(([key, group]) => (
          <ExchangeRow key={choice.id + key} dice={group} choose={choose} />
        ))}
      <button type="button" onClick={() => choose(finish.id)}>
        {finish.id === "skip" ? "不改骰面" : finish.label}
      </button>
    </div>
  );
}

function ExchangeRow({ dice, choose }: { dice: Die[]; choose: Choose }) {
  const [picked, setPicked] = useState("");
  const die = dice.find((d) => d.id === picked) ?? dice[0]!;
  const label = provisionLabels[die.face];
  const index = dice.indexOf(die) + 1;
  return (
    <div data-face={die.face}>
      <b>
        <ProvisionIcon face={die.face} />
        {die.face === "tool" ? "工具" : label} × {dice.length}
      </b>
      {dice.length > 1 && (
        <select
          aria-label={"选择要改面的" + label}
          value={die.id}
          onChange={(event) => setPicked(event.currentTarget.value)}
        >
          {dice.map((d, i) => (
            <option key={d.id} value={d.id}>
              第 {i + 1} 颗
            </option>
          ))}
        </select>
      )}
      <span aria-hidden="true">→</span>
      <div>
        {die.options.map(({ id, to }) => {
          const same = to === die.face;
          const target = provisionLabels[to];
          return (
            <button
              key={id}
              type="button"
              data-same={same}
              aria-label={"第 " + index + " 颗" + label + (same ? "保持原面" : "改为" + target)}
              title={same ? "骰面不变，仍会提交本次选择" : supplyUses[to]}
              onClick={() => {
                if (!same || window.confirm("这颗" + label + "已经是该面，仍要提交这次选择吗？"))
                  choose(id);
              }}
            >
              <ProvisionIcon face={to} />
              {same ? "原面" : to === "tool" ? "工具" : target}
            </button>
          );
        })}
      </div>
    </div>
  );
}
