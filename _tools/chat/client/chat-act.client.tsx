"use client";
// @local — a file of the tool chat, not a part of its own: one quiet key at the right of a thin card or of a card's foot (1.15.0, node step 1024)

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatButton } from "../types/chat";

// ТИХАЯ КНОПКА СПРАВА (узел 1024; рисунки, на которые Рома ответил «Да», 2026-12-27, карточки 8b980b93 и 951a0ec3): «Вернуть» на тонкой карточке, «Вернуть всё» и
// «Открыть план» в нижней строке большой. Слово цветом имени, а под пальцем вся высота своего места: карточки или строки.
// 🔒 Слова и пути — потребителя: `press` отдаётся ему (`onKey`), `href` — только свой путь (`/…`). Нет ни того, ни другого — кнопки нет.

const LOOK = "h-auto min-h-11 min-w-11 max-w-[45%] shrink-0 self-stretch rounded-xl pr-3.5 pl-2.5 text-right font-semibold text-[length:var(--fs-small)] text-[var(--chat-name,var(--primary))] leading-tight focus-visible:ring-inset active:opacity-70";

/** The key itself, or nothing when it could do nothing. */
export const actOf = (act: ChatButton | null | undefined, acts: boolean) => (act?.label.trim() && (act.press ? acts : /^\/(?!\/)/.test(act.href ?? "")) ? act : null);

/** `of` — what the key is about: a feed holds many «Вернуть», and a screen reader must tell one from another. */
export function ChatAct({ act, of, onKey, busy }: { act: ChatButton; of?: string | null; onKey?: (key: ChatButton) => void; busy?: boolean }) {
  const name = of ? `${act.label}: ${of}` : undefined;
  return act.press
    ? <Button aria-label={name} className={LOOK} data-chat-key={act.press} disabled={busy} onClick={() => onKey?.(act)} size="bare" type="button" variant="bare">{act.label}</Button>
    : <a aria-label={name} className={cn(buttonVariants({ variant: "bare", size: "bare" }), LOOK)} data-chat-key="" href={act.href}>{act.label}</a>;
}
