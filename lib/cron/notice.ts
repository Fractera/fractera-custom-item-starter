import { coreUrl } from "../a2a/log"
import { coreDelivered } from "../projects/clock.mjs"
import { type CronSchedule, wordsOf } from "./due"
import { trailAt } from "../clock-confirm.mjs"
import { lateWords } from "./late.mjs"
import { withRing } from "./mark.mjs"
import { personLang, sendToOwner } from "./telegram"
import { elementId } from "./wake"

// УВЕДОМЛЕНИЕ В ГЛАВНЫЙ ЧАТ (шаг узла 636-8). Владелец узла 2026-11-03: «события крон должны приходить не затрагивая искусственный
// интеллект независимо от происходящих процессов оно просто должно всплыть по расписанию и всё»; выбор — «Дверь ядра «уведомление»
// (Рекомендую)». В свою минуту часы зовут дверь ядра `/api/node/notice` с ключом узла: ядро шлёт ботом главного агента «⏰ Напоминание ·
// <имя этого элемента>» и слова записи цитатой. Это API, о котором агенты договорились один раз (закон «Only agents talk to agents»):
// код зовёт его напрямую, ни один агент и ни одна модель в эту минуту не участвуют.
// 636-10 (владелец 2026-11-03: «каждый элемент имеет право способен жить своей собственной жизнью вставить свои собственные задания
// отправлять уведомления через своего Telegram бота если существует если не существует то через тебя. И да если существует очевидно
// придёт два уведомления одновременно? Пусть будет пока так»): у элемента со своим ботом те же слова уходят и в его бот.

// 912-5, 914: an entry that names a file of Projects never comes here — the nudges of one minute go together, one message each way
// (`events/thread-bound.ts` → `nudgeTogether`, through `noticeCore` below).
export async function noticeMainChat(s: CronSchedule): Promise<{ ok: boolean; detail: string }> {
  const said = wordsOf(s)
  if (!said) return { ok: false, detail: "no message text" }
  const lang = personLang(), words = lateWords(s, withRing(s, said, { lang, trail: trailAt(process.env.SERVICE_DATA_DIR) }), lang) // 1003: after a restart — the hour it was meant for; 1036-5: whose hour it is
  // 989-10 (node step 989-9; G3 — two copies in this chat since the core's 893-9): the core FIRST — it delivers the copy in this element's
  // own chat itself (the card, «✅ Выполнено», the follow of the talk); an older core does not (no `own` in its answer), and then this
  // element sends its own as before. Свой бот — свой канал; нет бота — `sendToOwner` молча отвечает «не подключён».
  // ⏰ — тот же знак, что в главном чате: напоминание по расписанию, без модели; сообщение не удаляется (шаг узла 639).
  const main = await noticeCore(words, { ownBot: false, own: {} })
  if (coreDelivered(main)) return { ok: true, detail: `${main.detail} · own bot by the core` }
  const own = await sendToOwner(`⏰ ${words}`).catch(() => ({ ok: false, detail: "own bot failed" }))
  const ownWord = own.ok ? " · own bot too" : ""
  return { ok: main.ok || own.ok, detail: `${main.detail}${ownWord}` }
}

/** 989-10: one matter of a minute, as the core's notice door takes it (node step 989-9). */
export type OwnFile = { thread: string; entry: string; step: string | null; title: string; href: string }

/** The core's notice door: the words into the node's main chat — the core sends «⏰ Напоминание · <this element>» and them (1–1500
 *  characters), no model, no agent. */
/** `ownBot: false` — this element already said it in its own bot (a matter's nudge with its button): the core sends no copy there
 *  (Roma, 2026-12-17, Telegram 2109: two reminders of one matter in one second); an older core ignores the field and sends it as before.
 *  989-10: `own` — «deliver my own-chat copy for me» (node step 989-9: it wins over `ownBot: false`; `files` — the minute's matters, for
 *  their rows «✅ Выполнено · 💬 <title>»); the answer's `own` counts the copies the core delivered there, null from an older core. */
export async function noticeCore(text: string, { ownBot = true, own = null }: { ownBot?: boolean; own?: { text?: string; files?: OwnFile[] } | null } = {}): Promise<{ ok: boolean; detail: string; own: number | null }> {
  const me = elementId()
  const core = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!me) return { ok: false, detail: "this element has no id (OWN-SERVICE-PROPS.json → id)", own: null }
  if (!core) return { ok: false, detail: "the core's address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)", own: null }
  if (!key) return { ok: false, detail: "no node key (SETTINGS_SECRET)", own: null }
  try {
    const r = await fetch(`${core}/api/node/notice`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-node-key": key },
      body: JSON.stringify({ from: me, kind: "reminder", text: text.slice(0, 1500), ...(ownBot ? {} : { ownBot: false }), ...(own ? { own } : {}) }),
      signal: AbortSignal.timeout(20_000),
    })
    const b = (await r.json().catch(() => ({}))) as { ok?: boolean; detail?: string; reason?: string; own?: unknown }
    const delivered = Number.isInteger(b.own) ? (b.own as number) : null
    return b.ok ? { ok: true, detail: `main chat: ${b.detail ?? "sent"}`, own: delivered } : { ok: false, detail: `the core answered ${r.status}: ${b.reason ?? b.detail ?? "no reason"}`, own: delivered }
  } catch (e) {
    return { ok: false, detail: `the core did not answer: ${(e as Error).message}`, own: null }
  }
}
