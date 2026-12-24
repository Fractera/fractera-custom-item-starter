// REMINDERS BY PLACE THAT NEVER EXPIRE (node step 918; Roma, Telegram 4047: «в отличие от него эти события не исчезают во времени …
// больше никогда в этом ресторане не заказывать ужин … О вы снова в Париже на этот раз мы точно сможем попасть в Лувр»; 4088: «решение
// которое будет полностью управляться сервером Fractera … если человек доставал телефон например час то нужно считать что пропущено
// несколько таймеров … сразу же запускаем процесс … без искусственного интеллекта нам это ничего не стоит»).
// A matter's reminder waits for a PLACE instead of a minute, in one of four circles — 150 m · 1 km · 5 km · 10 km (the Geo screen's
// small, medium, large and huge, 4103). Two kinds:
//   note — a standing word of a place («never order dinner here again»): it outlives its matter's done or cancelled;
//   plan — the matter's NEXT CONTACT by place instead of by time («the Louvre we missed»): its time entry gives way to it, the safety
//          line of the clock leaves the file alone while it waits (clock.keepTimes), and done, cancelled, «Не напоминать» or a new time end it.
// The server alone checks them, at every point the Mini App sends (an opening, «Рядом», a mark) — Roma's catch-up: one point checks
// every circle at once, so whatever a pocketed phone missed runs at the next opening; no timer, no model, nothing resident. A circle
// fires once per visit: a new visit is a point inside after VISIT_GAP_S with none. A point coarser than a circle cannot say it is inside.
// 🔒 The calendar stays time's one truth: a place is not a time, and nothing here writes data/cron.json. The person's data: this
// element's database only, never git, never sent anywhere but the person's own chat.
import { fileHref } from './clock.mjs'
import { distanceM, far, pointOf, RADII } from './geo.mjs'
import { markEventPlace } from './places.mjs'
import { addEvent, getNode, isId, newId, nowUnix } from './threads.mjs'

export { far, RADII } from './geo.mjs'
export const DEFAULT_RADIUS = 150
export const NEAR_KINDS = ['note', 'plan']
/** A new visit: a point inside after this long with no point inside (Roma's yes to «один раз за визит (12 ч вне радиуса)», 4098). */
export const VISIT_GAP_S = 12 * 3600
/** The most lines and buttons of one message when several circles fire at one point; the rest are counted. */
export const NEAR_MESSAGE_MAX = 8
const NAME_MAX = 120
const WORDS_MAX = 1000
const CLOSED = new Set(['done', 'cancelled'])

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const clip = (s, n) => { const t = clean(s, 10_000); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** One of the four circles, or null. */
export function radiusOf(raw) {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_RADIUS
  const n = Number(raw)
  return RADII.includes(n) ? n : null
}

/** «48.8606,2.3376» → a point, or null. */
export function pointFromText(raw) {
  const m = String(raw ?? '').trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)
  return m ? pointOf(m[1], m[2]) : null
}

/** A row → the reminder. */
export const reminderOf = (row) => (row ? { ...row, event: row.event ?? null, off_why: row.off_why ?? null, inside_at: row.inside_at ?? null, fired_at: row.fired_at ?? null } : null)

/** A checked reminder with the line of its matter's story — not yet written. @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql */
async function reminderRow(sql, file, input, at) {
  if (!file || file.kind !== 'file') throw new Error(`no matter «${clip(input.thread, 40)}» in this element`)
  const kind = String(input.kind ?? 'note')
  if (!NEAR_KINDS.includes(kind)) throw new Error(`the kind is ${NEAR_KINDS.join(' | ')}`)
  if (kind === 'plan' && CLOSED.has(file.state)) throw new Error(`the matter «${clip(file.title, 60)}» is ${file.state} — a plan needs a matter that goes on (reopen it, or set a note)`)
  const name = clean(input.name, NAME_MAX)
  if (!name) throw new Error('a place reminder needs the place\'s name, in the person\'s words (--place)')
  const words = String(input.words ?? '').replace(/\r\n/g, '\n').trim().slice(0, WORDS_MAX)
  if (!words) throw new Error('a place reminder needs its words — what the person reads there')
  const point = pointOf(input.lat, input.lon)
  if (!point) throw new Error('a place reminder needs its point: latitude −90…90 and longitude −180…180')
  const radius = radiusOf(input.radius)
  if (!radius) throw new Error(`the circle is one of ${RADII.join(' | ')} metres`)
  if (input.event !== undefined && input.event !== null && !isId(input.event)) throw new Error('not a step id')
  const id = newId()
  // the visit it is set in never fires it (the person sits in that restaurant now): the track's last point inside the circle, within
  // a visit, counts as seen — a new visit comes VISIT_GAP_S after it
  const lastPoint = (await sql('SELECT at, lat, lon, accuracy FROM tg_places ORDER BY at DESC LIMIT 1', []))[0]
  const seen = lastPoint && at - Number(lastPoint.at) < VISIT_GAP_S && insideOf({ ...point, radius_m: radius }, lastPoint).inside ? Number(lastPoint.at) : null
  return {
    row: { id, thread: file.id, event: input.event ?? null, name, lat: point.lat, lon: point.lon, radius_m: radius, words, kind, state: 'armed', inside_at: seen, created_at: at, updated_at: at },
    // the matter's story says it: a decided step at that place (the graph and «Рядом» find the matter by it)
    record: { kind: 'decided', text: `📍 ${name} · ${far(radius, input.lang)}: ${words}`, source: { channel: 'place', reminder: id } },
  }
}

/** A new reminder of a file. A plan is the file's one next contact by place: an armed plan of the same file gives way to it (off,
 *  «replaced»). A plan needs a matter that is not closed; a note may stand on any. Returns the reminder and the plan it replaced.
 *  A plan of a person's matter goes through `placeNext` (lib/projects/next.mjs): one fact with the hour it takes away.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 *  @param {{ thread: string, name: string, lat: number, lon: number, radius?: number, words: string, kind?: string, event?: string | null, at?: number, lang?: string }} input */
export async function addReminder(sql, input) {
  const at = Number.isInteger(input.at) ? input.at : nowUnix(), file = await getNode(sql, input.thread)
  const { row, record } = await reminderRow(sql, file, input, at)
  const replaced = row.kind === 'plan' ? (await offReminders(sql, { thread: file.id, kinds: ['plan'], why: 'replaced', at }))[0] ?? null : null
  const keys = Object.keys(row)
  await sql(`INSERT INTO tg_place_reminders (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, Object.values(row))
  const step = await addEvent(sql, { thread: file.id, ...record, at })
  await markEventPlace(sql, { event: step.id, name: row.name, lat: row.lat, lon: row.lon, source: 'near' })
  return { reminder: await getReminder(sql, row.id), replaced, file, step: step.id }
}

/** The same plan inside a fact of the engine (`h` — lib/engine/hand.mjs). → { reminder, replaced, step } */
export async function planReminder(h, file, input) {
  const { row, record } = await reminderRow(h.sql, file, { ...input, thread: file.id }, h.at)
  const [replaced = null] = await reminderIds(h.sql, { thread: file.id, kinds: ['plan'] })
  if (replaced) h.alsoIs('near', replaced, { state: 'off', off_why: 'replaced', updated_at: h.at })
  h.also('near', row)
  const step = await h.record(file, record)
  h.also('places', { event: step, thread: file.id, name: row.name, lat: row.lat, lon: row.lon, source: 'near', at: h.at })
  return { reminder: reminderOf({ ...row, off_why: null, fired_at: null, fired_n: 0 }), replaced, step }
}

/** The reminders — of one file, or all; `armed` only by default. Newest first. */
export async function listReminders(sql, { thread = null, all = false } = {}) {
  const where = [thread ? 'thread = ?' : null, all ? null : "state = 'armed'"].filter(Boolean)
  const rows = await sql(`SELECT * FROM tg_place_reminders${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC`, thread ? [thread] : [])
  return rows.map(reminderOf)
}

export async function getReminder(sql, id) {
  if (!isId(id)) return null
  return reminderOf((await sql('SELECT * FROM tg_place_reminders WHERE id = ?', [id]))[0])
}

/** Armed reminders off: one (`id`), or a file's (`thread`, of these `kinds` — both by default). `why` — a word kept with it (quiet,
 *  done, cancelled, replaced, time, off); core step 1006-1: `keepAt` — a reminder whose circle holds this point stays (a step may have a
 *  time AND that very place). Returns the ids switched off. */
export async function offReminders(sql, { id = null, thread = null, kinds = NEAR_KINDS, why = 'off', at = nowUnix(), keepAt = null }) {
  const ids = await reminderIds(sql, { id, thread, kinds, keepAt })
  for (const x of ids) await sql("UPDATE tg_place_reminders SET state = 'off', off_why = ?, updated_at = ? WHERE id = ?", [clean(why, 40) || 'off', at, x])
  return ids
}
/** The armed ones it means. */
export async function reminderIds(sql, { id = null, thread = null, kinds = NEAR_KINDS, keepAt = null }) {
  if (!id && !thread) throw new Error('which reminder: an id or a matter')
  const armed = id
    ? await sql("SELECT id FROM tg_place_reminders WHERE id = ? AND state = 'armed'", [id])
    : await sql(`SELECT id, lat, lon, radius_m FROM tg_place_reminders WHERE thread = ? AND state = 'armed' AND kind IN (${kinds.map(() => '?').join(', ')})`, [thread, ...kinds])
  return (keepAt && !id ? armed.filter((r) => !insideOf(r, keepAt).inside) : armed).map((r) => r.id)
}

/** The file's next contact by place — its armed plan, or null (the card's third face, 918-3). */
export async function placeNextOf(sql, thread) {
  return reminderOf((await sql("SELECT * FROM tg_place_reminders WHERE thread = ? AND state = 'armed' AND kind = 'plan' ORDER BY created_at DESC LIMIT 1", [thread]))[0])
}

/** Is this point inside the circle? A point coarser than the circle (its accuracy wider than the radius) cannot say so. Pure. */
export function insideOf(r, point) {
  const acc = Number(point.accuracy)
  if (Number.isFinite(acc) && acc > r.radius_m) return { inside: false, distance: distanceM(point, r) }
  const distance = distanceM(point, r)
  return { inside: distance <= r.radius_m, distance }
}

/** What one point does to the armed reminders (Roma's catch-up: every circle at once). Pure.
 *  `due` — inside and a new visit (never inside before, or VISIT_GAP_S since the last point inside), the nearest first; `stay` — inside
 *  but the same visit. A reminder outside is untouched. @param {Record<string, any>[]} list @param {{ lat: number, lon: number,
 *  accuracy?: number | null }} point @param {number} now — unix seconds */
export function dueReminders(list, point, now) {
  const due = []
  const stay = []
  if (!pointOf(point?.lat, point?.lon)) return { due, stay }
  for (const r of list) {
    if (r.state !== 'armed') continue
    const { inside, distance } = insideOf(r, point)
    if (!inside) continue
    const fresh = r.inside_at === null || r.inside_at === undefined || now - Number(r.inside_at) >= VISIT_GAP_S
    ;(fresh ? due : stay).push({ r, distance })
  }
  due.sort((a, b) => a.distance - b.distance)
  return { due, stay }
}

/** The same visit goes on: these circles saw the person inside now. */
export async function seenInside(sql, ids, now = nowUnix()) {
  for (const id of ids) await sql('UPDATE tg_place_reminders SET inside_at = ? WHERE id = ?', [now, id])
}

/** What a fired reminder writes — only after the message reached the person (a reminder nobody got would be a lie on the timeline, the
 *  clock's rule): the visit, the count, and one `reminder` step in its file with the place. Returns the step's id. */
export async function firedNear(sql, r, { distance, now = nowUnix(), lang = 'en' }) {
  await sql('UPDATE tg_place_reminders SET inside_at = ?, fired_at = ?, fired_n = fired_n + 1, updated_at = ? WHERE id = ?', [now, now, now, r.id])
  const step = await addEvent(sql, { thread: r.thread, kind: 'reminder', status: 'done', text: `📍 ${r.name} · ${far(distance, lang)}: ${r.words}`,
    source: { channel: 'place', reminder: r.id, distance }, at: now })
  await markEventPlace(sql, { event: step.id, name: r.name, lat: r.lat, lon: r.lon, source: 'near' })
  return step.id
}

/** The whole check of one point — what the place door does: the armed reminders, the due ones to `send` as ONE message (one point, one
 *  message, at most NEAR_MESSAGE_MAX — the rest stay due for the next point), and only when it reached the person each writes its step;
 *  the same visit keeps its mark. `send` — async (items) → { ok, detail }, items [{ r, distance, file }]. A due reminder whose file is
 *  gone is switched off. Returns { due, sent, stay, detail }. */
export async function checkPoint(sql, point, send, { now = nowUnix(), lang = 'en' } = {}) {
  const list = await listReminders(sql)
  if (!list.length) return { due: 0, sent: 0, stay: 0, detail: 'no armed place reminder' }
  const { due, stay } = dueReminders(list, point, now)
  await seenInside(sql, stay.map((d) => d.r.id), now)
  const items = []
  for (const d of due) {
    const file = await getNode(sql, d.r.thread)
    if (!file || file.kind !== 'file') { await offReminders(sql, { id: d.r.id, why: 'no matter', at: now }); continue }
    items.push({ ...d, file })
  }
  if (!items.length) return { due: 0, sent: 0, stay: stay.length, detail: 'nothing new here' }
  const shown = items.slice(0, NEAR_MESSAGE_MAX)
  const r = await send(shown)
  if (!r.ok) return { due: items.length, sent: 0, stay: stay.length, detail: r.detail }
  for (const it of shown) await firedNear(sql, it.r, { distance: it.distance, now, lang })
  return { due: items.length, sent: shown.length, stay: stay.length, detail: r.detail }
}

/** The words of one point's message (pure): each circle that fired — its place, how far in the person's units, the words the agent
 *  wrote in the person's language. `items` [{ r, distance }]. */
export function nearText(items, lang = 'en') {
  return items.map(({ r, distance }) => `📍 ${clip(r.name, 80)} · ${far(distance, lang)}\n${clip(r.words, 600)}`).join('\n\n')
}

/** The whole message of one point (pure): its words and one button per matter into the Mini App (two circles of one matter — one button). */
export function nearMessage(items, lang = 'en') {
  const files = [...new Map(items.map(({ file }) => [file.id, file])).values()]
  return { text: nearText(items, lang), buttons: files.map((file) => ({ label: `📍 ${clip(file.title, 56)}`, href: fileHref(file, lang) })) }
}
