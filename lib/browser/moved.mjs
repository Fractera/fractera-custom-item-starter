// THE CLAUDE ACCOUNT CHANGED — THE CHAT SAYS WHETHER THE BROWSER STILL ANSWERS (core step 1015; Roma, 2026-12-26, Telegram 4873: «В ленте чата после смены подписки можешь сразу вызвать проверку браузера и сообщить ему», the
// drawing agreed in 4888, 4907). The core tells this element that the account was changed (`POST /api/hq {do:'account'}`); here one message of this element's bot goes «Проверяю» → «на связи» or «не отвечает», and, once the person
// said «Понятно» and the browser is another one, «Теперь я работаю в другом браузере». «Понятно» takes the message away: «без каких-либо признаков того что они вообще существовали» — so it is kept in no chat, only its number
// stands in a file until then. The browser is forbidden or there is no such element — nothing is said. No model here: the check is a run of «Браузер» itself.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { botOf, linkLang, removeCard, sendWithButtons, thinWords } from '../projects/telegram.mjs'

const WORDS = {
  ru: {
    checking: 'Вы сменили аккаунт Claude. Проверяю, на связи ли браузер. Это несколько секунд ⏳', works: '✅ Браузер на связи. Можно продолжать.', heard: 'Понятно',
    silent: '🔴 Браузер не отвечает. Работать на сайтах я пока не могу, остальное работает как обычно.', settings: 'Открыть настройки',
    choose: '🔴 Под новым аккаунтом несколько браузеров. Скажите, в каком мне работать.', pick: 'Выбрать браузер',
    other: '❗️ <b>Теперь я работаю в другом браузере</b>', was: 'Был', now: 'Стал', account: 'аккаунт Claude',
    old: ['Браузер', 'Вы это прочитали'],
    signs: '<b>Входы на сайты не переходят из одного браузера в другой.</b> Например, вы входили в LinkedIn в прежнем браузере. В новом, возможно, придётся войти ещё раз.', calm: 'Если вы уже входили и там, ничего делать не нужно.',
  },
  en: {
    checking: 'You changed the Claude account. I am checking whether the browser answers. It takes a few seconds ⏳', works: '✅ The browser is connected. We can go on.', heard: 'Got it',
    silent: '🔴 The browser does not answer. I cannot work on sites for now, everything else works as usual.', settings: 'Open the settings',
    choose: '🔴 There are several browsers under the new account. Tell me which one to work in.', pick: 'Choose the browser',
    other: '❗️ <b>I work in another browser now</b>', was: 'It was', now: 'It is', account: 'Claude account',
    old: ['The browser', 'You have read this'],
    signs: '<b>Sign-ins do not move from one browser to another.</b> For example, you signed in to LinkedIn in the former browser. In the new one you may have to sign in again.', calm: 'If you have signed in there before, there is nothing to do.',
  },
}
const wordsOf = (lang) => WORDS[lang] ?? WORDS.en
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** «Chrome, «Browser 1», аккаунт Claude a…a@gmail.com»: what is known of a browser; its Google account is not — the extension does not tell it. Pure. */
const nameOf = (b, w) => ['Chrome', b?.browser?.name ? `«${b.browser.name}»` : null, b?.claude ? `${w.account} ${b.claude}` : null].filter(Boolean).map(esc).join(', ')
/** Is the browser another one than before? The two may be called alike («Browser 1»), so «Браузер» says it itself. Pure. */
export const isOther = (s) => Boolean(s?.was?.other)

/** What the message says at a stage, and its key. Pure. @param {'checking' | 'answer' | 'other'} stage @param {any} state the state of «Браузер», null — it was silent @returns {{ html: string, key: { label: string, href: string } | null }} */
export function saysOf(stage, state, lang) {
  const w = wordsOf(lang), page = `/${lang}/browser`
  if (stage === 'checking') return { html: esc(w.checking), key: null }
  if (stage === 'other') return { html: [w.other, `${w.was}: ${nameOf(state?.was, w)}\n${w.now}: ${nameOf(state, w)}`, w.signs, w.calm].join('\n\n'), key: { label: w.heard, href: `${page}?heard=1` } }
  if (state?.ready === 'yes' && !state.stale) return { html: esc(w.works), key: { label: w.heard, href: `${page}?heard=1` } }
  return state?.reason === 'choose' ? { html: esc(w.choose), key: { label: w.pick, href: `${page}/connect?seen=1` } } : { html: esc(w.silent), key: { label: w.settings, href: `${page}?seen=1` } }
}

const fileOf = (env) => (env.SERVICE_DATA_DIR ? join(env.SERVICE_DATA_DIR, 'browser-said.json') : null)
/** The one message that stands: { chat, msg, stage, other? } or null. */
function stands(env) { try { const s = JSON.parse(readFileSync(fileOf(env) ?? '', 'utf8')); return Number.isSafeInteger(s?.msg) ? s : null } catch { return null } }
function keep(env, s) {
  const f = fileOf(env)
  if (!f) return
  if (!s) { rmSync(f, { force: true }); return }
  mkdirSync(env.SERVICE_DATA_DIR, { recursive: true })
  writeFileSync(`${f}.${process.pid}`, JSON.stringify(s)); renameSync(`${f}.${process.pid}`, f)
}

/** @typedef {{ env: Record<string, string | undefined>, state: () => Promise<any>, check: () => Promise<any>, seen: () => Promise<any>, fetchImpl?: typeof fetch }} Io `state`, `check`, `seen` — the doors of «Браузер»; null — silent */
async function put({ env, fetchImpl }, to, stage, state, messageId = null) {
  const lang = linkLang(env), { html, key } = saysOf(stage, state, lang)
  return sendWithButtons(env, { chat: to, text: html, html, buttons: key ? [key] : [], messageId, bare: true }, fetchImpl)
}
async function away({ env, fetchImpl }) {
  const s = stands(env)
  if (!s) return null
  // younger than two days it is deleted; an older one Telegram lets a bot only rewrite: two quiet lines, no key
  const r = await removeCard(env, { chat: s.chat, messageId: s.msg }, fetchImpl), [title, line] = wordsOf(linkLang(env)).old
  if (r.how || (await thinWords(env, { chat: s.chat, messageId: s.msg, title, line }, fetchImpl)).how) keep(env, null)
  return s
}

/** One change at a time: two of them would each leave a message. */
let turn = Promise.resolve()
/** @template R @param {() => Promise<R>} work @returns {Promise<R>} */
const inTurn = (work) => { const p = turn.then(work); turn = p.then(() => {}, () => {}); return p }

/** The account was changed: said, checked, said again in the same message. @param {Io} io @returns {Promise<{ said: boolean, why?: string }>} */
export const accountMoved = (io) => inTurn(async () => {
  const to = botOf(io.env)?.allowed[0], before = await io.state()
  if (!to) return { said: false, why: 'nobody' }
  if (!before?.here || !before.allowed) return { said: false, why: 'off' }
  await away(io)
  const r = await put(io, to, 'checking', null)
  if (!r.ok) return { said: false, why: r.detail }
  keep(io.env, { chat: to, msg: r.messageId, stage: 'checking' })
  const after = await io.check()
  const e = await put(io, to, 'answer', after, r.messageId)
  keep(io.env, { chat: to, msg: r.messageId, stage: 'answer' })
  return e.ok ? { said: true } : { said: true, why: e.detail }
})

/** «Понятно», or its other key was pressed: the message goes; after the first one the word about another browser comes, once. @param {Io} io @param {{ only?: boolean }} [how] `only` — take it away, nothing more to say */
export const heard = (io, { only = false } = {}) => inTurn(async () => {
  const s = await away(io)
  if (!s) return { ok: true, more: false }
  const state = only || s.stage === 'other' ? null : await io.state()
  if (isOther(state)) {
    const r = await put(io, String(s.chat), 'other', state)
    if (r.ok) keep(io.env, { chat: s.chat, msg: r.messageId, stage: 'other' })
    return { ok: true, more: r.ok }
  }
  // it was read, or there was nothing to read: «Браузер» forgets the former one
  if (!only) await io.seen()
  return { ok: true, more: false }
})
