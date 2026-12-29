import "server-only"
import { toneOf, type TgTone } from "@/components/tg/tg-tone"
import { zoneNow } from "@/lib/clock.mjs"
import { readSchedule, elementDirOf } from "@/lib/cron/pen.mjs"
import { dayOf, facesOf, plannedIn } from "@/lib/day/day.mjs"
import { offerFor, type PlanAsk } from "@/lib/day/plan.mjs"
import { waysOf } from "@/lib/day/ways.mjs"
import { db } from "@/lib/db"
import { roadKept } from "@/lib/maps/road.mjs"
import { runningNow } from "@/lib/matters/dispatch.mjs"
import { listMyPlaces } from "@/lib/projects/my-places.mjs"
import { marker } from "./mark"
import { groupsBySlug } from "./projects"

// THE DAY FOR THE SCREENS (core step 1006-2): what `lib/day/day.mjs` gathers, dressed for the Mini App — the path of a matter in the person's
// words, the colour of its group, the address of its talk. A row of no matter (the calendar's own entry) leads to «Cron».

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

export type DayPlace = { name: string; id?: string; lat?: number; lon?: number }
/** A row of the day; `from`, `to`, `leave`, `movedTo` — unix seconds. `entry` — what «Выполнено» closes, null — nothing to close. */
export type DayRow = {
  id: string; entry: string | null; file: string | null; title: string; path: string; tone: TgTone; icon: string; chat: string; done: boolean; /** when it was closed */ doneAt?: number | null
  /** `starts` — `from` once more: the screens turn `from` into the minute of a day */
  from: number; starts: number; to: number; assumed: boolean; itself: boolean; running?: boolean; movedTo: number | null; text: string | null; place: DayPlace | null
  /** 1036-5: by whose clock its hour lives, in words; null — by the one of today */
  mark: string | null
  /** what «План» draws of its matter: the freshest artifact, how many there are, the drawn cover */
  art: string | null; arts: number; cover: string | null
}
/** `check` — the code asks about it this day, nobody planned it */
export type DayTimeless = Pick<DayRow, "id" | "title" | "path" | "tone" | "icon" | "chat" | "done"> & { check?: boolean }
export type Day = { now: number; matters: DayRow[]; timeless: DayTimeless[]; planned?: number[] }

type Person = { who: string | null; alone: boolean }
type Span = { from: number; to: number }

/** The roads of a day (1006-6): from the person's home through its stops and back, counted by the node's engine as «Дорога» says, by the clock of this
 *  element's person. The phone names the day, never a point or a zone: what goes to the engine is gathered here. */
export async function waysFor(person: Person, span: Span) {
  const now = Math.floor(Date.now() / 1000)
  const [{ matters }, places, road] = await Promise.all([dayOf(sql, readSchedule(elementDirOf()), { ...span, now, person }), listMyPlaces(sql, person), roadKept(sql, person)])
  const home = places.find((p: Row) => p.mine && p.kind === "home") ?? null
  const ways = await waysOf(matters, { from: span.from, now, zone: zoneNow(), home, road })
  return ways.ok && home ? { ...ways, homeName: home.name as string } : ways
}

export type DayOffer = Pick<PlanAsk, "id" | "sign" | "title" | "line" | "foot" | "rows">
/** What would make this day lighter (1009, line 4), or null. A question of the screen: it is kept as asked, so it is never told a second time in the chat. */
export async function offerOf(lang: string, person: Person, span: Span): Promise<DayOffer | null> {
  const { offer } = await offerFor(sql, elementDirOf(), { at: span.from + 43_200, lang, person, zone: zoneNow() })
  return offer && { id: offer.id, sign: offer.sign, title: offer.title, line: offer.line, foot: offer.foot, rows: offer.rows }
}

export async function dayFor(lang: string, person: Person, span: Span, months: Span | null): Promise<Day> {
  const plan = readSchedule(elementDirOf())
  const now = Math.floor(Date.now() / 1000)
  const runs = now >= span.from && now < span.to ? await runningNow() : []
  const [day, planned] = await Promise.all([dayOf(sql, plan, { ...span, now, person, runs, mark: marker(lang) }), months ? plannedIn(sql, plan, months) : undefined])
  const faces = await facesOf(sql, day.matters.map((r: Row) => r.file))
  const groups = groupsBySlug(lang)
  const dress = (r: Row) => {
    const [g, i] = String(r.project ?? "").split("/")
    const group = groups.get(g) ?? null
    const item = group?.items.find((x) => x.slug === i)?.title ?? null
    const tail = r.matter && r.matter !== r.title ? r.matter : item
    return {
      id: r.id, title: r.title, done: r.done, doneAt: r.doneAt ?? null, path: [group?.title, tail].filter(Boolean).join(" › "), icon: group?.icon ?? "calendar-days",
      tone: group ? toneOf(group.icon) : ("gray" as TgTone), chat: r.file ? `/${lang}/tg/projects/${r.project}/${r.file}` : `/${lang}/tg/cron`,
    }
  }
  const matters = day.matters.map((r: Row) => ({
    ...dress(r), entry: r.file ? r.entry : null, file: r.file, from: r.from, starts: r.from, to: r.to, assumed: r.assumed, itself: r.itself,
    ...(r.running ? { running: true } : {}), movedTo: r.movedTo, text: r.text, place: r.place, mark: r.mark ?? null,
    ...(faces.get(r.file) ?? { art: null, arts: 0, cover: null }),
  }))
  return { now, matters, timeless: day.timeless.map((r: Row) => ({ ...dress(r), ...(r.check ? { check: true } : {}) })), ...(planned ? { planned } : {}) }
}
