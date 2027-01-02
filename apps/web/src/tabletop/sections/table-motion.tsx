import { useLayoutEffect, useRef } from "react";
import type { GameState } from "@ddbg/engine";
import { useDungeonDisplay } from "../../dungeon-sandbox/store";
import "./table-motion.css";

const flip: Keyframe[] = [
  { transform: "perspective(650px) rotateY(-85deg) scale(.94)", filter: "brightness(.35)" },
  { transform: "perspective(650px) rotateY(4deg)", filter: "brightness(1.15)", offset: 0.82 },
  { transform: "none", filter: "none" },
];
const place: Keyframe[] = [
  { opacity: 0, translate: "0 -18px" },
  { opacity: 1, translate: "0 2px", offset: 0.75 },
  { translate: "0 0" },
];
const glow: Keyframe[] = [
  { filter: "brightness(1)" },
  { filter: "brightness(1.9)", boxShadow: "0 0 10px #ffcb69", offset: 0.3 },
  { filter: "brightness(1)" },
];
function center(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// 每次输入只播放一次。切换预览、读档、撤销和确认整回合时不重新执行。
export function TableMotion({ game }: { game: GameState }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const action = useDungeonDisplay((s) => s.tableAction);
  const speed = useDungeonDisplay((s) =>
    s.diceSpeed === "off"
      ? 0
      : s.quickBattle || s.diceSpeed === "fast"
        ? 0.5
        : s.diceSpeed === "slow"
          ? 1.3
          : 1,
  );
  const stance = useRef(new Map<string, ReturnType<typeof center>>());
  const partyOrder = useRef<string[]>([]);
  const last = useRef<typeof action>(undefined);
  useLayoutEffect(() => {
    const root = anchor.current!.parentElement!;
    const prev = stance.current;
    const previousOrder = partyOrder.current;
    const rows = Array.from(root.querySelectorAll<HTMLElement>(".tt-party [data-party-id]"));
    partyOrder.current = rows.map((row) => row.dataset.partyId!);
    const pawns = Array.from(root.querySelectorAll<HTMLElement>("[data-stance-unit]"));
    stance.current = new Map(pawns.map((el) => [el.dataset.stanceUnit!, center(el)]));
    if (action === last.current) return;
    last.current = action;
    if (
      !action ||
      !("events" in action) ||
      !speed ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const before = action.before.dungeon,
      after = game.dungeon;
    if (!before || !after) return;
    const animations: Animation[] = [];
    function run(el: Element | null, frames: Keyframe[], duration = 510, delay = 0) {
      if (!el) return;
      const animation = el.animate(frames, {
        duration: duration * speed,
        delay: delay * speed,
        easing: "ease-out",
        fill: "backwards",
      });
      animation.id = "table-motion";
      animations.push(animation);
    }
    const q = (selector: string) => root.querySelector(selector);
    const group = (selector: string, frames: Keyframe[]) =>
      root.querySelectorAll(selector).forEach((el, i) => run(el, frames, 400, 95 * i));
    const hero = (id: string) => q('[data-party-id="' + CSS.escape(id) + '"]');
    const gold =
      before.gold !== after.gold || game.battle?.loot?.gold !== action.before.battle?.loot?.gold;
    if (gold) run(q('[data-testid="tabletop-gold"]'), glow);
    if (!before.rest?.used && after.rest?.used) {
      for (const h of after.heroes) {
        const prev = before.heroes.find((p) => p.id === h.id);
        if (prev && (h.stress !== prev.stress || h.wounds !== prev.wounds))
          run(hero(h.id), glow, 900);
      }
    }
    if (action.command.type === "drawHamletEvent") {
      run(q(".town-event-text"), flip);
      for (const r of action.events.flatMap((e) => e.hamletRolls ?? []))
        if (r.cardId) run(hero(r.heroId), glow, 900, 650);
    }
    if (action.command.type === "visitBlacksmith")
      run(
        hero(action.command.actorId)?.querySelector(
          '[data-party-skill="' + CSS.escape(action.command.skillId) + '"]',
        ) ?? null,
        flip,
        710,
      );
    if (action.command.type === "upgradeHamletBuilding")
      run(q('[data-building="' + action.command.building + '"]'), glow, 850);
    if (action.command.type === "rollHamletCaretaker" && after.hamlet?.caretaker)
      run(q('[data-building="' + after.hamlet.caretaker + '"]'), glow);
    if (action.events.some((e) => e.type === "roundStarted")) run(q(".initiative-title"), glow);
    // 按旧顺序在当前布局中找起点，缩放、打开详情或切换场景不产生位移。
    if (
      !!game.battle === !!action.before.battle &&
      rows.length === previousOrder.length &&
      partyOrder.current.every((id) => previousOrder.includes(id))
    ) {
      const slots = rows.map(center);
      rows.forEach((row, index) => {
        const from = previousOrder.indexOf(row.dataset.partyId!);
        if (from === index) return;
        const dy = slots[from]!.y - slots[index]!.y;
        run(
          row,
          [
            { translate: "0 " + dy + "px" },
            {
              translate: (dy > 0 ? 4 : -4) + "px " + dy * 0.5 + "px",
              scale: ".96",
              filter: "brightness(1.25)",
              offset: 0.5,
            },
            { translate: "0 0" },
          ],
          330,
        );
      });
    }
    for (const el of pawns) {
      const from = prev.get(el.dataset.stanceUnit!);
      if (!from || !action.before.battle) continue;
      const to = center(el);
      const dx = from.x - to.x;
      if (Math.abs(dx) > 2)
        run(
          el,
          [
            { translate: dx + "px 0" },
            { translate: dx * 0.5 + "px " + (dx > 0 ? -7 : 7) + "px" },
            { translate: "0 0" },
          ],
          330,
        );
    }
    if (!action.before.battle && !game.battle) {
      if (before.position !== after.position) {
        const node = (id: string) => q('[data-testid="dungeon-node-' + CSS.escape(id) + '"]');
        const a = node(before.position),
          b = node(after.position);
        if (a && b) {
          const from = center(a),
            to = center(b);
          const marker = b.querySelector<SVGGraphicsElement>(
            '[data-testid="tabletop-party-token"]',
          );
          const scale = marker?.getScreenCTM()?.a;
          if (scale)
            run(
              marker,
              [
                { translate: (from.x - to.x) / scale + "px " + (from.y - to.y) / scale + "px" },
                { translate: "0 0" },
              ],
              490,
            );
        }
      }
      for (const room of after.rooms) {
        const prior = before.rooms.find((r) => r.id === room.id);
        if (!room.revealed || !prior) continue;
        const node = q('[data-testid="dungeon-node-' + CSS.escape(room.id) + '"]');
        if (!prior.revealed)
          node
            ?.querySelectorAll(":scope > :not([data-testid=tabletop-party-token])")
            .forEach((el) =>
              run(
                el,
                [
                  { scale: "0 1", filter: "brightness(.5)" },
                  { scale: "1 1", filter: "brightness(1)" },
                ],
                380,
                250,
              ),
            );
        if (room.cleared && !prior.cleared)
          run(node?.querySelector("text:last-child") ?? null, glow, 440, 480);
      }
      if (
        after.roomCards?.active &&
        before.roomCards?.active?.cardId !== after.roomCards.active.cardId
      ) {
        run(q(".briefing-card"), flip);
        run(
          q(".deployment-art"),
          [
            { scale: ".93", opacity: 0.35 },
            { scale: "1", opacity: 1 },
          ],
          560,
        );
      }
      if (action.command.type === "prepareDungeonMonsters") {
        group(".dungeon-monster-deploy-row", place);
        group('.deployment-zone[data-foes="true"] span', place);
      }
      if (after.curio?.active && after.curio.active.cardId !== before.curio?.active?.cardId) {
        run(q('[data-curio-variant="active"] .tt-detail__zoom-btn'), flip);
        group(".curio-row-item", place);
      }
    }
    const old = action.before.battle?.trinkets ?? before.trinkets;
    const pool = game.battle?.trinkets ?? after.trinkets;
    if (pool?.incoming && pool.incoming.cardId !== old?.incoming?.cardId)
      run(q(".paid-item"), flip);
    for (const item of pool?.held ?? []) {
      const prior = old?.held.find((x) => x.cardId === item.cardId);
      if (prior?.heroId !== item.heroId || prior.face !== item.face) run(hero(item.heroId), glow);
    }
    for (const e of action.events) {
      if (e.type === "lootResolved" || e.type === "trinketUsed") run(hero(e.actorId), glow);
      if (e.type === "provisionConsumed") run(hero(e.entityId), glow);
      if (e.explorationStep?.kind === "resolved")
        for (const r of e.explorationStep.results) {
          run(q('[data-die-id="' + CSS.escape(r.id) + '"]'), glow);
          if (r.paid) run(q('[data-supply="' + r.paid + '"]'), glow);
          if (r.wounds || r.stress || r.paid) run(hero(r.heroId), glow);
        }
    }
    const clear = () => animations.forEach((a) => a.cancel());
    const skip = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat && !e.defaultPrevented) clear();
    };
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("keydown", skip);
      clear();
    };
  }, [action, game, speed]);
  return <span ref={anchor} hidden />;
}
