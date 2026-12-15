"use client";

import type { ChatStatus } from "ai";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import type { ReactNode } from "react";
import { ChatAttachments } from "./chat-attachments.client";
import { ChatBubbles } from "./chat-bubbles.client";
import { ChatPhotos, splitPhotos } from "./chat-photo.client";
import type { ChatMessage, ChatSendPayload, ChatUi } from "../types/chat";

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
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className={bubbles ? "gap-1 px-2.5 py-3" : undefined}>
          {top}
          {messages.length === 0 ? (
            <ConversationEmptyState
              title={ui.emptyTitle}
              description={ui.emptyNote || undefined}
              data-chat-empty=""
            />
          ) : bubbles ? (
            <ChatBubbles large={large} messages={messages} photos={photos} ui={ui} />
          ) : (
            messages.map(message => {
              const split = photos === "large" ? splitPhotos(message.attachments) : { photos: [], rest: message.attachments ?? [] };
              return (
                <Message from={message.from} key={message.id} data-chat-row="">
                  <MessageContent className={message.from === "user" ? userClassName : undefined}>
                    <ChatMeta large={large} message={message} ui={ui} />
                    <ChatPhotos photos={split.photos} />
                    {message.text ? (
                      <p className={large ? "whitespace-pre-wrap break-words text-[length:var(--fs-lead)] leading-normal" : "whitespace-pre-wrap break-words"}>{message.text}</p>
                    ) : null}
                    {split.rest.length ? <ChatAttachments items={split.rest} ui={ui} /> : null}
                  </MessageContent>
                </Message>
              );
            })
          )}
          {bottom}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {withComposer ? <ChatComposer onSend={onSend} status={status} ui={ui} /> : null}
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

/** Поле ввода — целиком из готовых частей библиотеки, включая прикрепление файла. */
function ChatComposer({
  onSend,
  status,
  ui,
}: {
  onSend: (payload: ChatSendPayload) => void | Promise<void>;
  status?: ChatStatus;
  ui: ChatUi;
}) {
  return (
    <PromptInput
      multiple
      data-chat-input=""
      onSubmit={message => {
        const text = message.text.trim();
        if (!text && message.files.length === 0) return;
        void onSend({
          text,
          files: message.files.map(file => ({
            url: file.url,
            mediaType: file.mediaType,
            filename: file.filename,
          })),
        });
      }}
    >
      <PromptInputBody>
        <PromptInputTextarea placeholder={ui.placeholder} />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger />
            <PromptInputActionMenuContent>
              <PromptInputActionAddAttachments label={ui.attach} />
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
        </PromptInputTools>
        <PromptInputSubmit aria-label={ui.send} status={status} />
      </PromptInputFooter>
    </PromptInput>
  );
}
