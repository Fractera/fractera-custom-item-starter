// WHAT THE PERSON IS ASKED ABOUT A MATTER (core step 1011-3; Roma, 2026-12-24, Telegram 4110: code asks, never an instruction). One question at a time in a matter. 🔒 Its hour is the
// matter's own CHECK on the calendar that carries `ask` and the question's words: so it comes again after 1, 3, 7 and 30 days by the safety line that is there (914), several of one
// minute go as one message, and a version before, after «Вернуть», reads an ordinary check. A question whose thing came true meanwhile leaves by itself (`settleQuestions`).
// Core step 1011-6: `present: 'live'` — the person talks with the planner this minute: the question is a message of its own in their chat with its own buttons (`live.mjs`), and the talk ends with
// one card (`cardOf`).
import { catalogOf, entryOf, passed } from '../cron/pen.mjs'
import { occursOn, ymd } from '../cron/occurs.mjs'
import { CHECK_TIME, defaultAt, isCheck, isQuiet, nextCheck, planCheck } from '../projects/clock.mjs'
import { actorOf, atWork, drafts, hashOf, settleActions, whom } from './actions.mjs'
import { hereOf, homeOf, personIn } from './choices.mjs'
import { DECIDE, eventById, INVITE, lead, LIVE } from './events.mjs'
import { anchorsOf, nextAsk, occasionOf, shareOf, shopOf, buys } from './order.mjs'
import { byId, dead, lineOf, optionsOf, settleForks, toChoose } from './forks.mjs'
import { questionRow } from './hand.mjs'
import { lastTime, LENGTHS, lengthUnknown, lengthWord } from './lasts.mjs'

const CLOSED = new Set(['done', 'cancelled'])
/** Nobody is asked anything new outside these hours, unless they are here themselves. */
export const DAY = { from: 8, to: 22 }
const unix = (d) => Math.floor(d.getTime() / 1000)
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

const WORDS = {
  ru: {
    done: (t) => [`Получилось? «${t}»`, [['yes', 'Да, готово'], ['no', 'Нет']]],
    when: (t) => [`Когда? «${t}»`, [['any', 'Подбери сам'], ['words', 'Напишу']]],
    where: (t) => [`Где? «${t}»`, [['later', 'Пока не решил'], ['words', 'Напишу']]],
    decide: (t) => [`${t}: что решил?`, [['later', 'Пока не решил'], ['words', 'Напишу']]],
    // 1011-11, the planner's own chat: the lead is said lightly, the question itself in **bold**
    here: (known) => (known ? 'Начнём с главного: **где ты сейчас?** Этого места я ещё не знаю. Как его назовём?' : 'Начнём с главного: **где ты сейчас?** От этого места и буду считать дорогу.'),
    hereAt: { home: 'Понял, ты дома. **Где твой дом?** Возьму точку с телефона, покажи на карте или напиши адрес.', work: 'Понял, ты на работе. **Где она?** Возьму точку с телефона или покажи на карте.' }, takePoint: '📍 Взять точку с телефона', showMap: '🗺 Показать на карте', lostYou: 'Этого я не понял. ', allRight: 'Хорошо. ',
    whereGo: (t) => `**Где это будет?** «${t}»`, nearGo: '**Рядом с чем искать место?** Можно выбрать несколько.', places: (t) => `**Куда едем: «${t}»?** Нажми на место: покажу его на карте.`, noPlaces: (t) => `**Куда едем: «${t}»?** Рядом на карте ничего подходящего не нашёл. Найди своё место или напиши словами.`,
    whereSpot: (t) => `**Где будет «${t}»?**`, near: '**Рядом с чем искать магазины?** Можно выбрать несколько.', shops: (t) => `**Где берём: «${t}»?** Нажми на магазин: покажу его на карте.`, noShops: (t) => `**Где берём: «${t}»?** Рядом на карте ничего подходящего не нашёл. Найди своё место или напиши словами.`,
    guests: '**Кого позовём?** Вот с кем ты уже собирался. Можно выбрать несколько или написать имена.', nobody: '**Кого позовём?** Напиши имена.', hours: (t) => `**Когда?** «${t}»`, long: (t, at) => `**Сколько это продлится?** «${t}»${at ? `, начало в ${at}` : ''}`, longs: (t, l) => `${t}: ${l}`, unknownLong: 'Пока не знаю', lastTime: (t, l) => `Посмотрел: в прошлый раз на «${t}» стояло ${l}.`, sameLong: (l) => `Так же: ${l}`,
    home: '🏠 Дом', work: '💼 Работа', name: 'Назову сам', map: '📍 На карте', atHomeSpot: '🏠 Дома', mapSpot: '📍 Адрес или точка на карте', nearHome: 'Рядом с домом', nearHere: 'Где я сейчас', nearSpot: (t) => `Где будет «${t}»`, own: '🔍 Найти свой', onward: (n) => (n ? `Дальше · выбрано ${n}` : 'Дальше'), otherTime: 'Другое время',
    nearest: { home: 'Ближе всего к твоему дому', here: 'Ближе всего к тебе сейчас', spot: 'Ближе всего к месту встречи' }, away: { home: 'Недалеко от твоего дома', here: 'Недалеко от тебя сейчас', spot: 'Недалеко от места встречи' }, mapSub: (m) => `карта: ${m} по прямой`,
    been: (n) => (n > 2 ? 'Ты здесь бываешь часто' : 'Ты здесь уже был'), beenSub: (n, d) => `твои дела: ${n} раз, последний ${d}`, noteSub: (d) => `твои слова от ${d}`, called: (l) => `Зовём: ${l}`, took: (who, l) => `${who} выбрал: ${l}`, you: 'Ты',
    homeIs: (t) => `🏠 Дом записал: ${t}. Поправить можно в «Моих местах».`, homeLost: (t) => `Не нашёл на карте: ${t}.`,
    pick: 'Подбери сам', undecided: 'Пока не решил', spot: (t, p) => `${t}: ${p}`, hour: (t, at) => `${t}: ${at}`,
    close: () => ['Всё сделано. Закрыть дело?', [['yes', 'Закрыть'], ['no', 'Ещё нет']]],
    next: () => ['Что дальше с этим делом?', [['words', 'Напишу'], ['later', 'Позже']]],
    lost: (t) => [`Не разобрался, что сделать: «${t}». Скажешь иначе?`, [['words', 'Напишу'], ['later', 'Позже']]],
    cap: (n) => [`Сегодня я думал над этим делом уже ${n} раз. Продолжать?`, [['yes', 'Да'], ['no', 'Завтра']]],
    permit: (l) => [`Отправить? ${l}`, [['yes', 'Отправить'], ['no', 'Не надо'], ['words', 'Изменить']]],
    whom: () => ['Кому писать? Назови адрес.', [['words', 'Напишу']]],
    failed: (t, why) => [`Не вышло: ${t}. ${why} Что делаем?`, [['again', 'Ещё раз'], ['mine', 'Сделаю сам'], ['words', 'Напишу']]],
    which: (t) => `${t}. Что выбираем?`, back: (who, t) => `${t}: ${who} отпадает. Вернёмся к тем, кто остался?`, all: 'Все', both: 'Оба',
    ways: (t, n) => (n > 1 ? `${t}: вариантов — ${n}` : `${t}: есть вариант`), chose: (t) => `Выбрано: ${t}`, chosenWhy: (t) => `Выбрано: ${t}`, off: (t) => `Уже сделано: ${t}`, refusedWhy: 'Отказ',
    wrote: (who, t) => `✉️ ${who}: ${t}`, strange: (who, t) => `✉️ Странное письмо от ${who}, делать по нему ничего не буду: ${t}`, unread: (who) => `✉️ Письмо от ${who} пришло, но прочитать его я не смог, оно лежит в деле.`,
    stranger: 'Мы этому адресу не писали.', closedNow: 'Дело уже закрыто.', late: (t) => `Выбор уже сделан: ${t}.`, tellSelf: (l) => `Напиши им сам, у меня письмо не вышло: ${l}.`,
    ready: (t, r) => `Готово: ${t}.${r ? ` ${r}` : ''}`, silent: (t, at) => `Ответа нет: ${t}.${at ? ` Почту и спам смотрел в ${at}.` : ''}`, blind: (t, why) => `Не вижу ответов: ${t}. Причина: ${why}. Жду дальше.`, nameBox: '📬 Назвать ящик', tired: 'Отпущенное время вышло.', mute: 'Инструмент не отвечает.', empty: 'Результата нет.',
    yours: (t, letter) => (letter ? `Отправить отсюда пока нечем, это за тобой: ${t}. Текст готов и лежит в деле.` : `Сделать это отсюда пока нечем, это за тобой: ${t}.`), send: (t) => `Отправить: ${t}`, sent: (t, w) => `Отправлено: ${t} → ${w}`, unsent: (t) => `Не отправлять: ${t}`,
    words: 'Напишу', did: (t) => `Выполнено: ${t}`, undid: (t) => `Галочка снята: ${t}`, route: (t) => `**Куда положить «${t}»?** Похожие дела лежат в разных местах. Следующее такое положу туда же.`, homeKnown: 'Да, точка твоего дома у меня есть. Там и проведём.', shifted: (t, a, b) => `Перенёс «${t}»: было ${a}, теперь ${b}.`, not: (t) => `Не получилось: ${t}`, closed: 'Закрыто: всё сделано', stop: 'Остановлено',
  },
  en: {
    done: (t) => [`Did it work out? «${t}»`, [['yes', 'Yes, done'], ['no', 'No']]],
    when: (t) => [`When? «${t}»`, [['any', 'You choose'], ['words', 'I will write']]],
    where: (t) => [`Where? «${t}»`, [['later', 'Not decided yet'], ['words', 'I will write']]],
    decide: (t) => [`${t}: what did you decide?`, [['later', 'Not decided yet'], ['words', 'I will write']]],
    here: (known) => (known ? 'First of all: **where are you now?** I do not know this place yet. What shall we call it?' : 'First of all: **where are you now?** I will count the road from there.'),
    hereAt: { home: 'I see, you are at home. **Where is your home?** I can take the point of your phone, you can show it on the map or write the address.', work: 'I see, you are at work. **Where is it?** I can take the point of your phone, or show it on the map.' }, takePoint: '📍 Take the point of my phone', showMap: '🗺 Show on the map', lostYou: 'I did not get that. ', allRight: 'All right. ',
    whereGo: (t) => `**Where will it be?** «${t}»`, nearGo: '**Near what shall I look for a place?** You may choose several.', places: (t) => `**Where do we go: «${t}»?** Press a place to see it on the map.`, noPlaces: (t) => `**Where do we go: «${t}»?** I found nothing suitable near on the map. Find your own place or write it.`,
    whereSpot: (t) => `**Where will «${t}» be?**`, near: '**Near what shall I look for shops?** You may choose several.', shops: (t) => `**Where do we get it: «${t}»?** Press a shop to see it on the map.`, noShops: (t) => `**Where do we get it: «${t}»?** I found nothing suitable near on the map. Find your own place or write it.`,
    guests: '**Whom shall we call?** These are the people you have met with. Choose several or write the names.', nobody: '**Whom shall we call?** Write the names.', hours: (t) => `**When?** «${t}»`, long: (t, at) => `**How long will it take?** «${t}»${at ? `, from ${at}` : ''}`, longs: (t, l) => `${t}: ${l}`, unknownLong: 'I do not know yet', lastTime: (t, l) => `I looked: last time «${t}» had ${l}.`, sameLong: (l) => `The same: ${l}`,
    home: '🏠 Home', work: '💼 Work', name: 'I will name it', map: '📍 On the map', atHomeSpot: '🏠 At home', mapSpot: '📍 An address or a point on the map', nearHome: 'Near home', nearHere: 'Where I am now', nearSpot: (t) => `Where «${t}» will be`, own: '🔍 Find my own', onward: (n) => (n ? `Next · ${n} chosen` : 'Next'), otherTime: 'Another time',
    nearest: { home: 'The nearest to your home', here: 'The nearest to you now', spot: 'The nearest to the meeting place' }, away: { home: 'Not far from your home', here: 'Not far from you now', spot: 'Not far from the meeting place' }, mapSub: (m) => `the map: ${m} in a straight line`,
    been: (n) => (n > 2 ? 'You are often here' : 'You have been here'), beenSub: (n, d) => `your matters: ${n} times, last on ${d}`, noteSub: (d) => `your words of ${d}`, called: (l) => `Calling: ${l}`, took: (who, l) => `${who} chose: ${l}`, you: 'You',
    homeIs: (t) => `🏠 Your home is kept: ${t}. It can be changed in «My places».`, homeLost: (t) => `Not found on the map: ${t}.`,
    pick: 'You choose', undecided: 'Not decided yet', spot: (t, p) => `${t}: ${p}`, hour: (t, at) => `${t}: ${at}`,
    close: () => ['Everything is done. Close the matter?', [['yes', 'Close'], ['no', 'Not yet']]],
    next: () => ['What comes next in this matter?', [['words', 'I will write'], ['later', 'Later']]],
    lost: (t) => [`I did not understand what to do: «${t}». Will you say it another way?`, [['words', 'I will write'], ['later', 'Later']]],
    cap: (n) => [`I have thought about this matter ${n} times today. Go on?`, [['yes', 'Yes'], ['no', 'Tomorrow']]],
    permit: (l) => [`Send it? ${l}`, [['yes', 'Send'], ['no', 'No'], ['words', 'Change it']]],
    whom: () => ['Whom do I write to? Give me an address.', [['words', 'I will write']]],
    failed: (t, why) => [`It did not work out: ${t}. ${why} What now?`, [['again', 'Once more'], ['mine', 'I will do it'], ['words', 'I will write']]],
    which: (t) => `${t}. Which one?`, back: (who, t) => `${t}: ${who} is out. Shall we go back to those who are left?`, all: 'All', both: 'Both',
    ways: (t, n) => (n > 1 ? `${t}: ${n} ways` : `${t}: there is a way`), chose: (t) => `Chosen: ${t}`, chosenWhy: (t) => `Chosen: ${t}`, off: (t) => `Done already: ${t}`, refusedWhy: 'Refused',
    wrote: (who, t) => `✉️ ${who}: ${t}`, strange: (who, t) => `✉️ A strange letter from ${who}, I will do nothing by it: ${t}`, unread: (who) => `✉️ A letter from ${who} came, but I could not read it; it is kept in the matter.`,
    stranger: 'We did not write to this address.', closedNow: 'The matter is closed already.', late: (t) => `The choice is made: ${t}.`, tellSelf: (l) => `Write to them yourself, my letter did not work out: ${l}.`,
    ready: (t, r) => `Ready: ${t}.${r ? ` ${r}` : ''}`, silent: (t, at) => `No answer: ${t}.${at ? ` I looked into the mail and the spam at ${at}.` : ''}`, blind: (t, why) => `I cannot see the answers: ${t}. The reason: ${why}. I go on waiting.`, nameBox: '📬 Name the mailbox', tired: 'Its time is over.', mute: 'The instrument does not answer.', empty: 'There is no result.',
    yours: (t, letter) => (letter ? `Nothing here can send it yet, so it is yours: ${t}. The text is ready, it stands in the matter.` : `Nothing here can do it yet, so it is yours: ${t}.`), send: (t) => `Send: ${t}`, sent: (t, w) => `Sent: ${t} → ${w}`, unsent: (t) => `Do not send: ${t}`,
    words: 'I will write', did: (t) => `Done: ${t}`, undid: (t) => `Not done after all: ${t}`, route: (t) => `**Where shall «${t}» live?** Like matters lie in several places. The next one will go the same way.`, homeKnown: 'Yes, I have the point of your home. It will be there.', shifted: (t, a, b) => `«${t}» has moved: it was ${a}, now ${b}.`, not: (t) => `Did not work out: ${t}`, closed: 'Closed: everything is done', stop: 'Stopped',
  },
}
export const wordsOf = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

const startOf = (s) => { const [y, m, d] = s.start.split('-').map(Number), [h, mi] = s.time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
/** When an event of this entry is over. */
export const endOf = (s, minutes) => new Date(startOf(s).getTime() + (minutes ?? 0) * 60_000)
/** Its hour is still ahead, or it goes on right now. */
export function runs(h, ev) {
  const s = entryOf(h.plan, ev.entry)
  if (!s || s.enabled === false || !LIVE.has(ev.state)) return false
  return s.repeat !== 'once' ? !(s.until && s.until < ymd(h.now)) : !passed(s, h.now) || endOf(s, ev.minutes) > h.now
}

/** 🔒 WHAT HOLDS A MATTER — somebody or something that will certainly come back to it; a check is only a clock, it knows nothing. → a word, or null */
export async function heldBy(h, file, { except = null } = {}) {
  if (CLOSED.has(file.state)) return 'closed'
  if (isQuiet(file)) return 'quiet'
  if ((await h.questions(file.id)).length) return 'question'
  if (h.thinking(file.id)) return 'thought'
  if ((await h.events(file.id)).some((e) => runs(h, e))) return 'event'
  if (atWork(await h.actions(file.id))) return 'action'
  if ((await h.sql("SELECT id FROM tg_place_reminders WHERE thread = ? AND state = 'armed' AND kind = 'plan' LIMIT 1", [file.id]))[0]) return 'place'
  return (await h.sql("SELECT id FROM tg_facts WHERE matter = ? AND state = 'new' AND deeds IS NULL AND id != ? LIMIT 1", [file.id, except ?? '']))[0] ? 'thought' : null
}

/** The next hour that is nobody's night: 10:00 today or tomorrow. */
const morning = (now) => { const [h, m] = CHECK_TIME.split(':').map(Number), at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); return at > now ? at : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, m) }
const byDay = (d) => d.getHours() >= DAY.from && d.getHours() < DAY.to
/** When a question is first shown: at once to somebody who is here; by day when the matter lives today; else with the morning's others. `from` — not before (an event's end); `lives` — an event of this very day waits for its hour. */
export function showAt(h, file, { present = false, from = null, lives = false } = {}) {
  const at = from && from > h.now ? from : h.now
  if (present && at === h.now) return at
  const today = lives || h.plan.schedules.some((s) => s.thread === file.id && !isCheck(s) && s.enabled !== false && occursOn(s, at))
  return byDay(at) && today ? at : morning(at)
}

/** The question's hour goes: beside an event ahead — off the calendar, as the matter's own check — it stays as a plain one. */
function letGo(h, file, q) {
  const s = entryOf(h.plan, q.entry)
  if (!s || passed(s, h.now)) return
  if (file.next_entry === s.id) { delete s.ask; delete s.message } else h.plan.schedules = h.plan.schedules.filter((x) => x !== s)
}
export function endQuestion(h, file, q, state, answer = null) { letGo(h, file, q); h.questionIs(q, { state, answer: answer === null ? null : clip(answer, 300), done_at: h.at }) }

/** A question's check on the calendar. Beside an event ahead it stands by its side, else it holds the matter. */
async function hourOf(h, file, q, at, check) {
  const own = entryOf(h.plan, file.next_entry), beside = Boolean(own && own.id !== q.entry && !isCheck(own) && !(passed(own, h.now)) && own.enabled !== false)
  const { entry } = planCheck(h.plan, file, { at, check, drop: !beside }, { events: catalogOf(h.dir), now: h.now })
  Object.assign(entry, { ask: q.id, message: q.text })
  if (!beside) await lead(h, file, { step: file.next_step, entry })
  return entry
}
/** The answer of a question that was not answered: the person said something else, and the same thing is asked again. */
export const AGAIN = 'again'
/** Ask: the question that stood gives way. → the question */
export async function ask(h, file, { kind, text, buttons, about = null, present = false, from = null }) {
  for (const old of await h.questions(file.id)) endQuestion(h, file, old, 'gone')
  const show = showAt(h, file, { present, from, lives: (await h.events(file.id)).some((e) => LIVE.has(e.state) && e.day === ymd(h.now)) })
  const q = await h.question(file, { kind, about, text: clip(text, 300), buttons, show_at: unix(show), live: present === 'live' ? 1 : 0 })
  const [hh, mm] = CHECK_TIME.split(':')
  const entry = await hourOf(h, file, q, { start: ymd(new Date(show.getFullYear(), show.getMonth(), show.getDate() + 1)), time: `${hh}:${mm}` }, 1)
  h.questionIs(q, { entry: entry.id })
  return q
}

/** Something the person only hears, once: no answer is waited for and nothing is held by it. */
export const news = (h, file, text, { present = false } = {}) => h.question(file, { kind: 'news', state: 'news', text: clip(text, 300), show_at: unix(showAt(h, file, { present })), live: present === 'live' ? 1 : 0 })
/** The talk is over and nothing more is asked: the matter's one card goes into the chat, its words are made when it goes (`live.mjs`). `held` — what holds the matter now. */
export async function cardOf(h, file, held) {
  if (['question', 'thought', 'closed', 'quiet'].includes(held) || h.thinking(file.id)) return
  await h.question(file, { kind: 'card', state: 'news', text: file.title, live: 1 })
}
/** The person puts it off: whatever stands on the calendar stays, else the matter holds its check — it comes back by itself. */
export async function keepHour(h, file) {
  const own = entryOf(h.plan, file.next_entry)
  if (own && own.enabled !== false && !passed(own, h.now)) return
  await lead(h, file, { step: file.next_step, entry: planCheck(h.plan, file, { at: defaultAt(h.now), check: 0 }, { events: catalogOf(h.dir), now: h.now }).entry })
}

/** An instrument this node does not have: the person hears that the action is theirs, and a letter written for it stands in the matter whole. */
export async function theirsNow(h, file, a, { lang, present }) {
  const text = wordsOf(lang).yours(a.goal, Boolean(a.input?.text))
  if (a.input?.text) await h.record(file, { kind: 'decided', text: [text, whom(a), a.input.subject, a.input.text].filter(Boolean).join('\n\n'), source: { action: a.id } })
  await news(h, file, text, { present })
}

/** `own` — the head's own question about a place: said where nothing is bought and no kind of place is named (✗ 25 December, on the bench: «Где берём: «Получить свидетельство о смерти»?»).
 *  🔒 THE ORDER OF THE TALK (1011-11): what is known is not asked, what is missing is asked in its order — by code, whatever head reads the words. → the question, or null: nothing is missing. */
export async function askInOrder(h, file, { lang, find = null, names = [], text = null, own = null, lost = null }) {
  const w = wordsOf(lang), events = await h.events(file.id), answers = await h.answers(file.id), person = await personIn(h.sql, file.id), [home, here] = [await homeOf({ sql: h.sql, person }), await hereOf(h.sql, h.now)]
  const texts = (await h.sql("SELECT data FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said')", [file.id])).map((f) => { try { return JSON.parse(f.data).text ?? '' } catch { return '' } }), trip = answers.findLast((a) => a.kind === 'where' && a.about?.picked?.length > 1)?.about ?? null
  const before = answers.findLast((a) => a.about?.find) ?? null, sought = Boolean(find ?? before?.about.find)
  const next = nextAsk({ events, answers, home, here, ahead: (e) => runs(h, e), unknown: (e) => lengthUnknown(e, { texts, trip }), shop: (e) => sought || buys(e.title) || Boolean(shopOf(e.title, lang)) })
  if (!next) return askRoute(h, file, answers, w)
  const { kind, event: ev } = next, main = occasionOf(events), goes = ev?.what === 'errand' && !buys(ev.title) && !shopOf(ev.title, lang), title = (e) => clip(e.title, 60)
  // the kind of shop was named once, with the first words: it goes from question to question. The errand's own name comes first: what a head sought for the occasion («кулинарная студия») sells no food (✗ on the bench, 24 December)
  const kind_ = (ev?.what === 'errand' ? shopOf(ev.title, lang) : null) ?? find ?? before?.about.find ?? null
  const about = { ...(ev ? { event: ev.id } : {}), ...(kind_ ? { find: kind_ } : {}), ...(names.length ? { names } : before?.about.names ? { names: before.about.names } : {}), ...(lost === kind ? { lost: true } : {}) }, put = (text, buttons, more = {}) => ask(h, file, { kind, text, buttons, about: { ...about, ...more }, present: 'live' })
  if (kind === 'here') return put(w.here(Boolean(here)), [['home', w.home], ['work', w.work], ['name', w.name], ['map', w.map]], here ? { here } : {})
  if (kind === 'spot' && ev.what === 'errand') return put(own ? clip(own, 300) : w.whereGo(title(ev)), [...(own ? names.slice(0, 4).map((o) => ['say', o]) : []), ['map', w.mapSpot], ['later', w.undecided]])
  if (kind === 'spot') return put(w.whereSpot(title(ev)), [['home', w.atHomeSpot], ['map', w.mapSpot], ['later', w.undecided]], home ? { home: { name: home.name, lat: home.lat, lon: home.lon } } : {})
  const anchors = anchorsOf({ home, here, spot: main?.place })
  if (kind === 'near') return put(goes ? w.nearGo : w.near, [...anchors.map((a) => [a.id, a.id === 'home' ? w.nearHome : a.id === 'here' ? w.nearHere : w.nearSpot(title(main))]), ['next', w.onward(0)]], { anchors, picked: [] })
  if (kind === 'where') {
    const chosen = answers.findLast((a) => a.kind === 'near')?.about, by = chosen?.picked?.length ? chosen.anchors.filter((a) => chosen.picked.includes(a.id)) : anchors
    return put(goes ? w.places(title(ev)) : w.shops(title(ev)), [['own', w.own], ['next', w.onward(0)], ['later', w.undecided]], { anchors: by, picked: [], ...(goes ? { goes: true } : {}) })
  }
  if (kind === 'long') {
    // 4376: what such a thing took before is looked up and offered first; it is what stood in the calendar, and is said so
    const past = lastTime(ev, await h.sql("SELECT title, what, minutes FROM tg_events WHERE state = 'done' AND what = ? AND minutes IS NOT NULL AND id != ? ORDER BY ended_at DESC, rowid DESC LIMIT 60", [ev.what ?? '', ev.id]))
    const keys = LENGTHS.filter((m) => m !== past?.minutes).map((m) => [`min:${m}`, lengthWord(m, lang)])
    return put(`${past ? `${w.lastTime(clip(past.title, 50), lengthWord(past.minutes, lang))} ` : ''}${w.long(title(ev), entryOf(h.plan, ev.entry)?.time)}`, [...(past ? [[`min:${past.minutes}`, w.sameLong(lengthWord(past.minutes, lang))]] : []), ...keys, ['later', w.unknownLong]])
  }
  if (kind === 'guests') return put(w.guests, [['next', w.onward(0)], ['later', w.undecided]], { occasion: clip([file.title, main?.title].filter(Boolean).join(': '), 200), picked: [] })
  const shops = answers.findLast((a) => a.kind === 'where' && a.about?.event === ev.id), n = shops?.about.picked?.length ?? 1
  return put(text ?? w.hours(title(ev)), w.when('')[1], { ...(n > 1 ? { minutes: shareOf(ev.minutes, n) * n + 15 * (n - 1) } : {}), ...(!ev.day && main && main !== ev && main.day > ymd(h.now) ? { until: main.day } : {}) })
}

/** 1011-13: like matters lie in several places — which is this one's? The last question of the talk, once. */
async function askRoute(h, file, answers, w) {
  if (answers.some((a) => a.kind === 'route')) return null
  let list = file.routes ?? null // born in this very fact: its answer is not kept yet
  if (!list) try { list = JSON.parse((await h.sql("SELECT answer FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [file.id]))[0]?.answer ?? '{}').routes } catch { /* none */ }
  return list?.length > 1 ? ask(h, file, { kind: 'route', text: w.route(clip(file.title, 80)), buttons: list.map((r) => [r.project, r.label]), about: { routes: list.map((r) => r.project) }, present: 'live' }) : null
}

/** They said near what to look while a shop was asked: the same question once more, its shops found there. `ids` — of `anchorsOf`. */
export async function askNear(h, file, q, ids, { lang }) {
  const person = await personIn(h.sql, file.id), all = anchorsOf({ home: await homeOf({ sql: h.sql, person }), here: await hereOf(h.sql, h.now), spot: occasionOf(await h.events(file.id))?.place }), mine = all.filter((a) => ids.includes(a.id))
  const { places, picked, byWords, lost, ...about } = q.about
  return ask(h, file, { kind: 'where', text: q.text, buttons: q.buttons, about: { ...about, anchors: mine.length ? mine : all, picked: [] }, present: 'live' })
}

/** They named where they are, the phone gave no point yet: it is asked for by that name. */
export const askPoint = (h, file, q, as, { lang }) => { const w = wordsOf(lang), { lost, ...about } = q.about ?? {}; return ask(h, file, { kind: 'here', text: w.hereAt[as], buttons: [[as, w.takePoint], ['map', w.showMap]], about: { ...about, as }, present: 'live' }) }
/** Their words said nothing the open question could take: it stands once more, says so, and keeps what was chosen. */
const THANKS = /^(?:спасибо|благодарю|ок|окей|хорошо|ладно|понял[а]?|понятно|ясно|супер|отлично|thanks|thank you|ok|okay|great|good)(?=$|[^\p{L}])/iu
export const askSame = (h, file, q, said = '') => ask(h, file, { kind: q.kind, text: q.text, buttons: q.buttons, about: { ...q.about, lost: THANKS.test(String(said).trim()) ? 'thanks' : true }, present: 'live' })

/** What code asks when nothing holds the matter: the event whose hour is over, the one that waits for an hour, the end, or simply what comes next. */
export async function askWhatNext(h, file, opts) {
  const { lang, present = false } = opts
  if (present === 'live') { const q = await askInOrder(h, file, opts); if (q) return q }
  const w = wordsOf(lang), events = await h.events(file.id), actions = await h.actions(file.id), live = events.filter((e) => LIVE.has(e.state) && !actorOf(actions, e)), over = live.find((e) => e.entry && entryOf(h.plan, e.entry) && !runs(h, e)), waits = live.find((e) => !over && !runs(h, e))
  // an errand is somewhere: where comes before when, once
  const where = waits?.what === 'errand' && !waits.place && !(await h.sql("SELECT id FROM tg_questions WHERE matter = ? AND kind = 'where' AND state = 'answered' LIMIT 1", [file.id]))[0]
  // a thing to make up one's mind about has no hour: it is asked by what it is
  const mind = waits?.what === DECIDE || waits?.what === INVITE
  const [kind, about, [text, buttons]] = mind ? ['decide', { event: waits.id }, w.decide(clip(waits.title, 120))] : where ? ['where', { event: waits.id }, w.where(clip(waits.title, 120))] : over ? ['done', { event: over.id }, w.done(clip(over.title, 120))] : waits ? ['when', { event: waits.id }, w.when(clip(waits.title, 120))] : events.some((e) => e.state === 'done') ? ['close', null, w.close()] : ['next', null, w.next()]
  return ask(h, file, { kind, text, buttons, about, present })
}
/** After every fact of the loop: nothing holds the matter — a question does. → the word that holds it now */
export async function hold(h, file, opts) {
  await settleForks(h, file, wordsOf(opts.lang))
  await settleActions(h, file)
  await settleQuestions(h, file)
  const waiting = drafts(await h.actions(file.id))
  // one more text waits for the yes than the open question names: it is asked anew about all of them together
  for (const q of await h.questions(file.id)) if (q.kind === 'permit' && waiting.some((a) => !(q.about?.actions ?? []).some((x) => x.id === a.id))) endQuestion(h, file, q, 'gone')
  const by = await heldBy(h, file, opts)
  // a text that waits for the person's yes is asked about whatever else holds the matter
  if (['closed', 'quiet', 'question'].includes(by) || h.thinking(file.id)) return by
  if (waiting.length) {
    const [text, buttons] = wordsOf(opts.lang).permit(waiting.map((a) => `${whom(a)}: «${clip(a.input.meaning ?? a.input.text, 160)}»`).join(' · '))
    await ask(h, file, { kind: 'permit', text, buttons, about: { actions: waiting.map((a) => ({ id: a.id, hash: hashOf(a.input) })) }, present: opts.present })
    return 'question'
  }
  // several ways are the person's to choose, and nothing else that is ahead makes the choice
  if (await askWhich(h, file, opts)) return 'question'
  // while they talk with the planner, an hour that is known already does not stop its other questions
  if (by && opts.present === 'live' && ['event', 'action', 'place'].includes(by) && await askInOrder(h, file, opts)) return 'question'
  if (by) return by
  await askWhatNext(h, file, opts)
  return 'question'
}

/** The fork that waits: its ways on the buttons, by their branches. → was there one */
async function askWhich(h, file, { lang, present }) {
  const fork = await toChoose(h, file)
  if (!fork) return false
  const w = wordsOf(lang), list = optionsOf(await h.branches(file.id), fork), open = list[0].open, several = open && list.length > 1 && list.every((b) => b.wrote)
  await ask(h, file, { kind: 'which', text: open || !fork.why ? w.which(fork.goal) : w.back(fork.why, fork.goal), present, about: { fork: fork.id, ways: list.map((b) => `${b.id} ${lineOf(b)}`) },
    buttons: [...list.map((b) => [b.id, lineOf(b)]), ...(several ? [['all', list.length === 2 ? w.both : w.all]] : []), ['words', w.words]] })
  return true
}
/** Its fork is closed or chosen, or other ways stand in it now. */
async function whichGone(h, file, about) {
  const all = await h.branches(file.id), fork = byId(await h.forks(file.id), about.fork)
  return !fork || fork.state !== 'open' || Boolean(fork.chosen) || dead(all, fork.branch) || !same(optionsOf(all, fork).map((b) => `${b.id} ${lineOf(b)}`), about.ways)
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Whatever happened in a matter: a question about a thing that came true, or is no more, is not asked again. */
export async function settleQuestions(h, file) {
  for (const q of await h.questions(file.id)) {
    const asked = q.kind === 'permit' ? drafts(await h.actions(file.id)) : null
    const ev = q.about?.event ? eventById(await h.events(file.id), q.about.event) : null
    const gone = CLOSED.has(file.state) || isQuiet(file) || (q.about?.fork && (await whichGone(h, file, q.about))) || (asked && !(q.about?.actions ?? []).some((x) => asked.some((a) => a.id === x.id && hashOf(a.input) === x.hash))) || (q.about?.event && (!ev || !LIVE.has(ev.state) || (q.kind === 'when' && runs(h, ev)) || (['where', 'spot'].includes(q.kind) && ev.place) || (q.kind === 'done' && ev.entry !== q.about.entry && runs(h, ev))))
      || (['next', 'close', 'lost'].includes(q.kind) && (await h.events(file.id)).some((e) => runs(h, e)))
    if (gone && q.kind !== 'erase') endQuestion(h, file, q, 'gone') // whether a matter is erased is asked of a closed one too
  }
}

/** The safety line's part for the questions (`keepChecks`): a check armed anew carries the open question on; one that stands beside an event gets its next hour here. → how many */
export async function keepQuestions(h, armed) {
  const open = (await h.sql("SELECT * FROM tg_questions WHERE state = 'open'", [])).map(questionRow), by = new Map(armed.map((a) => [a.file.id, a.entry]))
  let kept = 0
  for (const row of open) {
    const file = await h.file(row.matter), q = file && (await h.questions(file.id)).find((x) => x.id === row.id), s = q && entryOf(h.plan, q.entry)
    if (!q || q.kind === 'erase' || CLOSED.has(file.state) || (s && s.enabled !== false && !passed(s, h.now))) continue
    let entry = by.get(file.id)
    if (entry) Object.assign(entry, { ask: q.id, message: q.text })
    else { const n = await nextCheck(h.sql, h.plan, { ...file, next_entry: q.entry }, h.now); entry = await hourOf(h, file, q, n.at, n.check) }
    h.questionIs(q, { entry: entry.id })
    kept += 1
  }
  return kept
}
