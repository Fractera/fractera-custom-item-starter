"use client";
// @local — a file of the tool chat, not a part of its own: its input field (1.3.0, node step 968-B3)

import type { ChatStatus } from "ai";
import { ArrowUpIcon, MicIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Attachment, AttachmentInfo, AttachmentPreview, AttachmentRemove, Attachments } from "@/components/ai-elements/attachments";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputProvider,
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  usePromptInputController,
} from "@/components/ai-elements/prompt-input";
import { SelectGroup, SelectLabel } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useVoiceRecorder, VOICE_BAR, type VoiceRecorder } from "@/_tools/voice-input/client/use-voice-recorder";
import { cn } from "@/lib/utils";
import type { ChatPicker, ChatSendPayload, ChatUi, ChatVoice } from "../types/chat";

// ПОЛЕ ВВОДА ЧАТА (1.3.0, узел 968-B3; Рома 1265: «Внимательно изучи ai-elements … переключения модели и усилия … микрофон для
// голосового ввода»). Всё из готовых частей библиотеки, как в её собственном образце поля: прикреплённое видно над строкой ДО
// отправки (Attachments inline), микрофон, выбор под строкой (PromptInputSelect), отправка (PromptInputSubmit).
// 🔒 КРЕСТИК ФАЙЛА ВИДЕН ВСЕГДА: у библиотеки он появляется по наведению, а на телефоне наведения нет — файл нельзя было бы убрать.
// 🔒 МИКРОФОН — ДВИЖОК ИНСТРУМЕНТА voice-input (`useVoiceRecorder`): та же запись, полоса громкости и дверь расшифровки, что у полей
// формы; облик свой. Держишь — пишет, отпустил — расшифровка встаёт в строку туда, где стоял курсор. Строка и есть черновик: человек
// читает её до «отправить», поэтому отдельного «Вставить» здесь нет (у формы оно есть — там текст встаёт в середину документа).
// 🔒 ИНСТРУМЕНТ ПО-ПРЕЖНЕМУ НЕ ХОДИТ В СЕТЬ САМ: адрес двери расшифровки дан потребителем (`voice.url`), как и склад сообщений.

export function ChatComposer({
  onSend,
  status,
  ui,
  voice,
  pickers,
  className,
}: {
  onSend: (payload: ChatSendPayload) => void | Promise<void>;
  status?: ChatStatus;
  ui: ChatUi;
  /** Дан — у строки есть микрофон. */
  voice?: ChatVoice;
  /** Выборы под строкой: модель, усилие… Порядок — потребителя. */
  pickers?: ChatPicker[];
  className?: string;
}) {
  // текст поднят над полем: микрофону нужно и читать строку, и вставлять в неё
  return (
    <PromptInputProvider>
      <Composer className={className} onSend={onSend} pickers={pickers} status={status} ui={ui} voice={voice} />
    </PromptInputProvider>
  );
}

function Composer({ onSend, status, ui, voice, pickers, className }: Parameters<typeof ChatComposer>[0]) {
  const area = useRef<HTMLTextAreaElement>(null);
  const text = usePromptInputController().textInput;
  const v = useVoiceRecorder({ targetRef: area, value: text.value, onChange: text.setInput, lang: voice?.lang ?? "en", disabled: !voice, apiUrl: voice?.url });
  // расшифровка пришла — сразу в строку (см. шапку: строка сама черновик)
  useEffect(() => { if (v.draft !== null) v.accept(); }, [v]);

  return (
    <PromptInput
      className={className}
      data-chat-input=""
      multiple
      onSubmit={message => {
        const said = message.text.trim();
        if (!said && message.files.length === 0) return;
        return onSend({
          text: said,
          files: message.files.map(file => ({ url: file.url, mediaType: file.mediaType, filename: file.filename })),
        });
      }}
    >
      <Head ui={ui} v={voice ? v : null} />
      <PromptInputBody>
        <PromptInputTextarea className="min-h-12 text-[length:var(--fs-body)] md:text-[length:var(--fs-body)]" placeholder={ui.placeholder} ref={area} />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools className="flex-1 gap-0.5">
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger aria-label={ui.attach} data-chat-attach="" />
            <PromptInputActionMenuContent>
              <PromptInputActionAddAttachments label={ui.attach} />
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
          {voice ? <Mic v={v} /> : null}
          {pickers?.map(p => <Picker key={p.id} p={p} />)}
        </PromptInputTools>
        {/* стрелка вверх в круге — знак «отправить» мессенджеров; ожидание и остановка остаются значками библиотеки */}
        <PromptInputSubmit aria-label={ui.send} className="rounded-full" data-chat-send="" disabled={v.recording || v.busy} status={status}>
          {!status || status === "ready" || status === "error" ? <ArrowUpIcon className="size-4" /> : undefined}
        </PromptInputSubmit>
      </PromptInputFooter>
    </PromptInput>
  );
}

/** Над строкой — то, что уйдёт вместе с ней: файлы; и голос, пока он пишется или расшифровывается. */
function Head({ ui, v }: { ui: ChatUi; v: VoiceRecorder | null }) {
  const files = usePromptInputAttachments();
  const said = v && !v.recording ? (v.busy ? v.strings.transcribing : v.note || (!v.supported ? v.strings.tipInsecure : "")) : "";
  if (!files.files.length && !v?.recording && !said) return null;
  return (
    <PromptInputHeader className="w-full gap-2 pt-2" data-block="chat-input-head">
      {files.files.length ? (
        <Attachments data-block="chat-input-files" variant="inline">
          {files.files.map(f => (
            <Attachment className="h-9 max-w-full" data={f} data-chat-file="" key={f.id} onRemove={() => files.remove(f.id)}>
              <AttachmentPreview className="size-6" />
              <AttachmentInfo className="max-w-40" />
              <AttachmentRemove className="size-6 opacity-100" label={ui.remove} />
            </Attachment>
          ))}
        </Attachments>
      ) : null}
      {v?.recording ? <VoiceBar v={v} /> : null}
      {said ? (
        <p className={cn("w-full text-[length:var(--fs-small)]", v?.busy ? "text-muted-foreground" : "text-warning")} data-block="chat-voice-said" data-voice-said="">
          {said}
          {v?.noteLink ? <> <a className="underline" href={v.noteLink.href} rel="noopener" target="_blank">{v.noteLink.label}</a></> : null}
        </p>
      ) : null}
    </PromptInputHeader>
  );
}

/** Полоса громкости с временем посередине — тот же вид, что у полей формы с голосом (components/form/voice-control). */
function VoiceBar({ v }: { v: VoiceRecorder }) {
  return (
    <div
      className="relative h-10 w-full overflow-hidden rounded-md bg-muted/60"
      data-block="chat-voice-bar"
      data-voice-bar=""
      ref={el => { if (el) v.setBarCapacity(Math.floor(el.clientWidth / (VOICE_BAR.width + VOICE_BAR.gap))); }}
    >
      <div className="absolute inset-0 flex items-center px-1" data-block="chat-voice-bars" style={{ gap: `${VOICE_BAR.gap}px` }}>
        {v.bars.map((h, i) => (
          <span className="shrink-0 rounded-sm bg-recording/70" key={i} style={{ width: `${VOICE_BAR.width}px`, height: `${h}px` }} />
        ))}
      </div>
      <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-md bg-background px-2.5 py-1 text-[length:var(--fs-small)] font-medium tabular-nums shadow-sm">
        {/* the listening sign of AI Elements' own speech input — a ring that goes out, never a loading skeleton's pulse */}
        <span aria-hidden className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-recording/60 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-recording" />
        </span>
        {v.elapsed}
      </span>
    </div>
  );
}

/** Держи — пишет; отпустил — расшифровка. Захват указателя держит кнопку за пальцем, как у полей формы (417). */
function Mic({ v }: { v: VoiceRecorder }) {
  return (
    <PromptInputButton
      aria-label={v.recording ? v.strings.recording : v.strings.mic}
      // «!» — наведение и нажатие кнопки-призрака перекрашивали её обратно, пока палец держит запись
      className={cn(v.recording && "bg-recording/10! text-recording!")}
      data-recording={v.recording ? "true" : "false"}
      data-voice-mic=""
      disabled={v.busy || !v.supported}
      onPointerCancel={v.stop}
      onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); v.start(); }}
      onPointerLeave={v.stop}
      onPointerUp={v.stop}
    >
      {v.busy ? <Spinner /> : <MicIcon className="size-4" />}
    </PromptInputButton>
  );
}

/** Один выбор под строкой: на кнопке — короткая подпись, в списке — пункт и его пояснение. */
function Picker({ p }: { p: ChatPicker }) {
  const now = p.options.find(o => o.value === p.value);
  return (
    <PromptInputSelect disabled={p.disabled} onValueChange={p.onChange} value={p.value}>
      {/* a long choice shrinks with an ellipsis — it never runs under the send button on a narrow phone */}
      <PromptInputSelectTrigger aria-label={p.label} className="h-8 min-w-0 gap-1 px-2 [&>[data-slot=select-value]]:block [&>[data-slot=select-value]]:truncate" data-chat-picker={p.id} size="sm">
        <PromptInputSelectValue>{now?.short ?? now?.label ?? p.value}</PromptInputSelectValue>
      </PromptInputSelectTrigger>
      <PromptInputSelectContent align="start" data-chat-picker-list={p.id} position="popper" side="top">
        <SelectGroup>
          <SelectLabel>{p.label}</SelectLabel>
          {p.options.map(o => (
            <PromptInputSelectItem data-chat-option={o.value} key={o.value} value={o.value}>
              <span className="flex flex-col items-start gap-0.5">
                <span className="text-[length:var(--fs-body)] font-medium">{o.label}</span>
                {o.hint ? <span className="text-[length:var(--fs-small)] text-muted-foreground">{o.hint}</span> : null}
              </span>
            </PromptInputSelectItem>
          ))}
        </SelectGroup>
      </PromptInputSelectContent>
    </PromptInputSelect>
  );
}
