"use client"
// @local — the Mini App's talk with the door of the road (core step 996-4, `tg/api/road`): how this person counts it, one press, one road counted.

export type RoadBy = "car" | "foot" | "bicycle"
export type RoadCount = "streets" | "line" | "fixed"
export type Road = { by: RoadBy; spare: number; count: RoadCount }
/** One road counted: `how` — what really counted it; `why` — the streets were asked and could not answer. */
export type RoadTrip = { minutes: number; spare: number; all: number; metres: number | null; line: [number, number][] | null; how: RoadCount; why: "no-area" | "away" | "not-found" | null }
export type RoadAnswer = { ok?: boolean; error?: string; road?: Road; trip?: RoadTrip }

export async function roadDoor(lang: string, body?: object): Promise<RoadAnswer> {
  try {
    const init: RequestInit = body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}
    return (await (await fetch(`/${lang}/tg/api/road`, { cache: "no-store", ...init })).json()) as RoadAnswer
  } catch { return { ok: false, error: "offline" } }
}
