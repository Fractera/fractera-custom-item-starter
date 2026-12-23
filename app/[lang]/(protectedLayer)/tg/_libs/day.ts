import "server-only"
import { toneOf, type TgTone } from "@/components/tg/tg-tone"
import { readSchedule, elementDirOf } from "@/lib/cron/pen.mjs"
import { dayOf, facesOf, plannedIn } from "@/lib/day/day.mjs"
import { db } from "@/lib/db"
import { runningNow } from "@/lib/matters/dispatch.mjs"
import { projects } from "./projects"

// THE DAY FOR THE SCREENS (core step 1006-2): what `lib/day/day.mjs` gathers, dressed for the Mini App — the path of a matter in the person's
// words, the colour of its group, the address of its talk. A row of no matter (the calendar's own entry) leads to «Cron».

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

export type DayPlace = { name: string; id?: string; lat?: number; lon?: number }
/** A row of the day; `from`, `to`, `leave`, `movedTo` — unix seconds. `entry` — what «Выполнено» closes, null — nothing to close. */
export type DayRow = {
  id: string; entry: string | null; file: string | null; title: string; path: string; tone: TgTone; icon: string; chat: string; done: boolean
  from: number; to: number; assumed: boolean; itself: boolean; running?: boolean; movedTo: number | null; text: string | null; place: DayPlace | null
  /** what «План» draws of its matter: the freshest artifact, how many there are, the drawn cover */
  art: string | null; arts: number; cover: string | null
}
/** `check` — the code asks about it this day, nobody planned it */
export type DayTimeless = Pick<DayRow, "id" | "title" | "path" | "tone" | "icon" | "chat" | "done"> & { check?: boolean }
export type Day = { now: number; matters: DayRow[]; timeless: DayTimeless[]; planned?: number[] }

type Person = { who: string | null; alone: boolean }
type Span = { from: number; to: number }

export async function dayFor(lang: string, person: Person, span: Span, months: Span | null): Promise<Day> {
  const plan = readSchedule(elementDirOf())
  const now = Math.floor(Date.now() / 1000)
  const runs = now >= span.from && now < span.to ? await runningNow() : []
  const [day, planned] = await Promise.all([dayOf(sql, plan, { ...span, now, person, runs }), months ? plannedIn(sql, plan, months) : undefined])
  const faces = await facesOf(sql, day.matters.map((r: Row) => r.file))
  const groups = new Map(projects(lang).flatMap((s) => s.groups.map((g) => [g.slug, g] as const)))
  const dress = (r: Row) => {
    const [g, i] = String(r.project ?? "").split("/")
    const group = groups.get(g) ?? null
    const item = group?.items.find((x) => x.slug === i)?.title ?? null
    const tail = r.matter && r.matter !== r.title ? r.matter : item
    return {
      id: r.id, title: r.title, done: r.done, path: [group?.title, tail].filter(Boolean).join(" › "), icon: group?.icon ?? "calendar-days",
      tone: group ? toneOf(group.icon) : ("gray" as TgTone), chat: r.file ? `/${lang}/tg/projects/${r.project}/${r.file}` : `/${lang}/tg/cron`,
    }
  }
  const matters = day.matters.map((r: Row) => ({
    ...dress(r), entry: r.file ? r.entry : null, file: r.file, from: r.from, to: r.to, assumed: r.assumed, itself: r.itself,
    ...(r.running ? { running: true } : {}), movedTo: r.movedTo, text: r.text, place: r.place,
    ...(faces.get(r.file) ?? { art: null, arts: 0, cover: null }),
  }))
  return { now, matters, timeless: day.timeless.map((r: Row) => ({ ...dress(r), ...(r.check ? { check: true } : {}) })), ...(planned ? { planned } : {}) }
}
