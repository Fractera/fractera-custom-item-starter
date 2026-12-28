"use client";
// @local — a file of the tool chat, not a part of its own: the card that waits for the person's word on something ready (1.12.0, node step 1015)

import type { CSSProperties } from "react";
import { Calendar, Check, ChevronRight, Eye, Mail, Send, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChatAct, actOf } from "./chat-act.client";
import type { ChatButton, ChatForm, ChatStrip } from "../types/chat";

// КАРТОЧКА, КОТОРАЯ ЖДЁТ СЛОВА (узел 1015, согласованные экраны 11 и 13; Рома, 2026-12-26, 4773: «в шапке ответы письма должно быть с каким планом
// и действиям он связан с возможностью туда перейти»; 4776). Не реплика, а готовая вещь во всю ширину ленты: чья она и когда, вопрос, строки «имя — значение»
// (со своим путём строка ведёт туда), сам текст и под ним его смысл, кнопки внутри — первая главная, под ней остальные.
// 🔒 Слова и пути — потребителя: инструмент не знает, что это письмо. `href` — только свой путь (`/…`). Кнопка с `press` отдаётся потребителю (`onKey`); карточка,
// с которой разобрались, рисуется тонкой (`small`), а не этой.
// 1.14.0 (Рома, 5122, экраны lang-1…3): с `heads` текст и его смысл стоят двумя частями. Первый в рамке со знаком отправки: он уходит. Второй на сером, со знаком глаза: он
// только для человека. Нет `meaning` — часть одна.
// 1.15.0 (узел 1024, рисунки с «Да» 8b980b93 и 951a0ec3): `strip` — карточка о делах дня: вопрос, сделанное или список; её строки не режутся, справа тихое слово, на месте
// часа галочка; кнопки в две колонки (`pair`); внизу тихая строка, у неё бывает одна кнопка (`foot`). Без `strip` карточка прежняя до точки.
// 1.16.0 (узел 1015, рисунки 1a и 3a с «Да» d29df406): полоса письма внутри дела — `came` (пришло, зелёная) и `fail` (ушло не всем, серая): знак — конверт, адрес
// остаётся цветом текста (`plain`); строка `failed` — красный крестик на месте галочки.

const own = (href?: string | null) => (href && /^\/(?!\/)/.test(href) ? href : null);
const ROW = "flex min-h-11 min-w-0 items-center gap-3 px-3.5 py-2 text-[length:var(--fs-body)]", META = "text-[var(--chat-in-meta,var(--muted-foreground))]";

/** 1.15.0: краска полосы и слов на ней — доли роли, которую даёт место ленты: на полосе она разбавлена карточкой, в словах — текстом, чтобы читалось. */
const strip = (paint: string, share: number, words: number) => ({
  "--strip": `color-mix(in oklab, ${paint} ${share}%, var(--chat-in, var(--card)))`,
  "--strip-fg": `color-mix(in oklab, ${paint} ${words}%, var(--chat-in-fg, var(--card-foreground)))`,
}) as CSSProperties;
const STRIPS: Record<ChatStrip, { Sign: typeof Mail; paint: CSSProperties; plain?: boolean }> = {
  ask: { Sign: Calendar, paint: strip("var(--chat-name, var(--primary))", 16, 100) },
  done: { Sign: Check, paint: strip("var(--chat-label-green, var(--primary))", 24, 66) },
  list: { Sign: Calendar, paint: strip("var(--chat-label-grey, var(--muted-foreground))", 24, 74) },
  came: { Sign: Mail, paint: strip("var(--chat-label-green, var(--primary))", 24, 66), plain: true },
  fail: { Sign: Mail, paint: strip("var(--chat-label-grey, var(--muted-foreground))", 24, 74), plain: true },
};

/** Слова текста, которых не было до правки; переписанный больше чем наполовину — новый текст, в нём отмечать нечего. */
function pieces(text: string, was?: string | null) {
  const before = was?.split(/\s+/).filter(Boolean) ?? [], all = text.split(/(\s+)/), now = all.filter((w) => w.trim());
  const whole = [{ text, fresh: false }];
  if (!before.length || before.length * now.length > 1_000_000) return whole;
  const same = Array.from({ length: before.length + 1 }, () => new Uint32Array(now.length + 1));
  for (let i = before.length - 1; i >= 0; i--) for (let j = now.length - 1; j >= 0; j--) same[i][j] = before[i] === now[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const fresh = now.map(() => true);
  for (let i = 0, j = 0; i < before.length && j < now.length; ) {
    if (before[i] === now[j]) { fresh[j] = false; i++; j++; } else if (same[i + 1][j] >= same[i][j + 1]) i++; else j++;
  }
  if (fresh.filter(Boolean).length * 2 > now.length) return whole;
  const out: { text: string; fresh: boolean }[] = [];
  let n = 0;
  for (const word of all) {
    const mark = word.trim() ? fresh[n++] : n > 0 && fresh[n - 1] && Boolean(fresh[n]), last = out[out.length - 1];
    if (last && last.fresh === mark) last.text += word; else if (word) out.push({ text: word, fresh: mark });
  }
  return out;
}

/** Одна из двух частей: та, что уходит (`goes`), в рамке; та, что только для человека, на сером. */
function Part({ head, text, was, goes }: { head: string; text: string; was?: string | null; goes?: boolean }) {
  const Sign = goes ? Send : Eye;
  return (
    <section aria-label={head || undefined} className={cn("flex min-w-0 flex-col gap-1 rounded-xl px-3.5 pt-2.5 pb-3", goes ? "border-[1.5px] border-[var(--chat-name,var(--primary))]" : "bg-muted")} data-block={goes ? "chat-form-goes" : "chat-form-mine"}>
      {head ? (
        <p className={cn("flex items-center gap-2 font-semibold text-[length:var(--fs-small)] leading-snug", goes ? "text-[var(--chat-name,var(--primary))]" : META)}>
          <Sign aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 text-pretty">{head}</span>
        </p>
      ) : null}
      <p className="whitespace-pre-wrap break-words text-[length:var(--fs-body)] leading-snug" data-chat-goes={goes ? "" : undefined} data-chat-meaning={goes ? undefined : ""}>
        {pieces(text, was).map((x, i) => (x.fresh ? <strong key={i}>{x.text}</strong> : x.text))}
      </p>
    </section>
  );
}

export function ChatFormView({ form, time, onKey, busy }: { form: ChatForm; time?: string | null; onKey?: (key: ChatButton) => void; busy?: boolean }) {
  const keys = (form.keys ?? []).filter((k) => k.label.trim() && (k.press ? Boolean(onKey) : own(k.href)));
  const look = form.strip ? STRIPS[form.strip] : undefined, Sign = look?.Sign ?? Mail, act = actOf(form.foot?.act, Boolean(onKey));
  const full = Boolean(form.title || form.sub || form.rows?.length || form.body || form.note || keys.length);
  return (
    <section aria-label={form.title || form.from} className="my-1.5 flex w-full min-w-0 flex-col self-start overflow-hidden rounded-2xl bg-[var(--chat-in,var(--card))] text-[var(--chat-in-fg,var(--card-foreground))]" data-block="chat-form">
      <header className={cn("flex min-w-0 items-center justify-between gap-3 p-2", look ? "bg-[var(--strip)]" : "bg-[color-mix(in_oklab,var(--chat-name,var(--primary))_16%,var(--chat-in,var(--card)))]")} data-block="chat-form-head" data-chat-strip={look ? form.strip : undefined} style={look?.paint}>
        <span className={cn("flex min-w-0 items-center gap-1.5 rounded-lg bg-[var(--chat-in,var(--card))] px-2.5 py-1 text-[length:var(--fs-small)]", look && !look.plain && "font-medium text-[var(--strip-fg)]")}>
          <Sign aria-hidden className={cn("size-4 shrink-0", (!look || look.plain) && "opacity-70")} />
          <span className="truncate">{form.from}</span>
        </span>
        {time ? <time className={cn("shrink-0 pr-1.5 font-semibold text-[length:var(--fs-small)] tabular-nums", look ? "text-[var(--strip-fg)]" : "text-[var(--chat-name,var(--primary))]")}>{time}</time> : null}
      </header>
      {full ? <div className="flex min-w-0 flex-col gap-2.5 p-3.5" data-block="chat-form-body">
        {form.title || form.sub ? (
          <div className="flex flex-col gap-0.5" data-block="chat-form-ask">
            {form.title ? <p className="text-balance font-semibold text-[length:var(--fs-lead)] leading-snug">{form.title}</p> : null}
            {form.sub ? <p className={cn("text-pretty text-[length:var(--fs-body)] leading-snug", META)}>{form.sub}</p> : null}
          </div>
        ) : null}
        {form.rows?.length ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border" data-block="chat-form-rows">
            {form.rows.map((r, i) => {
              const href = own(r.href), body = (
                <>
                  {r.failed
                    ? <X aria-hidden={!r.label} aria-label={r.label || undefined} className="size-5 shrink-0 text-destructive" data-block="chat-form-failed" role={r.label ? "img" : undefined} strokeWidth={2.6} />
                    : r.done
                    ? <Check aria-hidden={!r.label} aria-label={r.label || undefined} className="size-5 shrink-0 text-[color-mix(in_oklab,var(--chat-label-green,var(--primary))_76%,var(--chat-in-fg,var(--card-foreground)))]" role={r.label ? "img" : undefined} strokeWidth={2.6} />
                    : <span className={cn("shrink-0", META, look ? "w-11 tabular-nums" : "min-w-14 whitespace-nowrap")}>{r.label}</span>}
                  {/* a quiet word stands at the right while the name keeps its room; on a narrow phone it goes under the name */}
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3" data-block="chat-form-value">
                    <span className={cn("min-w-0 font-semibold", look ? "line-clamp-2 grow basis-[6.5rem] break-words leading-snug" : "flex-1 truncate")}>{r.value}</span>
                    {r.aside ? <span className={cn("max-w-full shrink-0 text-[length:var(--fs-small)] leading-tight tabular-nums", META)}>{r.aside}</span> : null}
                  </span>
                  {href ? <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--chat-name,var(--primary))]" /> : null}
                </>
              );
              // the place in the list, not the word: two matters of one hour, or two with none, are two rows
              return href ? <a className={cn(ROW, "active:bg-muted")} href={href} key={i}>{body}</a> : <div className={ROW} data-block="chat-form-row" key={i}>{body}</div>;
            })}
          </div>
        ) : null}
        {form.body && form.heads ? (
          <>
            <Part head={form.heads.goes} goes text={form.body} was={form.was?.body} />
            {form.meaning ? <Part head={form.heads.mine ?? ""} text={form.meaning} was={form.was?.meaning} /> : null}
          </>
        ) : form.body ? (
          <div className="flex flex-col gap-1.5 rounded-xl bg-muted/60 px-3.5 py-3 leading-normal" data-block="chat-form-text">
            <p className="whitespace-pre-wrap break-words text-[length:var(--fs-body)]">{form.body}</p>
            {form.meaning ? <p className="whitespace-pre-wrap break-words text-[length:var(--fs-body)] text-[var(--chat-in-meta,var(--muted-foreground))]" data-chat-meaning="">{form.meaning}</p> : null}
          </div>
        ) : null}
        {form.note ? <p className="text-pretty text-[length:var(--fs-small)] text-destructive leading-snug" role="alert">{form.note}</p> : null}
        {keys.length ? (
          <div className={form.pair ? "grid grid-cols-2 gap-2 [&>:last-child:nth-child(odd)]:col-span-2" : "flex flex-col gap-2"} data-block="chat-form-keys">
            {keys.map((k) => {
              const key = cn("h-auto w-full whitespace-normal rounded-xl px-3 py-2 text-[length:var(--fs-body)] font-semibold leading-tight", look && !look.plain ? "min-h-11" : "min-h-12"), kind = k.main ? "default" : "secondary";
              return k.press
                ? <Button className={key} data-chat-key={k.press} disabled={busy} key={k.press} onClick={() => onKey?.(k)} type="button" variant={kind}>{k.label}</Button>
                : <a className={cn(buttonVariants({ variant: kind }), key)} data-chat-key="" href={k.href} key={k.href}>{k.label}</a>;
            })}
          </div>
        ) : null}
      </div> : null}
      {form.foot ? (
        <footer className={cn("flex min-h-11 min-w-0 items-stretch justify-between text-[length:var(--fs-small)]", full && "border-border border-t")} data-block="chat-form-foot">
          <span className={cn("flex min-w-0 flex-1 items-center py-2 pl-3.5 text-pretty leading-snug", META, !act && "pr-3.5")}>{form.foot.text}</span>
          {act ? <ChatAct act={act} busy={busy} of={form.from} onKey={onKey} /> : null}
        </footer>
      ) : null}
    </section>
  );
}
