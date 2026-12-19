// THE MINI APP'S START PARAMETER — A LINK OPENS THAT VERY MATTER (core step 974-2; Roma, 2026-12-15, Telegram 1531: «рисует кнопку
// перейти в личный штаб, чтобы ты показал мне кнопку и я ушел в Личный Штаб чтобы у нас не было потерянных заданий»). A link
// `t.me/<this bot>?startapp=<x>` opens the bot's Mini App with `tgWebAppStartParam=<x>` in its address (core.telegram.org/bots/webapps,
// read 2026-12-19): the home sends it here (`proxy.ts`), and the door `tg/api/start` opens what it names —
//   f_<file> or a bare file id (the core's reminder window gives the bare id, lib/node/tg-app/reminder-window.cjs) → the file's page;
//   p_<proposal> → its start window (972, `tg/choice/<id>`), or the file it already bore; a proposal deleted → the home.
// The parameter is never trusted beyond an id: it is looked up in this element's own tables. Pure over `sql`.
import { draftOf } from './choices.mjs'
import { getThread } from './threads.mjs'

const PARAM = /^(?:([fp])_)?([a-z0-9]{12,40})$/
const BASE = /^(?:\/[a-z]{2})?$/

/** The path a start parameter leads to on this site (`base` — the language prefix, '' on a site of one language), or null — the home. */
export async function startTarget(sql, raw, base = '') {
  const m = PARAM.exec(String(raw ?? ''))
  if (!m || !BASE.test(String(base))) return null
  const [, kind, id] = m
  const fileAt = async (fileId) => { const f = await getThread(sql, fileId); return f ? `${base}/tg/projects/${f.project}/${f.id}` : null }
  if (kind === 'p') {
    const d = await draftOf(sql, id)
    if (!d) return null
    if (d.file) return fileAt(d.file)
    return d.chosen ? null : `${base}/tg/choice/${d.id}`
  }
  return fileAt(id)
}
