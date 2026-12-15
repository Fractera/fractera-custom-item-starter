// A matter's drawn cover (node step 971-4; npm run test:projects): when its run is asked and when never, what is kept and what is
// refused, the card it edits. A real SQLite in memory, a fake storage and a fake core; no network, no model.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { lastCard, saveMessage } from '../chat/store.mjs'
import { coverTask, svgRefusal } from '../covers/draw.mjs'
import { coverStep } from '../covers/step.mjs'
import { runMatter } from '../matters/dispatch.mjs'
import { artifactCover, artifactCoverAt, ASK_FRESH_S, askCover, matterCover, isCoverMedia, keepCover, needsCover } from './covers.mjs'
import { writeArtifact } from './artifacts.mjs'
import { sqlOnFile } from './store.mjs'
import { keepReply } from './telegram.mjs'
import { addThread, ensureTables } from './threads.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const EXAMPLES = ['drawer', 'menu', 'lease'].map((n) => readFileSync(join(ROOT, 'lib', 'covers', 'examples', `${n}.svg`), 'utf8'))
const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const fakeStorage = () => {
  const put = [], dropped = []
  return { put, dropped, store: { put: async (bytes, name, type) => { put.push({ bytes, name, type }); return `m${put.length}` }, drop: async (id) => { dropped.push(id); return true } } }
}
const submitter = (answer = { ok: true, started: true }) => { const calls = []; return { calls, submit: async () => { calls.push(1); return answer } } }

test('972-7 the picker at every step: drawn — never; not drawn — draw, unless its run works or waits now; nobody says — the ask\'s age', () => {
  const now = 1_000_000
  assert.equal(needsCover(null, { now }), true)
  assert.equal(needsCover({ media: 'm1', asked_at: now - 10 }, { busy: false, now }), false, 'negative: a drawn picture is never drawn again')
  assert.equal(needsCover({ media: null, asked_at: now - 10 }, { busy: false, now }), true, 'asked ten seconds ago, its run is over and no picture came — draw now')
  assert.equal(needsCover({ media: null, asked_at: now - 10 * ASK_FRESH_S }, { busy: true, now }), false, 'negative: its run still waits behind others')
  assert.equal(needsCover({ media: null, asked_at: now - 60 }, { now }), false, 'an older core does not say — a fresh ask still counts as drawing')
  assert.equal(needsCover({ media: null, asked_at: now - ASK_FRESH_S }, { now }), true)
  assert.equal(needsCover({ media: null, asked_at: null }, { now }), true)
})

test('the trigger: one run per matter — negative: a cover, or a run already asked, submits nothing; a refusal is taken back', async () => {
  const sql = await fresh()
  const file = await addThread(sql, { project: 'home/repair', title: 'Ремонт ванной', text: 'нужен мастер' })
  const a = submitter()
  let core = 0
  const working = { busy: async () => { core++; return true } }
  assert.deepEqual(await askCover(sql, file.id, a.submit, working), { asked: true, ok: true })
  assert.equal(core, 0, 'the first ask needs no question to the core')
  assert.deepEqual(await askCover(sql, file.id, a.submit, working), { asked: false, drawing: true }, 'negative: its run works now')
  assert.deepEqual([a.calls.length, core], [1, 1])
  const { store } = fakeStorage()
  await keepCover(sql, store, { node: file.id, svg: EXAMPLES[0], model: 'sonnet' })
  const later = submitter()
  assert.deepEqual(await askCover(sql, file.id, later.submit, { busy: async () => false }), { asked: false }, 'negative: a drawn cover')
  assert.equal(later.calls.length, 0)
  const other = await addThread(sql, { project: 'home/repair', title: 'Дверь', text: 'скрипит' })
  const refused = submitter({ ok: false, reason: 'why must be one of clock, words, step' })
  assert.deepEqual(await askCover(sql, other.id, refused.submit), { asked: true, ok: false, reason: 'why must be one of clock, words, step' })
  assert.equal(await matterCover(sql, other.id), null, 'an old core refused it — the next answer asks again')
  assert.equal((await askCover(sql, other.id, submitter().submit)).asked, true)
})

test('972-7 Roma\'s evening (1512): the limit refused the cover\'s run — the very next step draws it, with the core\'s own word that nothing works', async () => {
  const sql = await fresh()
  const file = await addThread(sql, { project: 'car/service', title: 'Течёт красная жидкость', text: 'руль крутится тяжело' })
  const env = { ARCHITECT_URL: 'http://localhost:24680', SETTINGS_SECRET: 'own-key', SERVICE_DATA_DIR: mkdtempSync(join(tmpdir(), 'cover-')) }
  const posts = []
  let state = { ok: true, running: null, queue: [] }
  const fetchImpl = async (url, init = {}) => {
    if (init.method !== 'POST') return new Response(JSON.stringify(state))
    posts.push(JSON.parse(init.body))
    return new Response(JSON.stringify({ ok: true, started: true }))
  }
  const step = () => coverStep(sql, { id: file.id, title: file.title ?? 'Течёт красная жидкость' }, { env, fetchImpl })
  assert.deepEqual(await step(), { asked: true, ok: true })
  assert.deepEqual([posts[0].why, posts[0].chat, posts[0].session], ['cover', file.id, null])
  assert.ok(posts[0].text.includes(`into ${join(env.SERVICE_DATA_DIR, 'covers', `${file.id}.svg`)}`))
  state = { ok: true, running: { chat: file.id, why: 'cover' }, queue: [] }
  assert.deepEqual(await step(), { asked: false, drawing: true }, 'negative: it is being drawn')
  state = { ok: true, running: { chat: file.id, why: 'words' }, queue: [{ chat: 'other', why: 'cover' }] }
  assert.equal((await step()).asked, true, 'the limit refused it; the matter\'s own words and another matter\'s cover are not its cover')
  assert.equal(posts.length, 2)
  const { store } = fakeStorage()
  await keepCover(sql, store, { node: file.id, svg: EXAMPLES[0], model: 'opus' })
  state = { ok: true, running: null, queue: [] }
  assert.deepEqual(await step(), { asked: false }, 'negative: the picture is there')
  assert.equal(posts.length, 2)
})

test('972-7 the link\'s picture gets a new address when it is drawn after the words — 0 while there is none', async () => {
  const sql = await fresh()
  const file = await addThread(sql, { project: 'home/repair', title: 'Ремонт ванной', text: 'нужен мастер' })
  const art = await writeArtifact(sql, { thread: file.id, title: 'Смета', body: 'Смета.', tool: 'artifact-markdown', version: '1.0.0', media: [] })
  assert.equal(await artifactCoverAt(sql, art.id), 0)
  await askCover(sql, file.id, submitter().submit)
  assert.equal(await artifactCoverAt(sql, art.id), 0, 'negative: asked and not drawn is no picture')
  const { store } = fakeStorage()
  await keepCover(sql, store, { node: file.id, svg: EXAMPLES[2] }, 1_797_360_000)
  assert.equal(await artifactCoverAt(sql, art.id), 1_797_360_000)
  assert.equal(await artifactCoverAt(sql, 'nothing'), 0)
})

test('keepCover: the drawing checked, rendered 480×630, put into the storage, the row written; a new one drops the old picture', async () => {
  const sql = await fresh()
  const file = await addThread(sql, { project: 'home/repair', title: 'Комод', text: 'выпал ящик' })
  const s = fakeStorage()
  const first = await keepCover(sql, s.store, { node: file.id, svg: EXAMPLES[0], model: 'opus' })
  assert.equal(first.media, 'm1')
  assert.deepEqual([s.put[0].name, s.put[0].type], [`cover-${file.id}.png`, 'image/png'])
  const meta = await sharp(first.png).metadata()
  assert.deepEqual([meta.format, meta.width, meta.height], ['png', 480, 630])
  const row = await matterCover(sql, file.id)
  assert.deepEqual([row.media, row.model, row.drawn_at > 0], ['m1', 'opus', true])
  assert.equal(await isCoverMedia(sql, 'm1'), true)
  const second = await keepCover(sql, s.store, { node: file.id, svg: EXAMPLES[1], model: 'sonnet' })
  assert.deepEqual([second.media, second.dropped, s.dropped], ['m2', 'm1', ['m1']])
  assert.equal(await isCoverMedia(sql, 'm1'), false)
  assert.equal(await isCoverMedia(sql, 'nothing'), false)
})

test('negative: code that is not only a drawing is refused before the storage — nothing put, nothing written', async () => {
  for (const svg of EXAMPLES) assert.equal(svgRefusal(svg), null)
  const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 630">${inner}</svg>`
  const bad = {
    script: wrap('<script>alert(1)</script>'),
    image: wrap('<image href="file:///etc/passwd" width="10" height="10"/>'),
    text: wrap('<text x="1" y="1">Ремонт</text>'),
    link: wrap('<use href="https://example.com/a.svg#x"/>'),
    handler: wrap('<rect width="1" height="1" onload="x()"/>'),
    remoteFill: wrap('<rect width="1" height="1" style="fill:url(https://example.com/x)"/>'),
    notSvg: '<html></html>',
    empty: '   ',
  }
  for (const [name, svg] of Object.entries(bad)) assert.ok(svgRefusal(svg), `${name} must be refused`)
  assert.equal(svgRefusal(wrap('<defs><linearGradient id="g"/></defs><rect fill="url(#g)" width="1" height="1"/><use href="#g"/>')), null, 'a part of the same drawing is fine')
  const sql = await fresh()
  const file = await addThread(sql, { project: 'home/repair', title: 'Окно', text: 'дует' })
  const s = fakeStorage()
  await assert.rejects(keepCover(sql, s.store, { node: file.id, svg: bad.text }), /not a cover: it holds text/)
  assert.deepEqual([s.put.length, await matterCover(sql, file.id)], [0, null])
})

test('the run\'s task names the matter, the file it draws into, the two commands, the one redraw — and says nothing to the person', () => {
  const t = coverTask({ id: 'k9bath', title: 'Ремонт ванной', svg: '/data/el/covers/k9bath.svg' })
  for (const s of ['«Ремонт ванной» (k9bath)', 'npm run projects -- brief k9bath', 'lib/covers/rule.md', 'into /data/el/covers/k9bath.svg',
    'npm run projects -- cover k9bath --svg /data/el/covers/k9bath.svg', 'ONCE', 'no reply, no event, no artifact, no message']) assert.ok(t.includes(s), s)
})

test('the card the cover edits: the matter\'s newest card — negative: a plain message after it is never taken for one', async () => {
  const sql = await fresh()
  assert.equal(await lastCard(sql, 'k9none'), null)
  await keepReply(sql, { files: ['k9bath'], chat: '9296863226', messageId: 41, text: 'первая карточка', run: { model: 'opus', effort: 'high' }, gist: 'суть', card: true })
  await keepReply(sql, { files: ['k9bath'], chat: '9296863226', messageId: 42, text: 'просто сообщение' })
  await saveMessage(sql, 'k9bath', { role: 'user', parts: [{ type: 'text', text: 'спасибо' }], metadata: { via: 'telegram', author: 'person:9296863226' } })
  const c = await lastCard(sql, 'k9bath')
  assert.deepEqual([c.metadata.tg, c.metadata.gist, c.metadata.model, c.parts[0].text], [{ chat: 9296863226, msg: 41 }, 'суть', 'opus', 'первая карточка'])
})

test('runMatter with why «cover»: no conversation is made or sent — the run never resumes nor writes the matter\'s talk', async () => {
  const sql = sqlOnFile(new Database(':memory:'))
  const calls = []
  const fetchImpl = async (url, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, started: true })) }
  const env = { ARCHITECT_URL: 'http://localhost:24680', SETTINGS_SECRET: 'own-key' }
  assert.deepEqual(await runMatter(sql, { chat: 'k9bath', title: 'Ремонт ванной', text: 'draw', why: 'cover' }, { env, fetchImpl }), { ok: true, started: true })
  assert.deepEqual([calls[0].why, calls[0].session], ['cover', null])
  assert.equal((await sql("SELECT count(*) AS n FROM sqlite_master WHERE name = 'chat_chats'"))[0].n, 0, 'no chat row was made for it')
})

test('971-5 an artifact\'s card takes its MATTER\'s cover — negative: never the photo of its body, and nothing without a cover', async () => {
  const sql = await fresh()
  const file = await addThread(sql, { project: 'home/repair', title: 'Ремонт ванной', text: 'нужен мастер' })
  const body = 'Смета.\n\n![фото ванной](media:aaaaaaaa-1)\n'
  const art = await writeArtifact(sql, { thread: file.id, title: 'Смета ремонта', body, tool: 'artifact-markdown', version: '1.0.0', media: ['aaaaaaaa-1'] })
  const asked = []
  const get = async (media) => { asked.push(media); return Buffer.from(`bytes of ${media}`) }
  assert.equal(await artifactCover(sql, art.id, get), null, 'no cover yet — the words alone')
  assert.deepEqual(asked, [], 'negative: the body\'s photo is never read for the card')
  const { store } = fakeStorage()
  const { media } = await keepCover(sql, store, { node: file.id, svg: EXAMPLES[2] })
  assert.equal(String(await artifactCover(sql, art.id, get)), `bytes of ${media}`)
  assert.deepEqual(asked, [media])
  assert.equal(await artifactCover(sql, 'k9none', get), null)
})
