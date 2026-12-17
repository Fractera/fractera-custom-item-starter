import { coreUrl } from "../a2a/log"
import { type CronSchedule } from "./due"
import { sendToOwner } from "./telegram"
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
  const words = s.message?.trim()
  if (!words) return { ok: false, detail: "no message text" }
  // Свой бот — свой канал (закон «Only agents talk to agents» его не запрещает); нет бота — `sendToOwner` молча отвечает «не подключён».
  // ⏰ — тот же знак, что в главном чате: напоминание по расписанию, без модели; сообщение не удаляется (шаг узла 639).
  const own = await sendToOwner(`⏰ ${words}`).catch(() => ({ ok: false, detail: "own bot failed" }))
  const main = await noticeCore(words)
  const ownWord = own.ok ? " · own bot too" : ""
  return { ok: main.ok || own.ok, detail: `${main.detail}${ownWord}` }
}

/** The core's notice door: the words into the node's main chat — the core sends «⏰ Напоминание · <this element>» and them (1–1500
 *  characters), no model, no agent. */
/** `ownBot: false` — this element already said it in its own bot (a matter's nudge with its button): the core sends no copy there
 *  (Roma, 2026-12-17, Telegram 2109: two reminders of one matter in one second); an older core ignores the field and sends it as before. */
export async function noticeCore(text: string, { ownBot = true }: { ownBot?: boolean } = {}): Promise<{ ok: boolean; detail: string }> {
  const me = elementId()
  const core = coreUrl()
  const key = process.env.SETTINGS_SECRET?.trim()
  if (!me) return { ok: false, detail: "this element has no id (OWN-SERVICE-PROPS.json → id)" }
  if (!core) return { ok: false, detail: "the core's address is unknown (NODE_DOMAIN_FILE → logs/runtime.json)" }
  if (!key) return { ok: false, detail: "no node key (SETTINGS_SECRET)" }
  try {
    const r = await fetch(`${core}/api/node/notice`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-node-key": key },
      body: JSON.stringify({ from: me, kind: "reminder", text: text.slice(0, 1500), ...(ownBot ? {} : { ownBot: false }) }),
      signal: AbortSignal.timeout(20_000),
    })
    const b = (await r.json().catch(() => ({}))) as { ok?: boolean; detail?: string; reason?: string }
    return b.ok ? { ok: true, detail: `main chat: ${b.detail ?? "sent"}` } : { ok: false, detail: `the core answered ${r.status}: ${b.reason ?? b.detail ?? "no reason"}` }
  } catch (e) {
    return { ok: false, detail: `the core did not answer: ${(e as Error).message}` }
  }
}
