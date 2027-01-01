import { useState, useRef, useEffect } from "react";
import {
  nomadWagonBuyPrice,
  readHeroProfile,
  type GameState,
  type PendingChoice,
} from "@ddbg/engine";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { SkillEmblem } from "../../card-art/skill-emblem";
import { lookupTrinketHalfRule } from "../../shared/card-rule-catalog";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { SemanticSegmentsLines } from "../../shared/semantic-icon-badge";
import { partyName, playerText } from "../../shared/hero-name";
import { byStance } from "../../shared/party-order";
import { humanizeChoiceOptionLabel } from "../../shared/choice-display-label";
import { SkillComparison } from "../../tabletop/hero/hero-skills";
import { GrowthSummary } from "./building-services";

type Props = { game: GameState; choice: PendingChoice; choose: (id: string) => void };
type Option = PendingChoice["options"][number];

const isDiscard = (o: Option) => o.id === "discard-new" || o.id.startsWith("discard:");
function OptionButton({
  game,
  option,
  choose,
  caption,
}: {
  game: GameState;
  option: Option;
  choose: Props["choose"];
  caption?: string;
}) {
  const label = playerText(game, humanizeChoiceOptionLabel(option.label, option.id));
  const discard = isDiscard(option);
  const d = game.dungeon,
    incoming = d?.trinkets?.incoming;
  const paid =
    d?.pending?.id.startsWith("hamlet-nomad:equip:") &&
    incoming &&
    d.trinkets?.cards.find((c) => c.id === incoming.cardId);
  return (
    <button
      type="button"
      aria-label={label}
      className={discard ? "discard-trinket" : undefined}
      onClick={() => {
        if (
          discard &&
          !window.confirm(
            label +
              "？" +
              (paid && option.id === "discard-new"
                ? "已付 " + nomadWagonBuyPrice(d!, paid.level) + " 金，弃置不退款，本次访问结束。"
                : "弃置后无法撤回。"),
          )
        )
          return;
        choose(option.id);
      }}
    >
      {caption ?? label}
    </button>
  );
}

export function GuildChoice({ game, choice, choose }: Props) {
  const [focus, setFocus] = useState("");
  const [inspect, show] = useState<CardInspectPayload | null>(null);
  const p = choice.actorId && readHeroProfile(game, choice.actorId);
  const selected = choice.options.find((o) => o.id === focus);
  const free = choice.id.startsWith("hamlet-guild-training:");
  const preview = selected && p && p.skills?.find((s) => "upgrade:" + s.base.id === selected.id);
  const closeButton = useRef<HTMLButtonElement>(null);
  const previous = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (focus) {
      closeButton.current?.focus();
    } else if (previous.current) {
      previous.current.focus();
      previous.current = null;
    }
  }, [focus]);
  const toLevel = (n: number) => ["I", "II", "III"][n - 1] ?? n;
  return (
    <div
      className="guild-choice"
      onClickCapture={(e) => {
        if (e.detail > 1) e.stopPropagation();
      }}
    >
      {!free && p && <GrowthSummary profile={p} compact />}
      {free && <p>本次免费永久升级一招 · 备用技能升级后仍需手动装备</p>}
      <div className="training-options" hidden={!!(preview && preview.next)}>
        {choice.options.map((option) => {
          const skill = p && p.skills?.find((s) => "upgrade:" + s.base.id === option.id);
          return (
            <div key={option.id}>
              {skill && skill.next ? (
                <button
                  type="button"
                  className="training-upgrade"
                  aria-label={"比较 " + skill.base.name}
                  onClick={(event) => {
                    previous.current = event.currentTarget;
                    setFocus(option.id);
                  }}
                >
                  <SkillEmblem id={skill.base.id} />
                  <strong>{skill.base.name}</strong>
                  <span>
                    {toLevel(skill.base.level)} → {toLevel(skill.next.level)} ·{" "}
                    {skill.equipped ? "已装备" : "备用"}
                  </span>
                  <small>比较</small>
                </button>
              ) : (
                <OptionButton game={game} option={option} choose={choose} />
              )}
            </div>
          );
        })}
      </div>
      {selected && preview && preview.next && (
        <section
          className="training-detail"
          aria-label="技能升级对比"
          onKeyDown={(event) => {
            if (event.key !== "Escape" || inspect || event.defaultPrevented) return;
            event.preventDefault();
            setFocus("");
          }}
        >
          <div className="skill-split">
            <SkillComparison compareStats label="当前" skill={preview.base} inspect={show} />
            <SkillComparison compareStats label="永久升级后" skill={preview.next} inspect={show} />
          </div>
          <div>
            <button type="button" ref={closeButton} onClick={() => setFocus("")}>
              返回技能列表 <kbd>Esc</kbd>
            </button>
            <button
              type="button"
              className="training-upgrade"
              aria-label={selected.label}
              onClick={() => choose(selected.id)}
            >
              {free ? "确认免费升级" : "确认支付"} · {selected.label}
            </button>
          </div>
        </section>
      )}
      <CardInspectModal payload={inspect} onClose={() => show(null)} />
    </div>
  );
}

export function TrinketEffects({
  id,
  face = "upright",
}: {
  id: string;
  face?: "upright" | "inverted";
}) {
  const rule = lookupTrinketHalfRule(id, face);
  return rule ? (
    <div className="market-rule">
      <strong>
        {rule.name} · {face === "inverted" ? "倒置面" : "正面"}
      </strong>
      <SemanticSegmentsLines lines={rule.effectLines} />
    </div>
  ) : null;
}

function AssignTrinket({ game, choice, choose }: Props) {
  const d = game.dungeon!;
  const pool = d.trinkets!;
  const incoming = pool.incoming!.cardId;
  const [selected, select] = useState<string>();
  const old = pool.held.find((t) => t.cardId === selected);
  const discardNew = choice.options.find((o) => o.id === "discard-new");
  const paid =
    choice.id.startsWith("hamlet-nomad:equip:") && pool.cards.find((c) => c.id === incoming);
  const optionsFor = (id: string) =>
    choice.options.filter(
      (o) => o.id === "discard:" + id || o.id.startsWith("transfer:" + id + ":"),
    );
  return (
    <div className="market-choice assign-trinket">
      <section className="paid-item" aria-label="新饰品">
        <CoreboxPrintCardFace deck="trinket" cardId={incoming} />
        <TrinketEffects id={incoming} />
        <TrinketEffects id={incoming} face="inverted" />
        {paid && (
          <strong>
            已付 {nomadWagonBuyPrice(d, paid.level)} 金 · 余 {d.gold} 金
          </strong>
        )}
      </section>
      <section className="gear-party" aria-label="队伍装备与空槽">
        <header>队伍已装备 · 点旧饰品查看转交或弃置选项</header>
        {byStance(d.heroes)
          .filter((h) => !h.dead)
          .map((h) => {
            const items = pool.held.filter((t) => t.heroId === h.id);
            const free = Math.max(0, (h.level ?? 1) - items.length);
            const equip = choice.options.find((o) => o.id === "equip:" + h.id);
            return (
              <div className="gear-owner" key={h.id}>
                <div>
                  <strong>{partyName(game, h.id)}</strong>
                  <small>{free ? "空槽 " + free : "已满"}</small>
                </div>
                <div>
                  {!items.length && <span>未装备</span>}
                  {items.map((item) => {
                    const name = pool.cards.find((c) => c.id === item.cardId)!.name;
                    const rule = lookupTrinketHalfRule(item.cardId, item.face);
                    return (
                      <div key={item.cardId} className="gear-held">
                        <button
                          type="button"
                          aria-expanded={old === item}
                          disabled={!optionsFor(item.cardId).length}
                          onClick={() => select(old === item ? undefined : item.cardId)}
                        >
                          {name} · {item.face === "inverted" ? "倒置" : "正面"}{" "}
                          {old === item ? "▴" : "▾"}
                        </button>
                        {rule && <SemanticSegmentsLines lines={rule.effectLines} />}
                      </div>
                    );
                  })}
                </div>
                {equip && (
                  <OptionButton
                    game={game}
                    option={equip}
                    choose={choose}
                    caption={"给" + partyName(game, h.id) + "装备"}
                  />
                )}
              </div>
            );
          })}
        {old && (
          <section className="gear-transfer" aria-label="处置旧饰品">
            <strong>
              {partyName(game, old.heroId)} · {pool.cards.find((c) => c.id === old.cardId)?.name}
            </strong>
            <div className="button-row">
              {optionsFor(old.cardId)
                .sort((a, b) => Number(isDiscard(a)) - Number(isDiscard(b)))
                .map((o) => (
                  <OptionButton
                    key={o.id}
                    game={game}
                    option={o}
                    caption={
                      isDiscard(o)
                        ? "弃置这件旧饰品"
                        : "交给" +
                          partyName(game, o.id.slice(("transfer:" + old.cardId + ":").length))
                    }
                    choose={(id) => {
                      select(undefined);
                      choose(id);
                    }}
                  />
                ))}
            </div>
          </section>
        )}
        {discardNew && (
          <footer>
            <span>{paid ? "弃置不退款，本次访问结束" : "弃置后无法撤回"}</span>
            <OptionButton game={game} option={discardNew} choose={choose} />
          </footer>
        )}
      </section>
    </div>
  );
}

export function NomadChoice({ game, choice, choose }: Props) {
  const d = game.dungeon!,
    pool = d.trinkets!;
  const incoming = pool.incoming?.cardId;
  if (incoming)
    return <AssignTrinket key={choice.id} game={game} choice={choice} choose={choose} />;
  const buying = pool.display ?? [];
  const leave = choice.options.find((o) => o.id === "leave");
  const actor = choice.actorId ?? pool.incoming?.actorId;
  const comparing = pool.held;
  return (
    <div className="market-choice">
      <header className="market-balance">
        <strong>
          共享 {d.gold} 金{actor && " · " + partyName(game, actor)}
        </strong>
        <span>
          可用槽位 ·{" "}
          {byStance(d.heroes)
            .filter((h) => !h.dead)
            .map(
              (h) =>
                partyName(game, h.id) +
                " " +
                Math.max(0, (h.level ?? 1) - pool.held.filter((t) => t.heroId === h.id).length),
            )
            .join("　")}
        </span>
        {leave && <OptionButton game={game} option={leave} choose={choose} />}
      </header>
      <div className="market-shelf" data-testid="nomad-display">
        {!buying.length && <p>已售空，不补货</p>}
        {buying.map((id) => {
          const card = pool.cards.find((c) => c.id === id)!;
          const price = nomadWagonBuyPrice(d, card.level);
          const option = choice.options.find((o) => o.id === "buy:" + id);
          return (
            <section key={id}>
              <CoreboxPrintCardFace
                deck="trinket"
                cardId={id}
                size="sm"
                label={
                  card.name +
                  " " +
                  ["I", "II", "III"][card.level - 1] +
                  "（" +
                  (card.verification.unverified ? "待核实" : price + " 金") +
                  "）"
                }
              />
              <TrinketEffects id={id} />
              <details>
                <summary>查看翻面代价</summary>
                <TrinketEffects id={id} face="inverted" />
              </details>
              {option ? (
                <>
                  <p>购后余 {d.gold - price} 金</p>
                  <OptionButton game={game} option={option} choose={choose} />
                </>
              ) : (
                <p>
                  {card.verification.unverified
                    ? "未核实，暂不可购买"
                    : d.gold < price
                      ? "金币不足"
                      : "当前不可购买"}
                </p>
              )}
            </section>
          );
        })}
      </div>
      <div className="held-comparison">
        <strong>队伍已装备</strong>
        {comparing.map((t) => (
          <section key={t.cardId}>
            <b>{partyName(game, t.heroId)}</b>
            <TrinketEffects id={t.cardId} face={t.face} />
          </section>
        ))}
        {!comparing.length && <span>无</span>}
      </div>
      <div className="button-row">
        {choice.options
          .filter((o) => o !== leave && !buying.some((id) => o.id === "buy:" + id))
          .map((o) => (
            <OptionButton key={o.id} game={game} option={o} choose={choose} />
          ))}
      </div>
    </div>
  );
}
