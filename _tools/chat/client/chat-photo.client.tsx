"use client";

import type { ChatAttachment } from "../types/chat";

// БОЛЬШОЕ ФОТО В СООБЩЕНИИ (узел 968-B1; макет, одобренный Ромой 1156). Библиотека рисует картинку только квадратом 96 px или
// строкой 48 px — для ленты дела этого мало: человек присылает фото поломки, и его надо видеть целиком, во всю ширину пузыря.
// 🔒 Отдельный файл инструмента, а не правка библиотеки: `components/ai-elements/` чужой и обновляется её командой.
// 🔒 Только картинки с адресом: без адреса остаётся строка-подпись в `ChatAttachments`, как было (80-6).

type Image = Extract<ChatAttachment, { kind: "audio" | "image" | "video" | "document" }>;

/** Картинки с адресом — отдельно от остальных вложений: они рисуются здесь большими. */
export function splitPhotos(items: ChatAttachment[] | undefined): { photos: Image[]; rest: ChatAttachment[] } {
  const photos: Image[] = [];
  const rest: ChatAttachment[] = [];
  for (const item of items ?? []) {
    if (item.kind === "image" && item.url) photos.push(item);
    else rest.push(item);
  }
  return { photos, rest };
}

export function ChatPhotos({ photos }: { photos: Image[] }) {
  if (photos.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-block="chat-photos" data-chat-photos={photos.length}>
      {photos.map((photo, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- a file of the element's own storage behind its locked door: next/image cannot fetch it
        <img
          alt={photo.name ?? ""}
          className="w-full max-w-80 rounded-lg border border-border"
          data-block="chat-photo"
          decoding="async"
          key={`${photo.url}-${i}`}
          loading="lazy"
          src={photo.url}
        />
      ))}
    </div>
  );
}
