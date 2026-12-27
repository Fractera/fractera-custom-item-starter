"use client";

import type { ChatStatus } from "ai";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import type { ReactNode } from "react";
import { ChatAttachments } from "./chat-attachments.client";
import { ChatCardView } from "./chat-card.client";
import { ChatBubbles, ChatThinkingBubble } from "./chat-bubbles.client";
import { ChatComposer } from "./chat-composer.client";
import { ChatKeyboard, keyboardRows } from "./chat-keyboard.client";
import { ChatPhotos, splitPhotos } from "./chat-photo.client";
import { ChatFormView } from "./chat-form.client";
import { ChatSmallView } from "./chat-small.client";
import { ChatSteps } from "./chat-steps.client";
import type { ChatButton, ChatMessage, ChatPicker, ChatSendPayload, ChatThinking, ChatUi, ChatVoice } from "../types/chat";

// ЧАТ — ЕДИНСТВЕННАЯ РЕАЛИЗАЦИЯ ПЕРЕПИСКИ В ПРОЕКТЕ (шаг 80-4).
//
// 🔒 ДВА СОСТОЯНИЯ — ЭТО СВОЙСТВО, А НЕ ВТОРОЙ КОМПОНЕНТ. Дан `onSend` — под
// лентой появляется поле ввода; не дан — остаётся одна лента, ровно то, что нужно
// «Логам». Два компонента разошлись бы молча: тот, которым пользуются реже,
// отстаёт и остаётся с прежним видом сообщения.
//
// 🔒 ЛЕНТА ПРОКРУЧИВАЕТСЯ САМА. `Conversation` держит низ и показывает кнопку
// возврата, когда человек ушёл вверх, — своей работы со скроллом здесь нет и не
// должно появиться (77-13 писал её руками, и это ровно та ошибка, ради которой
// заведён шаг 80).
//
// 🔒 ИНСТРУМЕНТ НЕ ХОДИТ В СЕТЬ. Он получает сообщения пропсом и отдаёт
// отправленное наружу; опрос склада, курсор и обновление — дело потребителя.
// Поэтому один и тот же островок годится и журналу службы, и будущему
// мессенджеру, и образцу в каталоге секций.
//
// 1.1.0 (узел 968-B1, лента дела в Mini App): `photos="large"` рисует картинки с адресом во всю ширину пузыря (chat-photo);
// `top` и `bottom` — места внутри ленты для того, что принадлежит потребителю (кнопка «Показать раньше» сверху, ряды веток снизу);
// `userClassName` — поверхность пузыря человека, когда фон страницы с ним сливается. Без этих свойств лента та же, что была.
// 1.2.0 (узел 968-B4; Рома 1209: «слишком мелкий шрифт увеличиваем его на четыре пикселя»): `size="large"` — текст сообщения на
// ступень `--fs-lead` (18 px вместо 14), подпись «кто · когда» на `--fs-small` (14 вместо 12); с `photos="large"` видео, звук и документ
// тоже рисуются в полный рост (chat-photo). Без `size` лента прежняя. `look="bubbles"` — вид мессенджера (Рома 1225): обе стороны в
// пузырях с хвостиком, время внутри пузыря, плашка дня (chat-bubbles); без него — прежний вид.
// 1.3.0 (узел 968-B3; Рома 1265: «изучи ai-elements … переключения модели и усилия … микрофон»): поле ввода — свой файл
// (chat-composer): прикреплённое видно до отправки, `voice` даёт микрофон на движке voice-input, `pickers` — выборы под строкой
// (модель, усилие), `composerClassName` — место поля у потребителя (прилипает к низу экрана). Без них поле прежнее.
// 1.4.0 (узел 993-11-1; Рома 3499, макет 3564–3567): `buttons` сообщения — ряды кнопок под ним, встроенная клавиатура Telegram
// (chat-keyboard): ширина пузыря, кнопки ряда поровну, цвета `--chat-kb-bg` / `--chat-kb-fg`; кнопка — ссылка на свой путь. Без них
// сообщение прежнее.
// 1.5.0 (узел 993-11-2; Рома 3499, макет 3564–3567): `thinking` — облачко того, кто сейчас работает: последний пузырь ленты с мерцающей
// строкой («✨ читает…»); живое состояние потребителя — не сообщение, не хранится. Без него лента прежняя.
// 1.6.0 (узел 993-11-3; макет 3564–3567): `card` сообщения — карточка работы вверху пузыря (chat-card): состояние, строка модели, полоса
// Progress, шаги ✅ ⏳ ○; двигается на месте, когда потребитель переписал её у того же сообщения. Без неё сообщение прежнее.
// 1.7.0 (узел 993-11-2, второй раунд; Рома 3595, 3596): `thinking.lines` — шаги того, кто работает, моноширинными строками, как черновик Telegram
// (chat-steps): строка на шаг, растёт, «</>» копирует. Без них облачко прежнее — одна мерцающая строка.
// 1.9.0 (узел 1011-11; Рома, 2026-12-24, 4252, 4270, 4293): `onKey` — кнопки сообщения с `press` действуют на месте (выбор, «Дальше»), `on` — выбранная,
// `keysBusy` — пока потребитель занят; `note` сообщения — тонкая строка посреди ленты; **жирное** внутри слов пузыря. Без них лента прежняя.
// 1.11.0 (узел 1016; Рома, 2026-12-26, 4778, 4779): `small` сообщения — тонкая карточка на месте большой, когда человек с ней уже разобрался
// (chat-small): маленькая картинка, название в одну строку, тихая строка с временем. Без неё сообщение прежнее.
// 1.12.0 (узел 1015, экраны 11 и 13): `form` сообщения — готовая вещь, которая ждёт слова человека (chat-form): строки со своими путями, текст, кнопки внутри.

export default function Chat({
  messages,
  ui,
  onSend,
  status,
  className,
  photos = "tiles",
  top,
  bottom,
  userClassName,
  size = "base",
  look = "plain",
  voice,
  pickers,
  composerClassName,
  thinking,
  onKey,
  keysBusy,
}: {
  messages: ChatMessage[];
  ui: ChatUi;
  /** Дан — чат целиком; не дан — только лента. */
  onSend?: (payload: ChatSendPayload) => void | Promise<void>;
  /** Состояние отправки, когда потребитель его знает. */
  status?: ChatStatus;
  className?: string;
  /** «large» — картинки с адресом во всю ширину пузыря; «tiles» — квадратами библиотеки, как было. */
  photos?: "tiles" | "large";
  /** Над сообщениями, внутри ленты: например «Показать раньше». */
  top?: ReactNode;
  /** Под сообщениями, внутри ленты: например ряды веток. */
  bottom?: ReactNode;
  /** Поверхность пузыря человека (токеном потребителя). */
  userClassName?: string;
  /** «large» — текст на ступень крупнее (`--fs-lead`), подпись `--fs-small`; «base» — как было. */
  size?: "base" | "large";
  /** «bubbles» — вид мессенджера: обе стороны в пузырях, хвостик, время внутри, плашка дня; «plain» — как было. */
  look?: "plain" | "bubbles";
  /** 1.3.0: микрофон поля и адрес двери расшифровки потребителя. */
  voice?: ChatVoice;
  /** 1.3.0: выборы под строкой ввода — модель, усилие… */
  pickers?: ChatPicker[];
  /** 1.3.0: место поля у потребителя (например, прилипает к низу экрана). */
  composerClassName?: string;
  /** 1.5.0: облачко того, кто сейчас работает; null — его нет. */
  thinking?: ChatThinking | null;
  /** 1.9.0: нажата кнопка с `press`; не дан — такие кнопки не рисуются. */
  onKey?: (key: ChatButton, message: ChatMessage) => void;
  /** 1.9.0: потребитель занят прошлым нажатием — кнопки действия ждут. */
  keysBusy?: boolean;
}) {
  const large = size === "large";
  const bubbles = look === "bubbles";
  const withComposer = typeof onSend === "function";

  return (
    <div
      className={["flex min-h-0 w-full flex-col gap-3", className].filter(Boolean).join(" ")}
      data-chat=""
      data-chat-composer={withComposer ? "on" : "off"}
      data-chat-rows={messages.length}
      data-chat-look={look}
    >
      {/* 1.9.1: короткий разговор стоит у поля, как в мессенджере, а не у верхнего края */}
      <Conversation className={bubbles && messages.length > 0 ? "flex min-h-0 flex-1 flex-col justify-end" : "min-h-0 flex-1"}>
        <ConversationContent className={bubbles ? "gap-1 px-2.5 py-3" : undefined}>
          {top}
          {messages.length === 0 ? (
            <ConversationEmptyState
              title={ui.emptyTitle}
              description={ui.emptyNote || undefined}
              data-chat-empty=""
            />
          ) : bubbles ? (
            <ChatBubbles keysBusy={keysBusy} large={large} messages={messages} onKey={onKey} photos={photos} ui={ui} />
          ) : (
            messages.map(message => {
              if (message.small) return <ChatSmallView busy={keysBusy} key={message.id} onKey={onKey ? (k => onKey(k, message)) : undefined} small={message.small} />;
              if (message.form) return <ChatFormView busy={keysBusy} form={message.form} key={message.id} onKey={onKey ? (k => onKey(k, message)) : undefined} time={message.time ?? message.at} />;
              const split = photos === "large" ? splitPhotos(message.attachments) : { photos: [], rest: message.attachments ?? [] };
              return (
                <Message from={message.from} key={message.id} data-chat-row="">
                  <MessageContent className={message.from === "user" ? userClassName : undefined}>
                    <ChatMeta large={large} message={message} ui={ui} />
                    {message.card ? <ChatCardView card={message.card} large={large} /> : null}
                    <ChatPhotos photos={split.photos} />
                    {message.text ? (
                      <p className={large ? "whitespace-pre-wrap break-words text-[length:var(--fs-lead)] leading-normal" : "whitespace-pre-wrap break-words"}>{message.text}</p>
                    ) : null}
                    {split.rest.length ? <ChatAttachments items={split.rest} ui={ui} /> : null}
                  </MessageContent>
                  <ChatKeyboard busy={keysBusy} large={large} onKey={onKey ? (k => onKey(k, message)) : undefined} rows={keyboardRows(message.buttons, Boolean(onKey))} />
                </Message>
              );
            })
          )}
          {thinking ? (
            bubbles ? <ChatThinkingBubble copy={ui.copy} large={large} thinking={thinking} /> : (
              <Message data-chat-thinking="" from="assistant">
                <MessageContent>
                  {thinking.who ? <div className={large ? "text-muted-foreground text-[length:var(--fs-small)]" : "text-muted-foreground text-xs"} data-chat-meta="">{thinking.who}</div> : null}
                  {thinking.lines?.length ? <div aria-live="polite" data-block="chat-thinking-steps"><ChatSteps copy={ui.copy} lines={thinking.lines} /></div> : <p aria-live="polite"><Shimmer as="span">{thinking.text}</Shimmer></p>}
                </MessageContent>
              </Message>
            )
          ) : null}
          {bottom}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {withComposer ? <ChatComposer className={composerClassName} onSend={onSend} pickers={pickers} status={status} ui={ui} voice={voice} /> : null}
    </div>
  );
}

/** Кто, когда, откуда и не переслано ли — одной строкой над текстом. */
function ChatMeta({ message, ui, large }: { message: ChatMessage; ui: Pick<ChatUi, "forwarded">; large?: boolean }) {
  const parts: string[] = [];
  if (message.who) parts.push(message.who);
  if (message.at) parts.push(message.at);
  if (message.source) parts.push(message.source);
  if (message.forwardedFrom) parts.push(`${ui.forwarded} ${message.forwardedFrom}`);
  if (parts.length === 0) return null;

  return (
    <div className={large ? "text-muted-foreground text-[length:var(--fs-small)]" : "text-muted-foreground text-xs"} data-chat-meta="">
      {parts.join(" · ")}
    </div>
  );
}
