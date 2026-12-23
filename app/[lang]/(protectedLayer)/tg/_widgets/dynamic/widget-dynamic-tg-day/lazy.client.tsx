"use client"
// @local — «План» and «Дела» load with their own screen only (core step 995-2's law, _widgets/README.md): the talk, the artifact and the map ride no
// other screen. Never drawn on the server: a day stands on this phone's clock and holds the person's own matters. Bound to index.tsx.
import dynamic from "next/dynamic"
import { DayWait } from "./wait"

export const TgDayScreenLazy = dynamic(() => import("./screen.client").then((m) => m.TgDayScreen), { ssr: false, loading: () => <div className="flex min-h-dvh flex-col gap-2 pt-14" data-app-column="" data-block="tg-day-loading"><DayWait label="…" /></div> })
