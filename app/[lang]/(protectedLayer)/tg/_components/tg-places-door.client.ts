"use client"
// @local — the Mini App's talk with the door of the person's own places (core step 996-2, `tg/api/places`): the list, a search on the map, what
// stands under a finger, a new place, a change, a delete. The words and the points travel in the body, never in an address.
import type { Told } from "@/lib/maps/told.mjs"

export type MyPlace = { id: string; name: string; lat: number; lon: number; kind: "home" | "work" | "other"; shared: boolean; mine: boolean; address: string | null; at: number }
/** A ready street map a screen may draw: its box, an island or not, a point of the person's inside it. */
export type MapArea = { id: string; name: string; box: number[]; sea: boolean; eye: { lat: number; lon: number } | null }
export type Found = { lat: number; lon: number; name: string; address: string | null; exact: boolean; guess: boolean; away: number | null }
/** Why nothing was found — a word of the engine, already checked by the door. */
export type Why = "not-found" | "no-area" | "link-unreadable" | "wait" | "away"
export type PlacesAnswer = {
  ok?: boolean; error?: string; places?: MyPlace[]; place?: MyPlace; areas?: MapArea[]; alone?: boolean
  /** 1010: what the person once told that these words mean, with the place it names */
  told?: Told[]
  found?: Found[]; reason?: Why | null; away?: "none" | "silent" | null; area?: string | null
}

export async function placesDoor(lang: string, body?: object): Promise<PlacesAnswer> {
  try {
    const init: RequestInit = body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}
    return (await (await fetch(`/${lang}/tg/api/places`, { cache: "no-store", ...init })).json()) as PlacesAnswer
  } catch { return { ok: false, error: "offline", reason: "away", away: "silent" } }
}

/** The map that holds this point; without a point or outside every map — the first one. */
export const areaAt = (areas: MapArea[], p: { lat: number; lon: number } | null | undefined): MapArea | null =>
  (p ? areas.find(({ box: [w, s, e, n] }) => p.lon >= w && p.lon <= e && p.lat >= s && p.lat <= n) : null) ?? areas[0] ?? null
