"use client";
// @local — a file of the tool chat, not a part of its own: what is dealt with already, one thin card in its place (1.11.0, node step 1016)

import type { CSSProperties } from "react";
import { Check, ChevronRight, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatAct, actOf } from "./chat-act.client";
import type { ChatButton, ChatSmall } from "../types/chat";

// ТОНКАЯ КАРТОЧКА (узел 1016; Рома, 2026-12-26, 4778: «вместо этого рисовать на её месте другую карточку … слева очень маленькую [картинку]
// справа название дела в одну линию сколько поместится … Внизу текст вы отметили это»; 4779: «должны превращаться буквально в одну
// малюсенькую карточку»). Большая карточка ждёт человека, тонкая говорит, что с ней он уже разобрался: картинка 36 px, название в одну
// строку, рядом короткое слово, которое не режется, под ним тихая строка. Во всю ширину ленты — иначе строка с секундами не помещается на телефоне 360 px (на 320 px она ещё и мельче).
// 🔒 Слова — потребителя: инструмент не знает ни дела, ни письма, ни часа. `href` — только свой путь (`/…`), как у кнопок; без него
// карточка никуда не ведёт. Стрелка стоит по середине карточки, а не у названия (1017; Рома, 4838). `waits` — тонкая, но ещё ждёт (под ней стоит другая живая карточка): строка цветом имени, а не тихая.
// 1.15.0 (1024): `act` — кнопка справа на месте стрелки («Вернуть»), во всю высоту карточки. Слова рядом с ней уже, поэтому переходят на вторую строку, а не режутся: в них
// сказано, что сделано и на какой день. Ссылка (`href`) тогда лежит на словах, а не на всей карточке: кнопка внутри ссылки не живёт.

const CARD = "my-0.5 flex w-full min-w-0 self-start rounded-xl bg-[var(--chat-in,var(--card))] text-left text-[var(--chat-in-fg,var(--card-foreground))]";
const WORDS = "flex min-w-0 items-center gap-2.5 p-1.5";

/** 1.13.0: the colour of a label, given by the place of the feed; without it — the theme's own. */
const labelOf = (tone: NonNullable<ChatSmall["tone"]>) => ({ "--label": `var(--chat-label-${tone}, var(--primary))` }) as CSSProperties;

export function ChatSmallView({ small, onKey, busy }: { small: ChatSmall; onKey?: (key: ChatButton) => void; busy?: boolean }) {
  const label = small.tone ? labelOf(small.tone) : undefined, act = actOf(small.act, Boolean(onKey)), state = small.waits ? "waits" : "done";
  const card = cn(CARD, label && small.waits && "ring-2 ring-[var(--label)] ring-inset");
  const href = small.href && /^\/(?!\/)/.test(small.href) ? small.href : null;
  const body = (
    <>
      {small.picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- a picture behind the consumer's own locked door: next/image cannot fetch it
        <img alt="" className="size-9 shrink-0 rounded-[0.5rem] bg-muted object-cover" data-block="chat-small-picture" decoding="async" draggable={false} loading="lazy" src={small.picture} />
      ) : small.tone ? (
        <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-[0.5rem] bg-[var(--label)] text-[var(--chat-label-fg,var(--primary-foreground))]", !small.waits && "opacity-55")} data-block="chat-small-label"><Tag className="size-5" /></span>
      ) : (
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[0.5rem] bg-muted text-[length:var(--fs-lead)] text-muted-foreground" data-block="chat-small-sign">
          {small.sign ? small.sign : <Check className="size-5" />}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5" data-block="chat-small-words">
        <span className="flex min-w-0 items-center gap-1" data-block="chat-small-title">
          <span className={cn("min-w-0 flex-1 font-semibold text-[length:var(--fs-body)] leading-tight", act ? "line-clamp-2 break-words" : "truncate")}>{small.title}</span>
          {small.aside ? <span className="shrink-0 text-[length:var(--fs-small)] leading-tight tabular-nums" data-chat-small-aside="">{small.aside}</span> : null}
        </span>
        <span className={cn(act ? "line-clamp-3 text-pretty" : "truncate", "text-[length:var(--fs-small)] leading-tight tabular-nums max-[345px]:text-[length:var(--fs-eyebrow)]", small.waits ? "font-medium text-[var(--chat-name,var(--primary))]" : "text-[var(--chat-in-meta,var(--muted-foreground))]")} data-chat-small-line="">{small.line}</span>
      </span>
      {href && !act ? <ChevronRight aria-hidden className="-mx-1 size-4 shrink-0 opacity-50" /> : null}
    </>
  );
  if (act) {
    return (
      <div className={card} data-block="chat-small" data-chat-small={state} style={label}>
        {href ? <a className={cn(WORDS, "flex-1 rounded-xl pr-0 active:opacity-80")} href={href}>{body}</a> : <div className={cn(WORDS, "flex-1 pr-0")} data-block="chat-small-about">{body}</div>}
        <ChatAct act={act} busy={busy} of={small.title} onKey={onKey} />
      </div>
    );
  }
  return href
    ? <a className={cn(card, WORDS, "pr-3 active:opacity-80")} data-chat-small={state} href={href} style={label}>{body}</a>
    : <div className={cn(card, WORDS, "pr-3")} data-block="chat-small" data-chat-small={state} style={label}>{body}</div>;
}
