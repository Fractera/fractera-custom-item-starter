"use client";
// @local — a file of the tool chat, not a part of its own: the card of a work inside a bubble (1.6.0, node step 993-11-3)

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { ChatCard } from "../types/chat";

// КАРТОЧКА РАБОТЫ В ПУЗЫРЕ (узел 993-11-3; макет 3564–3567 → «продолжай» 3571): заголовок состояния — главное, строка модели под ним
// тише, полоса «сколько сделано» и шаги — ✅ сделан, ⏳ идёт (полужирный: на него смотрят), ○ впереди; слово — когда шагов ещё нет.
// 🔒 Карточка — данные потребителя: инструмент не знает, что это сборка, и не считает ничего сам; полоса — примитив Progress.

const MARK = { done: "✅", active: "⏳", planned: "○" } as const;
const ITEMS_MAX = 12;

export function ChatCardView({ card, large }: { card: ChatCard; large: boolean }) {
  const all = card.progress && card.progress.all > 0 ? card.progress.all : 0;
  const pct = all ? Math.round((Math.min(Math.max(card.progress!.done, 0), all) / all) * 100) : null;
  const items = (card.items ?? []).slice(0, ITEMS_MAX);
  const size = large ? "text-[length:var(--fs-lead)] leading-snug" : "text-sm";
  return (
    <div className="flex flex-col gap-1.5" data-block="chat-card" data-chat-card="">
      <p className={cn("font-semibold text-balance", size)}>{card.title}</p>
      {card.sub ? <p className="text-[length:var(--fs-small)] text-[var(--chat-in-meta,var(--muted-foreground))]">{card.sub}</p> : null}
      {pct !== null ? <Progress aria-label={card.title} className="my-1 h-1.5" value={pct} /> : null}
      {items.length ? (
        <ul className="flex flex-col gap-1" data-block="chat-card-items">
          {items.map((it, i) => (
            <li className={cn("flex gap-2", size, it.state === "active" && "font-semibold")} data-chat-step={it.state} key={`${i}-${it.text}`}>
              <span aria-hidden className="w-[1.25em] shrink-0 text-center">{MARK[it.state] ?? MARK.planned}</span>
              <span className="min-w-0 break-words">{it.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {card.note ? <p className={cn("whitespace-pre-wrap break-words", size)}>{card.note}</p> : null}
    </div>
  );
}
