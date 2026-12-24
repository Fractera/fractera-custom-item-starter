"use client";
// @local — a file of the tool chat, not a part of its own: Telegram's inline keyboard under a message (1.4.0, node step 993-11-1; keys that act — 1.9.0)

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatButton } from "../types/chat";

// КЛАВИАТУРА ПОД ПУЗЫРЁМ (узел 993-11-1; Рома 3499: «интерактивного взаимодействия с Telegram … вернуть в тот самый чат в Проекты»;
// макет 3564–3567 «Так делаем?» → 3571 «продолжай»). Ряды кнопок шириной в пузырь, кнопки ряда поровну, как встроенная клавиатура
// Telegram: полупрозрачная тёмная «стеклянная» плашка над обоями, белые полужирные слова.
// 🔒 Цвета — только роли `--chat-kb-bg` и `--chat-kb-fg`; их задаёт место, где лента стоит (Mini App — по образцу макета, ≈ 4.8:1 на
// обоях). Без них — `secondary` темы: лента инструмента нигде не остаётся без читаемых кнопок.
// 🔒 Кнопка — ссылка на СВОЙ путь (`/…`): то же окно, что открыла бы кнопка в Telegram, открывается на месте. Адрес со схемой или `//…`
// не рисуется — инструмент никого не уводит на чужой сайт.
// 1.9.0 (узел 1011-11; Рома 4252): кнопка с `press` — действие, а не переход: нажатие отдаётся потребителю (`onKey`); `on` — выбранная (темнее,
// с рамкой, `aria-pressed`); пока потребитель занят (`keysBusy`), кнопки действия не нажимаются. Без `onKey` они не рисуются вовсе.

const OWN_PATH = /^\/(?!\/)/;

export function keyboardRows(rows: ChatButton[][] | undefined, acts = false): ChatButton[][] {
  return (rows ?? []).map(row => row.filter(b => b.label?.trim() && (b.press ? acts : OWN_PATH.test(b.href ?? "")))).filter(row => row.length > 0);
}

export function ChatKeyboard({ rows, large, onKey, busy }: { rows: ChatButton[][]; large: boolean; onKey?: (key: ChatButton) => void; busy?: boolean }) {
  if (rows.length === 0) return null;
  // three keys and more in a row share it by their words, so a short one gives its room to a long one and no word falls to a second line
  const look = (on?: boolean, many = false) =>
    cn(
      "h-auto min-w-0 flex-1 basis-0 whitespace-normal rounded-xl px-2.5 py-2 text-center font-semibold leading-tight hover:opacity-90",
      "bg-[var(--chat-kb-bg,var(--secondary))] text-[var(--chat-kb-fg,var(--secondary-foreground))]",
      large ? "min-h-[42px] text-[length:var(--fs-body)]" : "min-h-9 text-sm",
      many && "basis-auto px-1",
      on && "bg-[var(--chat-kb-on,var(--primary))] text-[var(--chat-kb-on-fg,var(--primary-foreground))]",
    );
  return (
    <div className="flex w-full flex-col gap-1" data-block="chat-keyboard" data-chat-keyboard={rows.length}>
      {rows.map((row, i) => (
        <div className="flex w-full gap-1" data-block="chat-keyboard-row" key={i}>
          {row.map(b =>
            b.press ? (
              <Button
                aria-pressed={b.on === undefined ? undefined : b.on}
                className={look(b.on, row.length > 2)}
                data-chat-key={b.press}
                disabled={busy}
                key={`${b.press}|${b.label}`}
                onClick={() => onKey?.(b)}
                size="bare"
                type="button"
                variant="bare"
              >
                {b.label}
              </Button>
            ) : (
              <a
                className={cn(buttonVariants({ variant: "bare", size: "bare" }), look(false, row.length > 2))}
                data-chat-key=""
                href={b.href}
                key={`${b.href}|${b.label}`}
              >
                {b.label}
              </a>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
