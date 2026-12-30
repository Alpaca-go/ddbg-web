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
import { humanizeChoiceOptionLabel } from "../../shared/choice-display-label";
import { SkillComparison } from "../../tabletop/hero/hero-skills";
import { GrowthSummary } from "./building-services";

type Props = { game: GameState; choice: PendingChoice; choose: (id: string) => void };
type Option = PendingChoice["options"][number];

function OptionButton({
  game,
  option,
  choose,
}: {
  game: GameState;
  option: Option;
  choose: Props["choose"];
}) {
  return (
    <button type="button" onClick={() => choose(option.id)}>
      {playerText(game, humanizeChoiceOptionLabel(option.label, option.id))}
    </button>
  );
}

export function GuildChoice({ game, choice, choose }: Props) {
  const [focus, setFocus] = useState("");
  const [inspect, show] = useState<CardInspectPayload | null>(null);
  const p = choice.actorId && readHeroProfile(game, choice.actorId);
  const selected = choice.options.find((o) => o.id === focus);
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
    <div className="guild-choice">
      {p && <GrowthSummary profile={p} compact />}
      <div className="training-options" hidden={!!(preview && preview.next)}>
        {choice.options.map((option) => {
          const skill = p && p.skills?.find((s) => "upgrade:" + s.base.id === option.id);
          return (
            <div key={option.id}>
              {skill && skill.next && (
                <button
                  type="button"
                  aria-pressed={focus === option.id}
                  aria-label={"比较 " + skill.base.name}
                  onClick={(event) => {
                    previous.current = event.currentTarget;
                    setFocus(option.id);
                  }}
                >
                  <SkillEmblem id={skill.base.id} />
                  <small>比较</small>
                </button>
              )}
              {skill && skill.next ? (
                <button
                  type="button"
                  className="training-upgrade"
                  aria-label={option.label}
                  onClick={() => choose(option.id)}
                >
                  <strong>{skill.base.name}</strong>
                  <span>
                    {toLevel(skill.base.level)} → {toLevel(skill.next.level)} ·{" "}
                    {skill.equipped ? "已装备" : "备用"}
                  </span>
                  <small>升级</small>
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
            <SkillComparison label="当前" skill={preview.base} inspect={show} />
            <SkillComparison label="永久升级后" skill={preview.next} inspect={show} />
          </div>
          <div>
            <button type="button" ref={closeButton} onClick={() => setFocus("")}>
              返回技能列表 <kbd>Esc</kbd>
            </button>
            <button type="button" className="training-upgrade" onClick={() => choose(selected.id)}>
              {selected.label}
            </button>
          </div>
        </section>
      )}
      <CardInspectModal payload={inspect} onClose={() => show(null)} />
    </div>
  );
}

function TrinketEffects({ id, face = "upright" }: { id: string; face?: "upright" | "inverted" }) {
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

export function NomadChoice({ game, choice, choose }: Props) {
  const d = game.dungeon!,
    pool = d.trinkets!;
  const incoming = pool.incoming?.cardId;
  const buying = (pool.display ?? []).filter(() => !incoming);
  const actor = choice.actorId ?? pool.incoming?.actorId;
  const comparing = pool.held.filter((t) => incoming || t.heroId === actor);
  return (
    <div className="market-choice">
      <p>
        共享 {d.gold} 金{actor && " · " + partyName(game, actor)}
      </p>
      {incoming && (
        <div className="paid-item">
          <CoreboxPrintCardFace deck="trinket" cardId={incoming} size="sm" />
          <TrinketEffects id={incoming} />
        </div>
      )}
      {!incoming && (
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
      )}
      <div className="held-comparison">
        <strong>{incoming ? "队伍已装备" : "当前英雄已装备"}</strong>
        {comparing.map((t) => (
          <section key={t.cardId}>
            {incoming && <b>{partyName(game, t.heroId)}</b>}
            <TrinketEffects id={t.cardId} face={t.face} />
          </section>
        ))}
        {!comparing.length && <span>无</span>}
      </div>
      <div className="button-row">
        {choice.options
          .filter((o) => !buying.some((id) => o.id === "buy:" + id))
          .map((o) => (
            <OptionButton key={o.id} game={game} option={o} choose={choose} />
          ))}
      </div>
    </div>
  );
}
