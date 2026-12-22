"use client";
// @local — a file of the tool chat, not a part of its own: the steps of whoever works now as Telegram's code block (1.7.0, node step 993-11-2)

import { Button } from "@/components/ui/button";
import type { ChatStep } from "../types/chat";

// ШАГИ ТОГО, КТО РАБОТАЕТ (узел 993-11-2, второй раунд; Рома 3596 со снимком: «Вот это правильный дизайн того как выглядит секция думает»):
// тот же блок кода, которым Telegram рисует черновик агента, — цветная полоса слева, моноширинные строки «🧠 thinking 11:03:21 секретарь:»
// и под каждой её шаг, «</>» в углу копирует весь текст. Новый шаг встаёт строкой ниже.
// 🔒 Цвета — только роли `--chat-pre-bar`, `--chat-pre-bg`, `--chat-pre-icon`, их задаёт место, где лента стоит; без них — токены темы.
// 🔒 «</>» обтекается (`float`), а не лежит поверх: на телефоне 360 px первая строка доходила до него.
// 🔒 Шрифт — моноширинный самой системы (`--chat-mono`): Telegram рисует им же, а веб-шрифт темы кириллицы может не нести.

const TEXT = "whitespace-pre-wrap break-words";

export function ChatSteps({ lines, copy }: { lines: ChatStep[]; copy?: string }) {
  const rows = lines.map(l => `${l.head}\n   ${l.text}`);
  return (
    <div
      className="w-full overflow-hidden rounded-l-md rounded-r-xl border-l-[3px] border-[var(--chat-pre-bar,var(--primary))] bg-[var(--chat-pre-bg,var(--muted))] py-2 pr-3 pl-2.5 text-[length:calc(var(--fs-small)*0.96)] leading-[1.52] [font-family:var(--chat-mono,ui-monospace,Menlo,monospace)]"
      data-block="chat-steps"
      data-chat-steps={lines.length}
    >
      <Button
        aria-label={copy ?? "Copy"}
        className="relative float-right -mt-1.5 -mr-2 ml-1 size-8 font-bold text-[length:var(--fs-eyebrow)] text-[var(--chat-pre-icon,var(--primary))] after:absolute after:-inset-1.5 hover:bg-transparent"
        onClick={() => void navigator.clipboard?.writeText(rows.join("\n")).catch(() => null)}
        size="icon"
        type="button"
        variant="ghost"
      >
        <span aria-hidden>{"</>"}</span>
      </Button>
      {rows.map((row, i) => (
        <p className={TEXT} data-chat-step-line="" key={`${i}-${lines[i].head}`}>{row}</p>
      ))}
    </div>
  );
}
