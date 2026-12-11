"use client"
// @local — where the person is, asked by this element's Mini App (node step 917; Roma, Telegram 4026, 4032). Inside Telegram — its
// LocationManager over the web events, word for word as Telegram's own telegram-web-app.js does it (read 2026-12-06): post
// `web_app_check_location` → `location_checked` { available, access_requested, access_granted }; post `web_app_request_location` →
// `location_requested` { available, latitude, longitude, horizontal_accuracy } — the client asks the person once per bot and never again
// (core.telegram.org/api/web-events); `web_app_open_location_settings` only in answer to a press. Mini Apps 8.0 and later. Outside
// Telegram (the node's panel in a browser) — the browser's own geolocation. The events come through the bridge (`tg-event`).

import { tgPost } from "@/components/tg/tg-bridge.client"

export type Point = { lat: number; lon: number; accuracy: number | null; at: number }
export type LocationState = "ok" | "denied" | "unavailable"

/** A point taken less than two minutes ago is the person's point still: «Рядом» on another screen does not ask again. */
const FRESH_MS = 2 * 60_000
let last: Point | null = null

function versionAtLeast(min: number): boolean {
  try {
    const v = new URLSearchParams(sessionStorage.getItem("tg-launch") ?? window.location.hash.slice(1)).get("tgWebAppVersion")
    return v ? Number.parseFloat(v) >= min : false
  } catch { return false }
}

const insideTelegram = () => typeof window !== "undefined" && Boolean((window as Window & { TelegramWebviewProxy?: unknown }).TelegramWebviewProxy || window.parent !== window)

/** One Telegram event, or null after `ms`. */
function nextEvent(type: string, ms: number): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    const done = (data: Record<string, unknown> | null) => { window.removeEventListener("tg-event", on as EventListener); clearTimeout(timer); resolve(data) }
    const on = (e: CustomEvent<{ type: string; data: unknown }>) => { if (e.detail?.type === type) done((e.detail.data as Record<string, unknown>) ?? {}) }
    const timer = setTimeout(() => done(null), ms)
    window.addEventListener("tg-event", on as EventListener)
  })
}

/** The browser's own geolocation — the panel outside Telegram. */
function browserPoint(): Promise<Point | LocationState> {
  if (!("geolocation" in navigator)) return Promise.resolve("unavailable")
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(
    (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy ?? null, at: Date.now() }),
    (err) => resolve(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
    { enableHighAccuracy: true, timeout: 15_000, maximumAge: FRESH_MS },
  ))
}

/** Telegram's LocationManager: whether location is there and allowed for this bot — asks the person nothing. */
async function telegramCheck(): Promise<{ available: boolean; requested: boolean; granted: boolean } | null> {
  const wait = nextEvent("location_checked", 3000)
  tgPost("web_app_check_location")
  const d = await wait
  return d ? { available: Boolean(d.available), requested: Boolean(d.access_requested), granted: Boolean(d.access_granted) } : null
}

/** The person's point now: a fresh one is reused; `silent` — never show a prompt (the opening in «open» mode). */
export async function currentPoint({ silent = false }: { silent?: boolean } = {}): Promise<Point | LocationState> {
  if (last && Date.now() - last.at < FRESH_MS) return last
  if (!insideTelegram() || !versionAtLeast(8)) {
    if (silent) return "unavailable"
    const p = await browserPoint()
    if (typeof p !== "string") last = p
    return p
  }
  const c = await telegramCheck()
  if (!c || !c.available) return "unavailable"
  if (c.requested && !c.granted) return "denied"
  if (silent && !c.granted) return "denied"
  const wait = nextEvent("location_requested", 60_000)
  tgPost("web_app_request_location")
  const d = await wait
  if (!d || !d.available || typeof d.latitude !== "number" || typeof d.longitude !== "number") return d ? "denied" : "unavailable"
  last = { lat: d.latitude, lon: d.longitude, accuracy: typeof d.horizontal_accuracy === "number" ? d.horizontal_accuracy : null, at: Date.now() }
  return last
}

/** Telegram's settings of location for bots — only in answer to a press (the client ignores it otherwise). */
export function openLocationSettings() { tgPost("web_app_open_location_settings") }

/** A link opened outside the Mini App (Telegram's `web_app_open_link`; a browser tab outside Telegram) — only in answer to a press. */
export function openOutside(url: string) {
  if (insideTelegram()) tgPost("web_app_open_link", { url })
  else window.open(url, "_blank", "noopener")
}

/** The Google Maps address of a point (developers.google.com/maps/documentation/urls — universal, no key: the app when installed). */
export const googleMapsUrl = (lat: number, lon: number) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`

/** Keep a point in this element's track (the place door) — every point checks the reminders by place there too (918); `check` — a point
 *  for those circles only, never kept. */
export async function keepPoint(lang: string, p: Point, extra: { kind?: "point" | "mark" | "check"; event?: string } = {}): Promise<boolean> {
  try {
    const r = await fetch(`/${lang}/tg/api/place`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: extra.kind ?? "point", event: extra.event, lat: p.lat, lon: p.lon, accuracy: p.accuracy }) })
    return r.ok
  } catch { return false }
}
