"use client"
// @local — the mail of a day loads with its own screen only and is never drawn on the server: a drawn page is kept for a while, and a day turns at its person's midnight and holds their own letters (core step 1015). Bound to index.tsx.
import dynamic from "next/dynamic"
import { DayWait } from "./wait"

export const MailDayLazy = dynamic(() => import("./day.client").then((m) => m.MailDayScreen), { ssr: false, loading: () => <DayWait whole /> })
