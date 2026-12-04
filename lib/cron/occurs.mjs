// THE CALENDAR'S DAY RULE — one source for the element's server (`due.ts`) and for scripts Next does not start (node step 912-2: the
// Mini App's three numbers and the agent's `npm run projects` count «with tasks» and «today» by the same rule the clock fires by).
// Pure functions over a schedule entry of `data/cron.json`: `{ time: "HH:MM", repeat, start: "YYYY-MM-DD", until?, enabled }`.

const pad = (n) => String(n).padStart(2, '0')
/** @param {Date} d */
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** @param {Date} d */
export const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

/** Whether an entry fires on that day (its time aside).
 *  @param {{ repeat: string, start: string, until?: string }} s @param {Date} day @returns {boolean} */
export function occursOn(s, day) {
  const key = ymd(day)
  if (key < s.start || (s.until && key > s.until)) return false
  const [y, m, d] = s.start.split('-').map(Number)
  const start = new Date(y, m - 1, d)
  const dow = day.getDay()
  switch (s.repeat) {
    case 'once': return key === s.start
    case 'daily': return true
    case 'weekdays': return dow >= 1 && dow <= 5
    case 'weekly': return dow === start.getDay()
    case 'monthly': return day.getDate() === start.getDate()
    case 'yearly': return day.getDate() === start.getDate() && day.getMonth() === start.getMonth()
    default: return false
  }
}

/** Switched off: its own `enabled: false`, or «every repeating entry paused» (a one-time entry still fires).
 *  @param {{ repeatsPaused?: boolean }} plan @param {{ enabled?: boolean, repeat: string }} s */
export const isOff = (plan, s) => !s.enabled || (plan.repeatsPaused === true && s.repeat !== 'once')

/** The two questions the Mini App's numbers ask of an entry id: is it on, and does it fire today.
 *  @param {{ repeatsPaused?: boolean, schedules: { id: string, enabled?: boolean, repeat: string, start: string, until?: string }[] } | null} plan
 *  @param {Date} [now] */
export function entryChecks(plan, now = new Date()) {
  const byId = new Map((plan?.schedules ?? []).map((s) => [s.id, s]))
  const on = (id) => { const s = id ? byId.get(id) : null; return Boolean(plan && s && !isOff(plan, s)) }
  return { active: on, today: (id) => on(id) && occursOn(byId.get(id), now) }
}
