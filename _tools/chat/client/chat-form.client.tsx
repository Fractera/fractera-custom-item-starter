"use client";
// @local — a file of the tool chat, not a part of its own: the card that waits for the person's word on something ready (1.12.0, node step 1015)

import { ChevronRight, Mail } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatButton, ChatForm } from "../types/chat";

// КАРТОЧКА, КОТОРАЯ ЖДЁТ СЛОВА (узел 1015, согласованные экраны 11 и 13; Рома, 2026-12-26, 4773: «в шапке ответы письма должно быть с каким планом
// и действиям он связан с возможностью туда перейти»; 4776). Не реплика, а готовая вещь во всю ширину ленты: чья она и когда, вопрос, строки «имя — значение»
// (со своим путём строка ведёт туда), сам текст и под ним его смысл, кнопки внутри — первая главная, под ней остальные.
// 🔒 Слова и пути — потребителя: инструмент не знает, что это письмо. `href` — только свой путь (`/…`). Кнопка с `press` отдаётся потребителю (`onKey`); карточка,
// с которой разобрались, рисуется тонкой (`small`), а не этой.

const own = (href?: string | null) => (href && /^\/(?!\/)/.test(href) ? href : null);
const ROW = "flex min-h-11 min-w-0 items-center gap-3 px-3.5 py-2 text-[length:var(--fs-body)]";

export function ChatFormView({ form, time, onKey, busy }: { form: ChatForm; time?: string | null; onKey?: (key: ChatButton) => void; busy?: boolean }) {
  const keys = (form.keys ?? []).filter((k) => k.label.trim() && (k.press ? Boolean(onKey) : own(k.href)));
  return (
    <section aria-label={form.title} className="my-1.5 flex w-full min-w-0 flex-col self-start overflow-hidden rounded-2xl bg-[var(--chat-in,var(--card))] text-[var(--chat-in-fg,var(--card-foreground))]" data-block="chat-form">
      <header className="flex min-w-0 items-center justify-between gap-3 bg-[color-mix(in_oklab,var(--chat-name,var(--primary))_16%,var(--chat-in,var(--card)))] p-2" data-block="chat-form-head">
        <span className="flex min-w-0 items-center gap-1.5 rounded-lg bg-[var(--chat-in,var(--card))] px-2.5 py-1 text-[length:var(--fs-small)]">
          <Mail aria-hidden className="size-4 shrink-0 opacity-70" />
          <span className="truncate">{form.from}</span>
        </span>
        {time ? <time className="shrink-0 pr-1.5 font-semibold text-[length:var(--fs-small)] text-[var(--chat-name,var(--primary))] tabular-nums">{time}</time> : null}
      </header>
      <div className="flex min-w-0 flex-col gap-2.5 p-3.5" data-block="chat-form-body">
        <div className="flex flex-col gap-0.5" data-block="chat-form-ask">
          <p className="text-balance font-semibold text-[length:var(--fs-lead)] leading-snug">{form.title}</p>
          {form.sub ? <p className="text-pretty text-[length:var(--fs-body)] text-[var(--chat-in-meta,var(--muted-foreground))] leading-snug">{form.sub}</p> : null}
        </div>
        {form.rows?.length ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border" data-block="chat-form-rows">
            {form.rows.map((r) => {
              const href = own(r.href), body = <><span className="w-12 shrink-0 text-[var(--chat-in-meta,var(--muted-foreground))]">{r.label}</span><span className="min-w-0 flex-1 truncate font-semibold">{r.value}</span>{href ? <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--chat-name,var(--primary))]" /> : null}</>;
              return href ? <a className={cn(ROW, "active:bg-muted")} href={href} key={r.label}>{body}</a> : <div className={ROW} data-block="chat-form-row" key={r.label}>{body}</div>;
            })}
          </div>
        ) : null}
        {form.body ? (
          <div className="flex flex-col gap-1.5 rounded-xl bg-muted/60 px-3.5 py-3 leading-normal" data-block="chat-form-text">
            <p className="whitespace-pre-wrap break-words text-[length:var(--fs-body)]">{form.body}</p>
            {form.meaning ? <p className="whitespace-pre-wrap break-words text-[length:var(--fs-body)] text-[var(--chat-in-meta,var(--muted-foreground))]" data-chat-meaning="">{form.meaning}</p> : null}
          </div>
        ) : null}
        {form.note ? <p className="text-pretty text-[length:var(--fs-small)] text-destructive leading-snug" role="alert">{form.note}</p> : null}
        {keys.length ? (
          <div className="flex flex-col gap-2" data-block="chat-form-keys">
            {keys.map((k) => {
              const look = "h-auto min-h-12 w-full whitespace-normal rounded-xl px-3 py-2 text-[length:var(--fs-body)] font-semibold leading-tight", kind = k.main ? "default" : "secondary";
              return k.press
                ? <Button className={look} data-chat-key={k.press} disabled={busy} key={k.press} onClick={() => onKey?.(k)} type="button" variant={kind}>{k.label}</Button>
                : <a className={cn(buttonVariants({ variant: kind }), look)} data-chat-key="" href={k.href} key={k.href}>{k.label}</a>;
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
