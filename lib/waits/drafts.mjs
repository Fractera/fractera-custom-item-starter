// A REPLY THAT IS READY AND WAITS FOR «ДА» (core step 1015, part 3; the agreed screen 11: «Черновик подождёт в ленте «Ждут вас»»): it stands in place of its letter, and one whose letter waits no more beside the others. Read, never written.
import { draftsIn } from '../chat/store.mjs'

/** @template {{ id: string }} L @param {any} sql @param {{ letters: L[] | null, more: number }} had `letters` null — the mail was silent: what stood on the screen stands, and nothing is added to it
 *  @returns {Promise<{ letters: any[] | null, more: number }>} a letter with `draft` — the day whose chat holds the reply */
export async function withDrafts(sql, had) {
  if (!had.letters) return had
  const waits = new Map()
  for (const m of await draftsIn(sql, ['waits', 'change', 'maybe']).catch(() => [])) { const d = m.metadata.draft; if (!waits.has(d.thread)) waits.set(d.thread, { d, day: m.chatId.replace(/^mail-/, ''), at: Math.floor(m.metadata.at / 1000) }) }
  const here = new Set(had.letters.map((l) => l.id))
  return { ...had, letters: [...had.letters.map((l) => (waits.has(l.id) ? { ...l, draft: waits.get(l.id).day } : l)),
    ...[...waits].filter(([id]) => !here.has(id)).map(([id, { d, day, at }]) => ({ id, who: d.who || null, address: d.to, line: null, topic: null, state: 'wait_me', term: null, at, draft: day }))] }
}
