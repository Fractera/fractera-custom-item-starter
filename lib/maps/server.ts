// The maps' two server hands (core step 996, part 1): this element's own database for the list, and its own bot for «Карта … загружена».
import { db } from "@/lib/db"
import { sendWithButtons } from "@/lib/projects/telegram.mjs"
import { heardReady } from "./areas.mjs"
import { mapsMessage } from "./words.mjs"

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export const mapsSql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

/** Every area that ended and was not told goes to the person who pressed «Загрузить», with a button into the screen. → the areas told. */
export function tellMaps(lang: string) {
  return heardReady(mapsSql, async (a: Row) => {
    if (!a.by) return false
    const m = mapsMessage(a, lang)
    const r = await sendWithButtons(process.env, { chat: String(a.by), text: m.text, buttons: m.buttons, max: 1 })
    if (!r.ok) console.warn(`[maps] «${a.name}» ${a.state}: the person was not told — ${r.detail}`)
    return r.ok
  }, { lang })
}
