"use client"

// @local — the catalogue's two heaviest screens, loaded only when drawn (core step 995-2; Roma, Telegram 3467: «мини приложение
// открывается все дольше и дольше … ленивую загрузку?»). One route `[...slug]` draws every screen of the Mini App, and Turbopack puts the
// client code of everything its server files import into the entry of EVERY screen — the matter (its chat on AI Elements, the timeline,
// the field) and the artifact (its Markdown) rode the home page too (measured 22 Dec: 20 scripts, 1442 KB raw on every screen;
// `next/dynamic` in the server file split nothing). A dynamic import on the CLIENT side is its own chunk: the server still renders the
// screen, the browser fetches its code with that screen only. Bound to this widget's screens.tsx.
import dynamic from "next/dynamic"

export const TgFileLazy = dynamic(() => import("./file.client").then((m) => m.TgFile))
export const TgArtifactLazy = dynamic(() => import("./artifact.client").then((m) => m.TgArtifact))
