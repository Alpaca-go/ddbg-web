import { canonicalSemanticKey } from "../../shared/dictionary/icon-effects";
import type { IconDictionary } from "../../shared/dictionary/schema";
import type { RawFile } from "../../shared/extract/raw";
import { approvedHamletEvents } from "./hamlet-event-rules";
import { hamletEventFileSchema } from "./hamlet-event";

const frontFile = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70x120_Hamelt_Events_FRONT.pdf";
const backFile = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70x120_Hamelt_Events_BACK.pdf";

export function buildHamletEvents(raw: RawFile, dictionary: IconDictionary) {
  if (raw.category !== "hamlet_event" || raw.cards.length !== 16)
    throw new Error("需要完整核心盒村庄事件");
  const keys = new Map(dictionary.icons.map(({ iconId, key }) => [iconId, key]));
  return hamletEventFileSchema.parse({
    schema: "ddbg-hamlet-event-v1",
    cards: raw.cards.map((card) => {
      const front = card.faces.front;
      const approved = approvedHamletEvents[card.id];
      if (
        !approved ||
        card.source_set !== "base" ||
        card.copies !== 1 ||
        front.file !== frontFile ||
        card.faces.back?.file !== backFile ||
        card.faces.back.page !== front.page
      )
        throw new Error(`村庄事件来源或身份漂移：${card.id}`);
      const title = front.lines[0];
      const match = /^\{icon:([a-f0-9]{10})\} ([1-4?]) (.+)$/.exec(title?.text ?? "");
      const badge = front.icons.filter(
        (icon) => !icon.decor && icon.bbox[1] < (title?.bbox[3] ?? 0),
      );
      if (
        !match ||
        badge.length !== 1 ||
        badge[0]?.iconId !== match[1] ||
        match[2] !== String(approved.days ?? "?") ||
        match[3] !== approved.name ||
        !front.spans.some((span) => span.t.trim() === match[2] && span.bbox[1] < title!.bbox[3])
      )
        throw new Error(`村庄事件标题或准备天数漂移：${card.id}`);

      // 正文使用独立字体，风味文字与标题使用装饰字体。
      const effectSpans = front.spans.filter(({ font }) => font.startsWith("Ubuntu"));
      const effectRows = front.lines.filter(({ bbox }) =>
        effectSpans.some((span) => {
          const middle = (span.bbox[1] + span.bbox[3]) / 2;
          return middle >= bbox[1] && middle <= bbox[3];
        }),
      );
      const effectLines = effectRows.map(({ text }) => text);
      const effectIconIds: string[] = [];
      const semantics = Array.from(
        approved.effectText.matchAll(/\{([a-z_0-9]+)\}/g),
        (token) => token[1]!,
      );
      const icons = front.icons.filter((icon) => !icon.decor && icon !== badge[0]);
      const printedEffectText = effectLines
        .join(" ")
        .replace(/\{icon:([a-f0-9]{10})\}/g, (_, iconId: string) => {
          const expected = semantics[effectIconIds.length];
          effectIconIds.push(iconId);
          const rawKey = keys.get(iconId);
          const key = rawKey ? canonicalSemanticKey(rawKey) : undefined;
          const placement = icons.findIndex(
            (icon) =>
              icon.iconId === iconId &&
              effectRows.some(({ bbox }) => icon.bbox[1] < bbox[3] && icon.bbox[3] > bbox[1]),
          );
          if (
            placement < 0 ||
            !expected ||
            (rawKey && !rawKey.startsWith("unknown_") && key !== canonicalSemanticKey(expected))
          )
            throw new Error(`${approved.name}身份或完整效果行漂移：${card.id}`);
          icons.splice(placement, 1);
          return `{${expected}}`;
        });
      if (printedEffectText !== approved.effectText || icons.length)
        throw new Error(`${approved.name}身份或完整效果行漂移：${card.id}`);

      return {
        id: card.id,
        name: approved.name,
        source: { file: front.file, page: front.page },
        dayBadge: { iconId: match[1], printed: match[2], status: "confirmed" },
        days: approved.days,
        printedLines: front.lines.map((line) => line.text),
        effectLines,
        effectIconIds: [...new Set(effectIconIds)],
        permanentlyRemoved: approved.permanentlyRemoved,
        runtime: approved.runtime,
      };
    }),
  });
}
