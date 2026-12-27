"use client";
// @local — a file of the tool chat, not a part of its own: the messenger's look of its feed (1.2.0, node step 968-B4)

import type { ReactNode } from "react";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { cn } from "@/lib/utils";
import { ChatAttachments } from "./chat-attachments.client";
import { ChatCardView } from "./chat-card.client";
import { ChatFormView } from "./chat-form.client";
import { ChatKeyboard, keyboardRows } from "./chat-keyboard.client";
import { ChatPhotos, splitPhotos } from "./chat-photo.client";
import { ChatSmallView } from "./chat-small.client";
import { ChatSteps } from "./chat-steps.client";
import type { ChatButton, ChatMessage, ChatQuote, ChatThinking, ChatUi } from "../types/chat";

// ВИД МЕССЕНДЖЕРА (узел 968-B4; Рома 1225 со снимком обычного чата Telegram: «стилизовать наш дизайн под Telegram … сообщения одного
// собеседника сообщения другого собеседника … закругления и какой background … Включая хвостики на углах окошек чатов»).
// Обе стороны в пузырях: человек справа, все остальные голоса слева; хвостик — у последнего пузыря подряд одного голоса; время внутри
// пузыря внизу справа (плавает на последней строке, а не помещается — уходит строкой ниже, как в Telegram); имя голоса слева — над
// первым пузырём подряд; между днями — плашка с датой.
// 🔒 Цвета — только роли: `--chat-in`, `--chat-out`, их `-fg` и `-meta`, `--chat-name`, `--chat-day`; без них — токены темы. Свою
// окраску (и фон под лентой) задаёт место, где лента стоит: инструмент не знает, что он в Telegram.
// 🔒 Хвостик — наш собственный рисунок (кривая в 11×17), не картинка Telegram.

const IN = "group-[.is-assistant]:bg-[var(--chat-in,var(--card))] group-[.is-assistant]:text-[var(--chat-in-fg,var(--card-foreground))]";
const OUT =
  "group-[.is-user]:rounded-2xl group-[.is-user]:px-3 group-[.is-user]:py-1.5 group-[.is-user]:bg-[var(--chat-out,var(--secondary))] group-[.is-user]:text-[var(--chat-out-fg,var(--secondary-foreground))]";

/** Хвостик пузыря: справа у человека, слева у остальных; заливка — цвет своего пузыря. */
function Tail({ out }: { out: boolean }) {
  return (
    <svg
      aria-hidden
      className={cn(
        "absolute bottom-0 h-[17px] w-[11px]",
        out ? "-right-[10px] text-[var(--chat-out,var(--secondary))]" : "-left-[10px] text-[var(--chat-in,var(--card))]",
      )}
      data-chat-tail={out ? "out" : "in"}
      viewBox="0 0 11 17"
    >
      <path d={out ? "M0 0C1 9 5 15 11 17H0Z" : "M11 0C10 9 6 15 0 17H11Z"} fill="currentColor" />
    </svg>
  );
}

/** 1.5.0: облачко того, кто сейчас работает, — входящий пузырь с хвостиком и мерцающей строкой; живое, в ленту не входит. 1.7.0: шаги
 *  (`lines`) — моноширинными строками во всю ширину пузыря, как черновик Telegram; кто работает, сказано в каждой строке. */
export function ChatThinkingBubble({ thinking, large, copy }: { thinking: ChatThinking; large: boolean; copy?: string }) {
  const steps = thinking.lines?.length ? thinking.lines : null;
  return (
    <Message className={cn("mt-2 gap-0", steps ? "w-[96%] max-w-[96%]" : "max-w-[85%]")} data-chat-thinking="" from="assistant">
      <MessageContent className={cn("relative gap-1 overflow-visible rounded-2xl rounded-bl-[4px] px-3 py-1.5", steps && "w-full", IN)}>
        {steps ? <div aria-live="polite" data-block="chat-thinking-steps"><ChatSteps copy={copy} lines={steps} /></div> : (
          <>
            {thinking.who ? (
              <div className="font-semibold text-[length:var(--fs-small)] text-[var(--chat-name,var(--primary))]" data-chat-meta="">{thinking.who}</div>
            ) : null}
            <p aria-live="polite" className={large ? "text-[length:var(--fs-lead)] leading-normal" : "text-sm"}>
              <Shimmer as="span">{thinking.text}</Shimmer>
            </p>
          </>
        )}
        <Tail out={false} />
      </MessageContent>
    </Message>
  );
}

/** 1.8.0: цитата над словами — полоса слева, имя и строка; цвет — имени голоса у входящего, времени у своего пузыря. */
function ChatQuoteView({ quote, out }: { quote: ChatQuote; out: boolean }) {
  return (
    <div
      className={cn(
        "mt-1 mb-0.5 flex min-w-0 flex-col rounded-md border-l-[3px] border-current py-1 pr-2.5 pl-2 text-[length:var(--fs-small)] leading-snug",
        out
          ? "bg-[color-mix(in_oklab,var(--chat-out-meta,var(--primary))_14%,transparent)] text-[var(--chat-out-meta,var(--primary))]"
          : "bg-[color-mix(in_oklab,var(--chat-name,var(--primary))_10%,transparent)] text-[var(--chat-name,var(--primary))]",
      )}
      data-chat-quote=""
    >
      <span className="truncate font-semibold">{quote.title}</span>
      {quote.text ? <span className="truncate text-foreground">{quote.text}</span> : null}
    </div>
  );
}

/** 1.9.0: **жирное** внутри слов, как пишет его Telegram; незакрытые звёздочки остаются как есть. */
function withBold(text: string) {
  return text
    .split(/(\*\*[^*\n]+\*\*|(?<![\p{L}\p{N}_])_[^_\n]+_(?![\p{L}\p{N}_]))/gu)
    .map((t, i) => (i % 2 ? (t[0] === "*" ? <strong className="font-semibold" key={i}>{t.slice(2, -2)}</strong> : <em key={i}>{t.slice(1, -1)}</em>) : t));
}

/** 1.10.0: строки с «> » подряд — одна цитата, остальные — слова, как были. */
function Words({ text, large, stamp }: { text: string; large: boolean; stamp: ReactNode }) {
  const cls = cn("whitespace-pre-wrap break-words", large ? "text-[length:var(--fs-lead)] leading-normal" : "text-sm");
  if (!/^> /m.test(text)) return <p className={cls}>{withBold(text)}{stamp}</p>;
  const parts: { quote: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const quote = line.startsWith("> "), last = parts.at(-1);
    if (last?.quote === quote) last.lines.push(quote ? line.slice(2) : line);
    else parts.push({ quote, lines: [quote ? line.slice(2) : line] });
  }
  return (
    <>
      {parts.map((p, i) => p.quote ? (
        <blockquote className={cn(cls, "my-0.5 rounded-md border-l-[3px] border-[var(--chat-name,var(--primary))] bg-[color-mix(in_oklab,var(--chat-name,var(--primary))_10%,transparent)] py-1 pr-2.5 pl-2")} data-chat-blockquote="" key={i}>{withBold(p.lines.join("\n"))}</blockquote>
      ) : <p className={cls} key={i}>{withBold(p.lines.join("\n"))}</p>)}
      {stamp ? <div className="self-end" data-block="chat-time-under">{stamp}</div> : null}
    </>
  );
}

const PILL = "my-1.5 max-w-[92%] self-center rounded-full bg-[var(--chat-day,color-mix(in_oklab,var(--foreground)_30%,transparent))] px-3 py-1 text-center text-[length:var(--fs-small)] font-medium text-[var(--chat-day-fg,var(--background))]";

/** 1.9.0: тонкая строка посреди ленты — что случилось; со своим путём она ведёт туда. */
function ChatNote({ text, href }: { text: string; href?: string }) {
  return href && /^\/(?!\/)/.test(href) ? <a className={cn(PILL, "hover:opacity-90")} data-chat-note="link" href={href}>{text} ›</a> : <div className={PILL} data-block="chat-note" data-chat-note="">{text}</div>;
}

/** Где кончается и начинается череда одного голоса: другой голос или другой день её рвут. */
function runOf(list: ChatMessage[], i: number) {
  const m = list[i];
  const prev = list[i - 1];
  const next = list[i + 1];
  const same = (a: ChatMessage | undefined) => Boolean(a) && !a!.note && !a!.small && !a!.form && a!.from === m.from && (a!.who ?? "") === (m.who ?? "") && (a!.day ?? "") === (m.day ?? "");
  return { newDay: Boolean(m.day) && m.day !== prev?.day, first: !same(prev), last: !same(next) };
}

export function ChatBubbles({ messages, ui, photos, large, onKey, keysBusy }: {
  messages: ChatMessage[];
  onKey?: (key: ChatButton, message: ChatMessage) => void;
  keysBusy?: boolean;
  ui: ChatUi;
  photos: "tiles" | "large";
  large: boolean;
}) {
  return (
    <>
      {messages.map((m, i) => {
        const { newDay, first, last } = runOf(messages, i);
        const out = m.from === "user";
        const split = photos === "large" ? splitPhotos(m.attachments) : { photos: [], rest: m.attachments ?? [] };
        const time = m.time ?? m.at ?? null;
        const meta = out ? "text-[var(--chat-out-meta,var(--muted-foreground))]" : "text-[var(--chat-in-meta,var(--muted-foreground))]";
        const stamp = time ? (
          <time className={cn("float-right mt-2 ml-2.5 text-[length:var(--fs-eyebrow)] leading-none tabular-nums", meta)} data-chat-time="">{time}</time>
        ) : null;
        // 1.4.0: a message with buttons — the bubble and its keyboard share one width, the wider of the two (Telegram's own rule)
        const keys = keyboardRows(m.buttons, Boolean(onKey));
        const bubble = (
          <MessageContent
            className={cn(
              "relative gap-1 overflow-visible rounded-2xl px-3 py-1.5",
              out ? OUT : IN,
              last && (out ? "group-[.is-user]:rounded-br-[4px]" : "rounded-bl-[4px]"),
              keys.length > 0 && "w-full",
            )}
          >
            {!out && first && (m.who || m.forwardedFrom) ? (
              <div className="font-semibold text-[length:var(--fs-small)] text-[var(--chat-name,var(--primary))]" data-chat-meta="">
                {m.who}
                {m.forwardedFrom ? <span className="block font-normal">{`${ui.forwarded} ${m.forwardedFrom}`}</span> : null}
              </div>
            ) : null}
            {m.quote ? <ChatQuoteView out={out} quote={m.quote} /> : null}
            {m.card ? <ChatCardView card={m.card} large={large} /> : null}
            {m.photoBelow ? null : <ChatPhotos photos={split.photos} />}
            {split.rest.length ? <ChatAttachments items={split.rest} ui={ui} /> : null}
            {m.text ? (
              <Words large={large} stamp={m.photoBelow ? null : stamp} text={m.text} />
            ) : stamp && !m.photoBelow ? (
              <div className="self-end" data-block="chat-time-alone">{stamp}</div>
            ) : null}
            {/* the photo of a card ends the bubble edge to edge, its time lies on it, as in Telegram */}
            {m.photoBelow && split.photos.length ? (
              <div className="relative -mx-3 -mb-1.5 mt-1 overflow-hidden rounded-b-[inherit] [&_img]:max-w-none [&_img]:rounded-none [&_img]:border-0" data-block="chat-photo-below">
                <ChatPhotos photos={split.photos} />
                {time ? <time className="absolute right-2 bottom-2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_55%,transparent)] px-2 py-1 text-[length:var(--fs-eyebrow)] leading-none text-[var(--background)] tabular-nums" data-chat-time="">{time}</time> : null}
              </div>
            ) : null}
            {last ? <Tail out={out} /> : null}
          </MessageContent>
        );
        return (
          <div className="contents" key={m.id}>
            {newDay ? (
              <div
                className="my-2 self-center rounded-full bg-[var(--chat-day,color-mix(in_oklab,var(--foreground)_30%,transparent))] px-2.5 py-0.5 text-[length:var(--fs-small)] font-medium text-[var(--chat-day-fg,var(--background))]"
                data-chat-day=""
              >
                {m.day}
              </div>
            ) : null}
            {m.small ? <ChatSmallView busy={keysBusy} onKey={onKey ? (k => onKey(k, m)) : undefined} small={m.small} /> : m.form ? <ChatFormView busy={keysBusy} form={m.form} onKey={onKey ? (k => onKey(k, m)) : undefined} time={time} /> : m.note ? <ChatNote href={m.note.href} text={m.text ?? ""} /> : <Message className={cn("max-w-[85%] gap-0", first && "mt-2")} data-chat-row="" from={m.from}>
              {keys.length > 0 ? (
                <div className="flex w-fit min-w-[min(15.5rem,100%)] max-w-full flex-col gap-1 group-[.is-user]:ml-auto" data-block="chat-bubble-keys">
                  {bubble}
                  <ChatKeyboard busy={keysBusy} large={large} onKey={onKey ? (k => onKey(k, m)) : undefined} rows={keys} />
                </div>
              ) : bubble}
            </Message>}
          </div>
        );
      })}
    </>
  );
}
