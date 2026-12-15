"use client";

import { FileText } from "lucide-react";
import type { ChatAttachment } from "../types/chat";

// БОЛЬШОЕ ФОТО В СООБЩЕНИИ (узел 968-B1; макет, одобренный Ромой 1156). Библиотека рисует картинку только квадратом 96 px или
// строкой 48 px — для ленты дела этого мало: человек присылает фото поломки, и его надо видеть целиком, во всю ширину пузыря.
// 🔒 Отдельный файл инструмента, а не правка библиотеки: `components/ai-elements/` чужой и обновляется её командой.
// 🔒 Только вложения с адресом: без адреса остаётся строка-подпись в `ChatAttachments`, как было (80-6).
//
// 1.2.0 (узел 968-B4-3; Рома 1209: «Вложения должны содержать реальное превью а не текст фото», макет раунда 3, его «да» 23:54):
// видео — своим первым кадром через собственный `<video>` платформы (кадр, длина и ▶ — её, слов инструмента не нужно; `#t=0.1` просит
// кадр там, где `preload="metadata"` его не рисует), голос и звук — собственным `<audio>`, документ — карточкой: плитка, имя, вид по
// типу содержимого.

type Media = Extract<ChatAttachment, { kind: "audio" | "image" | "video" | "document" }>;

/** Картинки, видео, звук и документы с адресом — отдельно от остальных вложений: они рисуются здесь в полный рост. */
export function splitPhotos(items: ChatAttachment[] | undefined): { photos: Media[]; rest: ChatAttachment[] } {
  const photos: Media[] = [];
  const rest: ChatAttachment[] = [];
  for (const item of items ?? []) {
    if (item.kind !== "place" && item.kind !== "event" && item.url) photos.push(item);
    else rest.push(item);
  }
  return { photos, rest };
}

/** Вид документа одним словом: из типа содержимого, иначе из расширения имени; не узнан — пусто. */
function kindOf(item: Media): string {
  const sub = item.mediaType?.split("/")[1]?.split(/[+;.-]/)[0] ?? "";
  if (sub && sub !== "octet") return sub.toUpperCase();
  const ext = item.name?.match(/\.([a-z0-9]{1,5})$/i)?.[1];
  return ext ? ext.toUpperCase() : "";
}

const FRAME = "w-full max-w-80 rounded-lg border border-border";

export function ChatPhotos({ photos }: { photos: Media[] }) {
  if (photos.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-block="chat-photos" data-chat-photos={photos.length}>
      {photos.map((item, i) => {
        const key = `${item.url}-${i}`;
        if (item.kind === "video") {
          const src = item.url && !item.url.includes("#") ? `${item.url}#t=0.1` : item.url;
          return (
            <video
              aria-label={item.name ?? undefined}
              className={`${FRAME} bg-muted`}
              controls
              data-block="chat-video"
              key={key}
              playsInline
              preload="metadata"
              src={src}
            />
          );
        }
        if (item.kind === "audio") {
          return <audio aria-label={item.name ?? undefined} className="w-full max-w-80" controls data-block="chat-audio" key={key} preload="metadata" src={item.url} />;
        }
        if (item.kind === "document") {
          const kind = kindOf(item);
          return (
            <a className="flex w-full max-w-80 items-center gap-3 rounded-lg border border-border bg-background p-3" data-block="chat-document" href={item.url} key={key}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted" data-block="chat-document-tile">
                <FileText aria-hidden className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col" data-block="chat-document-text">
                <span className="truncate font-medium leading-snug">{item.name ?? kind}</span>
                {kind && item.name ? <span className="text-muted-foreground text-[length:var(--fs-small)]">{kind}</span> : null}
              </span>
            </a>
          );
        }
        return (
          // eslint-disable-next-line @next/next/no-img-element -- a file of the element's own storage behind its locked door: next/image cannot fetch it
          <img
            alt={item.name ?? ""}
            className={FRAME}
            data-block="chat-photo"
            decoding="async"
            key={key}
            loading="lazy"
            src={item.url}
          />
        );
      })}
    </div>
  );
}
