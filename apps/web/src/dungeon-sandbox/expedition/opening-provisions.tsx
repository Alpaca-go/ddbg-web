import { focusNewDecision } from "./focus-new-decision";
import { CampaignIcon } from "../../card-art/campaign-art";
import { useState, useEffect, useRef } from "react";
import type { FormalHeroName, DungeonState, GameState, PendingChoice } from "@ddbg/engine";
import { ProvisionIcon, type SupplyFace } from "../../card-art/provision-icon";
import { partyName } from "../../shared/hero-name";
import { isSupplyFace, provisionGroups, supplyUses } from "../../shared/provision-groups";
import { provisionLabels } from "../../shared/provision-labels";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import "./provisions.css";

export function isFaceChoice(choice: PendingChoice | null | undefined) {
  return (
    choice?.id.startsWith("dungeon-starting-provisions:") &&
    choice.options.every((o) => isSupplyFace(o.id))
  );
}

function PoolMeter({ total, remaining }: { total: number; remaining: number }) {
  const excess = total + remaining - 16;
  return (
    <div className="supply-meter">
      <div>
        <strong data-testid="dungeon-provision-count">公共补给 {total}/16</strong>
        <span>
          {remaining ? "另有 " + remaining + " 颗待选" : total === 0 ? "等待领取" : "已入池"}
        </span>
        {excess > 0 && <b>超出 {excess} 颗</b>}
      </div>
      <ol aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => (
          <li
            key={index}
            data-fill={index < total ? "full" : index < total + remaining ? "pending" : "empty"}
          />
        ))}
      </ol>
    </div>
  );
}

export function SupplyTray({
  d,
  selection,
}: {
  d: DungeonState;
  selection?: { game: GameState; choice: PendingChoice; choose: (face: string) => void };
}) {
  const tray = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const owner = useTabletopFormalUi()?.currentOwner;
  const previousOwner = useRef(owner);
  const selecting = selection?.choice.id;
  useEffect(() => {
    const handedOver = previousOwner.current && previousOwner.current !== owner;
    previousOwner.current = owner;
    if (!selecting) return;
    if (handedOver && tray.current?.contains(document.activeElement)) {
      title.current?.focus({ preventScroll: true });
      tray.current.scrollIntoView({ block: "nearest" });
    } else focusNewDecision(tray.current);
  }, [selecting, owner]);
  const pool = d.explorationSetup?.provisions ?? [];
  const waiting = !selection && !d.pending && pool.length === 0;
  const { groups, reserved } = provisionGroups(pool);
  const pending = d.startingProvisionChoices ?? [];
  const [hover, setHover] = useState<SupplyFace>();
  const [lastId, setLastId] = useState<string>();
  const added = pool.find((item) => item.id === lastId);
  const id = selection?.choice.actorId;
  const hero = d.heroes.find((h) => h.id === id);
  const name = d.battleCatalog?.heroStats.find((s) => s.id === hero?.heroStatId)?.name;
  const actorName = (actorId: string) =>
    !selection || actorId === "party" ? "全队" : partyName(selection.game, actorId);
  const shown =
    selection?.choice.options.map((o) => groups.find((g) => g.face === o.id)!) ?? groups;
  const count = groups.find((g) => g.face === hover)?.items.length ?? 0;
  return (
    <section
      ref={tray}
      tabIndex={selection ? -1 : undefined}
      className="supply-tray"
      data-waiting={waiting}
      data-compact={!selection && !!d.pending}
      aria-label="开局补给"
      {...(selection ? { "data-testid": "dungeon-pending-choice" } : {})}
    >
      <header>
        <div className="supply-title" aria-live="polite" aria-atomic="true">
          {selection && name ? (
            <HeroPortrait name={name as FormalHeroName} />
          ) : selection ? (
            <ProvisionIcon face="wild" />
          ) : (
            <CampaignIcon name="supplies" />
          )}
          <div>
            <h3 ref={title} tabIndex={-1}>
              {selection
                ? id
                  ? actorName(id) + " · 自选 1 颗"
                  : "选择补给骰面"
                : waiting
                  ? "补给用途"
                  : "开局补给"}
            </h3>
            <span>
              {selection
                ? pending[1]
                  ? pending[1].actorId === id
                    ? "选好后仍由你选择下一颗"
                    : "下一颗由" + actorName(pending[1].actorId) + "选择"
                  : "最后一颗自选骰面"
                : "全队共享 · 每颗只能使用一次"}
            </span>
          </div>
        </div>
        {waiting ? (
          <small className="wild-guide">
            <ProvisionIcon face="wild" /> 掷到自选面可任选 1 种
          </small>
        ) : (
          <PoolMeter total={pool.length} remaining={pending.length} />
        )}
      </header>
      <div className="supply-faces">
        {shown.map(({ face, label, items }) => {
          const body = (
            <>
              <ProvisionIcon face={face} />
              <strong>{face === "tool" ? "工具" : label}</strong>
              {!waiting && <b>× {items.length}</b>}
              <small>{supplyUses[face]}</small>
            </>
          );
          return selection ? (
            <button
              key={face}
              type="button"
              aria-label={label}
              aria-description={supplyUses[face] + "，已有 " + items.length + " 颗，点击增加一颗"}
              data-face={face}
              onFocus={() => setHover(face)}
              onBlur={() => setHover(undefined)}
              onMouseEnter={() => setHover(face)}
              onMouseLeave={() => setHover(undefined)}
              onClick={() => {
                setLastId(pending[0]?.id);
                selection.choose(face);
              }}
            >
              {body}
              <span aria-hidden="true">选取 ＋1</span>
            </button>
          ) : (
            <div key={face}>{body}</div>
          );
        })}
      </div>
      {selection && (
        <div className="supply-tip">
          {added && <b aria-live="polite">已加入{provisionLabels[added.face]} ×1</b>}
          {hover ? (
            <div>
              若选{provisionLabels[hover]} · {count} → {count + 1} 颗
            </div>
          ) : !added ? (
            "选择 1 种补给加入公共池"
          ) : null}
          <span>点选即生效</span>
        </div>
      )}
      {reserved > 0 && (
        <div className="reserved-potions">
          <ProvisionIcon face="potion" />
          净化喷泉 · 任务药水 × {reserved} · 仅可用于净化
        </div>
      )}
    </section>
  );
}

export function DiscardSupplies({
  choice,
  items,
  choose,
}: {
  choice: PendingChoice;
  items: NonNullable<DungeonState["explorationSetup"]>["provisions"];
  choose: (id: string) => void;
}) {
  const { groups, reserved } = provisionGroups(items);
  const [picked, setPicked] = useState<Partial<Record<SupplyFace, string>>>({});
  return (
    <div className="discard-supplies">
      {groups.map(({ face, label, items }) => {
        const options = choice.options.filter((o) => items.some((item) => item.id === o.id));
        const active = options.find((o) => o.id === picked[face]) ?? options[0];
        return (
          active && (
            <section key={face} data-face={face}>
              <b>
                <ProvisionIcon face={face} />
                {label} × {items.length}
              </b>
              {options.length > 1 && (
                <select
                  aria-label={"选择要丢弃的" + label}
                  value={active.id}
                  onChange={(e) => setPicked({ ...picked, [face]: e.currentTarget.value })}
                >
                  {options.map((o, i) => (
                    <option key={o.id} value={o.id}>
                      第 {i + 1} 颗
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                aria-label={"丢弃 1 颗" + label}
                onClick={() => choose(active.id)}
              >
                丢弃 1 颗
              </button>
            </section>
          )
        );
      })}
      {reserved > 0 && <span>任务药水 × {reserved} · 不能丢弃</span>}
    </div>
  );
}
