// Samples of a file's ARTIFACTS (node step 912-7): the pictures a Markdown body holds, the rows of `tg_artifacts` and their pictures, the
// registry of artifact kinds generated from the tool cards, and the names `artifact-…` kept for the kit (Roma, Telegram 3614: «чтобы
// конфликта не было»). An in-memory database; the commands tool:new and tool:own are run for real only where they refuse before writing.
// Exit code 1 on any miss.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { artifactKinds, render } from '../../scripts/artifact-kinds.mjs'
import sharp from 'sharp'
import { withoutMetadata } from '../artifacts/picture.mjs'
import { keywordsOf, questionsOf, readingMinutes, shownBody, withoutTitle, wordsLang } from '../artifacts/text.mjs'
import { widePng } from '../covers/wide.mjs'
import { pdfFileName, pdfKeep } from '../artifacts/pdf.mjs'
import { artifactForPage, artifactOfMedia, coverOf, dropArtifact, firstWords, getArtifact, listArtifacts, listPublic, mediaAccess, pictureKind, picturesOf, plainText, rewritePictures, setPublic, writeArtifact } from './artifacts.mjs'
import { sqlOnFile } from './store.mjs'
import { addThread, ensureTables, getNode } from './threads.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
let failed = 0
const check = (name, ok, got) => { if (ok) console.log(`ok - ${name}`); else { failed++; console.log(`not ok - ${name}\n  got: ${JSON.stringify(got)}`) } }
const refuses = async (fn) => { try { await fn(); return null } catch (e) { return e.message } }

// ── the pictures of a body ──
const body = 'Intro\n\n![drawer](./drawer.jpg "the broken one")\n\n```md\n![not a picture](./code.png)\n```\n\nInline `![no](./x.png)` and ![two](<my photos/two.png>) and ![web](https://site.example/p.png) and ![kept](media:4ffd39ec-ec01-463e-8194-22d086a67ad0)\n'
const pics = picturesOf(body).map((p) => p.src)
check('a body\'s pictures, in order, <…> unwrapped', JSON.stringify(pics) === JSON.stringify(['./drawer.jpg', 'my photos/two.png', 'https://site.example/p.png', 'media:4ffd39ec-ec01-463e-8194-22d086a67ad0']), pics)
check('a picture written inside code is its text, never a picture', !pics.includes('./code.png') && !pics.includes('./x.png'), pics)
const rewritten = rewritePictures(body, new Map([['./drawer.jpg', 'media:aaaaaaaa-1'], ['my photos/two.png', 'media:bbbbbbbb-2']]))
check('rewrite replaces only the mapped addresses (a <path with spaces> becomes a bare media: id)', rewritten.includes('![drawer](media:aaaaaaaa-1 "the broken one")') && rewritten.includes('![two](media:bbbbbbbb-2)') && rewritten.includes('![not a picture](./code.png)') && rewritten.includes('https://site.example/p.png'), rewritten)
check('kinds of an address: media, remote (http, //, data:), path', [pictureKind('media:4ffd39ec-ec01'), pictureKind('https://a.b/c'), pictureKind('//a.b/c'), pictureKind('data:image/png;base64,AA'), pictureKind('./a.png'), pictureKind('/Users/x/a.png')].join() === 'media,remote,remote,remote,path,path',
  [pictureKind('media:4ffd39ec-ec01'), pictureKind('https://a.b/c'), pictureKind('//a.b/c'), pictureKind('data:image/png;base64,AA'), pictureKind('./a.png')])

// ── the rows ──
const sql = sqlOnFile(new Database(':memory:'))
await ensureTables(sql)
const file = await addThread(sql, { project: 'social/instagram', title: 'Ремонт ящика Юли', text: 'Сломался ящик комода' })
const other = await addThread(sql, { project: 'social/instagram', title: 'Другой файл', text: 'другое' })
const md = { thread: file.id, tool: 'artifact-markdown', version: '1.0.0', title: 'Сравнение мастерских', body: '# Где\n\n![a](media:aaaaaaaa-1)', media: ['aaaaaaaa-1'] }
const a1 = await writeArtifact(sql, md)
const listed = await listArtifacts(sql, file.id)
check('a new artifact is listed under its file, without its body', listed.length === 1 && listed[0].id === a1.id && listed[0].body === undefined, listed)
check('its picture is known as an artifact\'s', (await artifactOfMedia(sql, 'aaaaaaaa-1')) === a1.id, await artifactOfMedia(sql, 'aaaaaaaa-1'))
check('a site\'s own picture is not an artifact\'s', (await artifactOfMedia(sql, 'cccccccc-3')) === null, await artifactOfMedia(sql, 'cccccccc-3'))
const fileAfter = await getNode(sql, file.id)
check('the file rises with its result and its card stays mirrored as it was', fileAfter.last_event >= (await getNode(sql, other.id)).last_event, fileAfter)
const a1b = await writeArtifact(sql, { ...md, id: a1.id, body: '# Где\n\n![b](media:bbbbbbbb-2)', media: ['bbbbbbbb-2'] })
check('a new body drops the pictures it no longer holds', JSON.stringify(a1b.dropped) === '["aaaaaaaa-1"]' && (await artifactOfMedia(sql, 'aaaaaaaa-1')) === null && (await artifactOfMedia(sql, 'bbbbbbbb-2')) === a1.id, a1b)
check('the same id keeps its address', a1b.id === a1.id && (await getArtifact(sql, a1.id)).body.includes('bbbbbbbb-2'), a1b)
// negatives
check('another kind of the same artifact is refused', /another kind is another artifact/.test(await refuses(() => writeArtifact(sql, { ...md, id: a1.id, tool: 'tool-code-js' })) ?? ''), null)
check('an artifact of another file is refused', /no artifact/.test(await refuses(() => writeArtifact(sql, { ...md, thread: other.id, id: a1.id })) ?? ''), null)
const a2 = await writeArtifact(sql, { ...md, thread: other.id, title: 'Второй', body: 'x', media: [] })
check('a picture of another artifact is never taken over', /belongs to another artifact/.test(await refuses(() => writeArtifact(sql, { ...md, thread: other.id, id: a2.id, body: 'y', media: ['bbbbbbbb-2'] })) ?? '') && (await artifactOfMedia(sql, 'bbbbbbbb-2')) === a1.id, await artifactOfMedia(sql, 'bbbbbbbb-2'))
check('an empty body and a folder are refused', /body/.test(await refuses(() => writeArtifact(sql, { ...md, body: '  ' })) ?? '') && /no matter/.test(await refuses(() => writeArtifact(sql, { ...md, thread: 'nope0000000000' })) ?? ''), null)
const gone = await dropArtifact(sql, a1.id)
check('a dropped artifact gives back its pictures and leaves no row', JSON.stringify(gone.media) === '["bbbbbbbb-2"]' && (await getArtifact(sql, a1.id)) === null && (await artifactOfMedia(sql, 'bbbbbbbb-2')) === null, gone)

// ── ✗ live 2026-12-15, v0.3.298: the agent's «# <title>» was read twice on every page; an English page of a Russian person got /ru/… ──
const twice = '# Как починить выпавший ящик комода за вечер\n\n![Ящик](media:dddddddd-4)\n\nТекст'
check('a body\'s first heading that says the title again is not shown', withoutTitle(twice, 'Как починить выпавший ящик комода за вечер: покупки и порядок') === '![Ящик](media:dddddddd-4)\n\nТекст' && shownBody({ tool: 'artifact-markdown', title: 'План', body: '# План' }) === '', withoutTitle(twice, 'Как починить выпавший ящик комода за вечер: покупки и порядок'))
check('negative: a heading of other words, a lower heading, another kind\'s body stay whole', withoutTitle('# Что купить\n\nx', 'Ремонт ящика') === '# Что купить\n\nx' && withoutTitle('## Ремонт ящика\n\nx', 'Ремонт ящика') === '## Ремонт ящика\n\nx' && shownBody({ tool: 'artifact-design', title: 'A', body: '# A' }) === '# A', null)
const en = 'Buying a used wardrobe: take this with you', both = { person: 'ru', speaks: ['en', 'ru'] }
check('the language of an artifact is read from its words when nobody named it', wordsLang(en, both) === 'en' && wordsLang('Осмотр шкафа PAX', both) === 'ru' && wordsLang(en, { person: 'ru', speaks: ['ru', 'de'] }) === 'de' && wordsLang('Осмотр шкафа', { person: 'en', speaks: ['en', 'ru'] }) === 'ru', wordsLang(en, both))
check('the language the agent named wins; figures alone keep the person\'s; a Latin text of a German stays German', wordsLang(en, { ...both, asked: 'ru' }) === 'ru' && wordsLang('10:00 — 25', both) === 'ru' && wordsLang('Kauf eines Schranks', { person: 'de', speaks: ['en', 'de'] }) === 'de' && wordsLang(en, { ...both, kept: 'en' }) === 'en', null)

// ── 968-G1a-1: the artifact's own page on the site — private until the person's press, its words for a stranger ──
const secret = { thread: other.id, tool: 'artifact-markdown', version: '1.0.1', title: 'Как починить фасад ящика за вечер', description: '  Схема на четырёх\n уголках  ', lang: 'ru', body: '# Схема\n\nКрепим фасад **изнутри**.\n\n![Ящик](media:dddddddd-4)', media: ['dddddddd-4'] }
const p1 = await writeArtifact(sql, secret)
const born = await getArtifact(sql, p1.id)
check('a new artifact is private, its description one clean line, its language kept', born.public_at === null && born.description === 'Схема на четырёх уголках' && born.lang === 'ru', born)
check('a private artifact gives its page not one word — only that it exists', JSON.stringify(await artifactForPage(sql, p1.id)) === JSON.stringify({ id: p1.id, public_at: null }), await artifactForPage(sql, p1.id))
check('its picture is private, an unknown one is nobody\'s', (await mediaAccess(sql, 'dddddddd-4')) === 'private' && (await mediaAccess(sql, 'eeeeeeee-5')) === null, null)
check('no private artifact reaches the maps', (await listPublic(sql)).length === 0, await listPublic(sql))
const opened = await setPublic(sql, p1.id, { on: true, lang: 'en' })
check('the press opens it; the language of its words stays, whatever page was pressed on', Boolean(opened.public_at) && opened.lang === 'ru' && (await artifactForPage(sql, p1.id)).body.includes('изнутри'), opened)
check('its picture opens with it and it stands in the maps without its body', (await mediaAccess(sql, 'dddddddd-4')) === 'public' && (await listPublic(sql)).map((a) => [a.id, a.body].join()).join() === `${p1.id},`, await listPublic(sql))
const again = await writeArtifact(sql, { ...secret, id: p1.id, description: '', body: 'Новый текст.', media: [] })
check('a rewrite keeps it open and keeps the description it was not given — and says it is public', again.isPublic === true && (await getArtifact(sql, p1.id)).description === 'Схема на четырёх уголках' && Boolean((await getArtifact(sql, p1.id)).public_at), again)
await setPublic(sql, p1.id, { on: false })
check('closed again: no word for the page, not in the maps', (await artifactForPage(sql, p1.id)).body === undefined && (await listPublic(sql)).length === 0, await artifactForPage(sql, p1.id))
const bare = await writeArtifact(sql, { thread: other.id, tool: 'artifact-markdown', version: '1.0.1', title: 'Старый', body: '# Заголовок\n\n- пункт\n\nПервое предложение текста говорит о деле. Второе уже лишнее.', media: [] })
await setPublic(sql, bare.id, { on: true, lang: 'ru' })
check('an artifact born without a description gets its first words when it is opened', (await artifactForPage(sql, bare.id)).description === 'Первое предложение текста говорит о деле. Второе уже лишнее.', (await artifactForPage(sql, bare.id)).description)
check('a dropped public artifact says it was public and leaves the maps', (await dropArtifact(sql, bare.id)).wasPublic === true && (await listPublic(sql)).length === 0 && (await artifactForPage(sql, bare.id)) === null, null)
check('an unknown artifact is not opened', /no artifact/.test(await refuses(() => setPublic(sql, 'zzzzzzzzzzzz', { on: true })) ?? ''), null)
check('the first picture of the storage is its face; code and another site\'s are not', coverOf('```\n![x](media:aaaaaaaa-1)\n```\n![w](https://a.b/c.png)\n![a](media:bbbbbbbb-2)') === 'bbbbbbbb-2' && coverOf('текст') === null, null)
check('long first words are cut at a sentence, else at a word, never over the limit', firstWords(`${'Слово '.repeat(8)}конец. ${'ещё '.repeat(60)}`) === `${'Слово '.repeat(8)}конец.` && firstWords('слово '.repeat(60)).length <= 160 && firstWords('слово '.repeat(60)).endsWith('…'), firstWords('слово '.repeat(60)))
const plain = plainText('## Что купить\n\n- [x] **Уголок** 25 × 25\n- [ ] `Саморез` 3,5 × 16\n* пункт\n\n1. Снять *ящик*\n\n> цитата\n\n![Схема](media:aaaaaaaa-1)\n\n[магазин](https://shop.example) и [сюда](#a)\n\n---\n\n```js\nconst a = 2 * 3 * 4\n```\nsnake_case_name и 5 * 6 * 7')
check('the copied text is a person\'s: no Markdown signs, the tasks ticked, the link with its address, code and multiplication untouched',
  plain === 'Что купить\n\n☑ Уголок 25 × 25\n☐ Саморез 3,5 × 16\n- пункт\n\n1. Снять ящик\n\nцитата\n\nСхема\n\nмагазин (https://shop.example) и сюда\n\nconst a = 2 * 3 * 4\nsnake_case_name и 5 * 6 * 7', plain)
// a phone's photo carries where it was taken: the public picture must not
const photo = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#b98a5a' } }).withExif({ IFD0: { Make: 'Phone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '28/1 28/1 0/1', GPSLongitudeRef: 'W', GPSLongitude: '16/1 15/1 0/1' } }).jpeg().toBuffer()
const shown = await withoutMetadata(photo, 'image/jpeg')
const [was, now] = [await sharp(photo).metadata(), await sharp(shown).metadata()]
check('the public picture has no camera data and is at most 1600 px wide (control: the stored one has it)', Boolean(was.exif) && !now.exif && now.width === 1600 && now.format === 'jpeg', { was: Boolean(was.exif), now })
check('a file that is no picture is refused, never passed on', Boolean(await refuses(() => withoutMetadata(Buffer.from('<html>'), 'image/png'))) && /not a picture/.test(await refuses(() => withoutMetadata(photo, 'text/html')) ?? ''), null)

// ── the registry of kinds, generated from the cards ──
const dir = mkdtempSync(join(tmpdir(), 'artifact-kinds-'))
const card = (id, extra) => { mkdirSync(join(dir, '_tools', id, 'client'), { recursive: true }); writeFileSync(join(dir, '_tools', id, 'tool.json'), JSON.stringify({ id, entry: `client/${id}.client.tsx`, version: '1.2.0', en: { title: id }, ...extra })) }
card('artifact-markdown', { artifact: true }); writeFileSync(join(dir, '_tools', 'artifact-markdown', 'client', 'artifact-markdown.client.tsx'), '')
card('tool-code-js', { artifact: true }); card('tool-table', { artifact: true, ssr: true }); writeFileSync(join(dir, '_tools', 'tool-table', 'client', 'tool-table.client.tsx'), ''); writeFileSync(join(dir, '_tools', 'tool-code-js', 'client', 'tool-code-js.client.tsx'), '')
card('tool-crop', {}); writeFileSync(join(dir, '_tools', 'tool-crop', 'client', 'tool-crop.client.tsx'), '')
card('tool-ghost', { artifact: true }) // its entry is not on disk
const kinds = artifactKinds(dir)
rmSync(dir, { recursive: true, force: true })
check('only the cards that say artifact and hold their entry are kinds — the kit\'s and own alike', kinds.map((k) => k.id).join() === 'artifact-markdown,tool-code-js,tool-table', kinds.map((k) => k.id))
const text = render(kinds)
check('the registry imports each kind lazily by its entry', text.includes('import("@/_tools/tool-code-js/client/tool-code-js.client")') && text.startsWith('"use client"'), text.slice(0, 200))
const onServer = (id) => !new RegExp(`${id}\\.client"\\), \\{ ssr: false`).test(text)
check('968-G1a-1: the server draws the kit\'s Markdown and a kind whose card says ssr — never another one', onServer('artifact-markdown') && onServer('tool-table') && !onServer('tool-code-js'), text)

// ── the kit's names (refused before anything is written) ──
const run = (script, args) => { try { return execFileSync(process.execPath, [join(ROOT, 'scripts', script), ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return String(e.stdout ?? '') } }
check('tool:new refuses a name of the kit\'s artifact kinds', /TOOL_NEW_REFUSED.*artifact-… belong to the kit/.test(run('tool-new.mjs', ['artifact-code', 'shows code of a file highlighted', '--artifact'])), null)
check('tool:own keeps the kit\'s kind under its own name', /TOOL_OWN_REFUSED.*kind of the kit/.test(run('tool-own.mjs', ['tool-artifact-markdown'])), null)
check('tool:own never renames into the kit\'s names', /TOOL_OWN_REFUSED.*belong to the kit/.test(run('tool-own.mjs', ['tool-thread-timeline', '--as', 'tool-artifact-timeline'])), null)

// ── the agent's command on a database of its own ──
const box = mkdtempSync(join(tmpdir(), 'artifact-cli-'))
mkdirSync(join(box, 'channel', 'telegram'), { recursive: true }); writeFileSync(join(box, 'channel', 'telegram', 'person.json'), JSON.stringify({ lang: 'ru' }))
mkdirSync(join(box, 'data'), { recursive: true }) // its own calendar too: a new file is born with a check on the clock
const cli = (...args) => { try { return execFileSync(process.execPath, [join(ROOT, 'scripts', 'projects.mjs'), ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, REMOTE_DATA_URL: '', SERVICE_DATA_DIR: box, APP_DB_PATH: join(box, 'app.db'), ELEMENT_DIR: box, PORT: '1', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'en,ru' } }) } catch (e) { return String(e.stdout ?? '') } }
const faqFile = join(box, 'faq.md'); writeFileSync(faqFile, '## Можно ли без дрели?\nДа, шилом.\n\n## Сколько стоит?\nОколо пяти евро.\n')
const badFaq = join(box, 'bad.md'); writeFileSync(badFaq, 'Вступление\n## А?\nда\n## Б?\nнет\n')
const fileId = /PROJECTS_ADDED=== ([a-z0-9]{12,40})/.exec(cli('add', 'social/instagram', 'Ремонт ящика', '--text', 'Сломался ящик'))?.[1]
const noWords = cli('artifact', fileId, 'План', '--body', 'x')
check('the command asks every new artifact for the words a stranger reads', /PROJECTS_FAIL=== artifact .*no description/.test(noWords), noWords.slice(0, 300))
check('a description over the limit is refused', /at most 160/.test(cli('artifact', fileId, 'План', '--description', 'я'.repeat(161), '--body', 'x')), null)
const made = cli('artifact', fileId, 'Как починить ящик', '--description', 'Схема и список покупок', '--body', 'Текст', '--lang', 'ru', '--faq-file', faqFile, '--keywords', 'комод, ремонт')
const madeId = /PROJECTS_ARTIFACT=== ([a-z0-9]+)/.exec(made)?.[1]
check('a new one is private and the command says whose press opens it', /own page on the site is \/ru\/artifacts\/[a-z0-9]+, private: the person opens it/.test(made) && / · page \/ru\/tg\/projects\//.test(made), made)
check('the list says private, the body is shown with its description', / · private$/m.test(cli('artifacts', fileId)) && /^description: Схема и список покупок$/m.test(cli('artifact-show', madeId)), cli('artifacts', fileId))
check('975: a new artifact carries the questions of its file', / · 2 question\(s\) · /.test(made), made)
check('a rewrite needs no new description and keeps its questions', /rewritten.* · 2 question\(s\) · /.test(cli('artifact', fileId, 'Как починить ящик', '--body', 'Новый', '--id', madeId)), null)
const abroad = cli('artifact', fileId, 'Buying a used wardrobe', '--description', 'A one-page checklist for the viewing', '--body', 'Take this with you to the viewing.', '--faq', 'none')
const abroadId = /PROJECTS_ARTIFACT=== ([a-z0-9]+)/.exec(abroad)?.[1]
check('an English artifact of a Russian person lives at /en/, and a rewrite keeps it there', /own page on the site is \/en\/artifacts\//.test(abroad) && /own page on the site is \/en\/artifacts\//.test(cli('artifact', fileId, 'Buying a used wardrobe', '--body', 'Take it along.', '--id', abroadId)), abroad)
check('negative: a Russian one with no language named stays at /ru/', /own page on the site is \/ru\/artifacts\//.test(cli('artifact', fileId, 'Что купить', '--description', 'Список для магазина', '--body', 'Уголки и саморезы.', '--faq', 'none')), null)
check('975 negative: a new artifact with no answer about questions is refused in words, nothing written', /no answer about questions/.test(cli('artifact', fileId, 'Без ответа', '--description', 'Описание', '--body', 'Текст')) && !/Без ответа/.test(cli('artifacts', fileId)), null)
check('975 negative: --faq takes only none; a file with words above the first question is refused', /--faq takes one word, none/.test(cli('artifact', fileId, 'X', '--description', 'Y', '--body', 'Z', '--faq', 'yes')) && /stands above the first question/.test(cli('artifact', fileId, 'X', '--description', 'Y', '--body', 'Z', '--faq-file', badFaq)), null)
check('there is no command that publishes', /PROJECTS_(FAIL|HELP|USAGE)|usage|unknown/i.test(cli('artifact-publish', madeId)) && / · private$/m.test(cli('artifacts', fileId)), cli('artifact-publish', madeId).slice(0, 200))
rmSync(box, { recursive: true, force: true })

// ── 975: an artifact is an article — its questions, its search words, its cover two to one (Roma, Telegram 1536) ──
const asked = questionsOf('## Можно ли **без дрели**?\n\nДа: шило и отвёртка.\nДСП мягкая.\n\n### Что купить? ###\n- уголки\n- [саморезы](https://a.b/c) **16 мм**\n')
check('questions are headings, an answer is one paragraph with its bold and links', JSON.stringify(asked.items) === JSON.stringify([{ q: 'Можно ли без дрели?', a: 'Да: шило и отвёртка. ДСП мягкая.' }, { q: 'Что купить?', a: 'уголки [саморезы](https://a.b/c) **16 мм**' }]), asked)
const why = (text) => questionsOf(text).error ?? null
check('refused in words: text above the first question, one question alone, no answer, the same one twice, a page-long answer', [
  /above the first question/.test(why('Вступление\n## А?\nда\n## Б?\nда') ?? ''), /1 question/.test(why('## А?\nда') ?? ''), /has no answer/.test(why('## А?\n## Б?\nда') ?? ''),
  /asked twice/.test(why('## А?\nда\n## а?\nнет') ?? ''), /at most 700/.test(why(`## А?\n${'слово '.repeat(200)}\n## Б?\nда`) ?? '')].every(Boolean), [why('Вступление\n## А?\nда\n## Б?\nда'), why('## А?\nда')])
check('search words: each once, at most ten', keywordsOf('ремонт, Ремонт; комод,, уголки') === 'ремонт, комод, уголки' && keywordsOf(Array.from({ length: 14 }, (_, n) => `w${n}`).join(',')).split(', ').length === 10, keywordsOf('ремонт, Ремонт; комод,, уголки'))
check('reading time: at least a minute, two hundred words each', readingMinutes('да') === 1 && readingMinutes('слово '.repeat(620)) === 3, readingMinutes('слово '.repeat(620)))
const faq = [{ q: 'А?', a: 'да' }, { q: 'Б?', a: 'нет' }]
const art = await writeArtifact(sql, { ...md, title: 'Статья', body: '## Раздел\n\nтекст', media: [], faq, keywords: 'комод, ремонт' })
check('an artifact keeps its questions and its search words', JSON.stringify((await getArtifact(sql, art.id)).faq) === JSON.stringify(faq) && (await getArtifact(sql, art.id)).keywords === 'комод, ремонт', await getArtifact(sql, art.id))
check('private: its page gets no question either — only that it exists', JSON.stringify(await artifactForPage(sql, art.id)) === JSON.stringify({ id: art.id, public_at: null }), await artifactForPage(sql, art.id))
await writeArtifact(sql, { ...md, id: art.id, title: 'Статья', body: '## Раздел\n\nновый текст', media: [] })
check('a rewrite that names neither keeps both', JSON.stringify((await getArtifact(sql, art.id)).faq) === JSON.stringify(faq) && (await getArtifact(sql, art.id)).keywords === 'комод, ремонт', await getArtifact(sql, art.id))
await setPublic(sql, art.id, { on: true, lang: 'ru' })
check('public: the page and the full machine copy get them, the plain map does not', JSON.stringify((await artifactForPage(sql, art.id)).faq) === JSON.stringify(faq) && JSON.stringify((await listPublic(sql, { bodies: true })).find((x) => x.id === art.id).faq) === JSON.stringify(faq) && (await listPublic(sql)).find((x) => x.id === art.id).faq.length === 0, await listPublic(sql))
await writeArtifact(sql, { ...md, id: art.id, title: 'Статья', body: 'письмо', media: [], faq: [] })
check('an honest «none» clears them', (await getArtifact(sql, art.id)).faq.length === 0 && (await getArtifact(sql, art.id)).keywords === 'комод, ремонт', await getArtifact(sql, art.id))
await sql('UPDATE tg_artifact_articles SET faq = ? WHERE artifact = ?', ['{broken', art.id])
check('a broken record is no questions, never an error', (await getArtifact(sql, art.id)).faq.length === 0, null)
await dropArtifact(sql, art.id)
check('a dropped artifact leaves no row of them', (await sql('SELECT COUNT(*) AS n FROM tg_artifact_articles WHERE artifact = ?', [art.id]))[0].n === 0, null)

const room = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="630"><rect width="480" height="630" fill="#E9E4DA"/><rect y="506" width="480" height="124" fill="#BCA88C"/><rect x="200" y="200" width="80" height="300" fill="#ff0000"/></svg>'
const wide = await widePng(await sharp(Buffer.from(room)).png().toBuffer())
const px = await sharp(wide).raw().toBuffer({ resolveWithObject: true })
const at = (x, y) => [...px.data.subarray((y * px.info.width + x) * px.info.channels, (y * px.info.width + x) * px.info.channels + 3)]
const near = (a, b) => a.every((v, n) => Math.abs(v - b[n]) <= 2)
check('the cover is 1260×630', px.info.width === 1260 && px.info.height === 630, px.info)
check('the wall and the floor go on to both edges with no seam', [[0, 100], [389, 100], [390, 100], [870, 100], [1259, 100]].every(([x, y]) => near(at(x, y), [233, 228, 218])) && [[0, 600], [1259, 600]].every(([x, y]) => near(at(x, y), [188, 168, 140])), [at(0, 100), at(389, 100), at(1259, 600)])
check('the drawing stays in the middle at its own size, nowhere twice', near(at(630, 350), [255, 0, 0]) && near(at(589, 350), [233, 228, 218]) && near(at(671, 350), [233, 228, 218]) && near(at(100, 350), [233, 228, 218]), [at(630, 350), at(589, 350)])
const flat = await sharp(await widePng(await sharp({ create: { width: 1400, height: 630, channels: 3, background: '#123456' } }).png().toBuffer())).metadata()
check('a picture already that wide is only cut to the size', flat.width === 1260 && flat.height === 630, flat)

// ── 976: the PDF's name and its keeping ──
const named = pdfFileName({ id: 'k7m2', title: 'План: ремонт / покупка?' })
check('the PDF is saved under its title, an ASCII name beside it for old programs', named.ascii === 'artifact-k7m2.pdf' && decodeURIComponent(named.utf8) === 'План ремонт покупка.pdf' && !/[/:?]/.test(decodeURIComponent(named.utf8)), named)
check('negative: an empty title gives the id, never «.pdf» alone', decodeURIComponent(pdfFileName({ id: 'k7m2', title: '  ' }).utf8) === 'k7m2.pdf', pdfFileName({ id: 'k7m2', title: '  ' }))
const kept = pdfKeep({ id: 'k7m2', updatedAt: 10, cardAt: 12 })
check('a kept sheet is printed anew when the words or the picture change, never otherwise', kept === pdfKeep({ id: 'k7m2', updatedAt: 10, cardAt: 12 }) && kept !== pdfKeep({ id: 'k7m2', updatedAt: 11, cardAt: 12 }) && kept !== pdfKeep({ id: 'k7m2', updatedAt: 10, cardAt: 13 }) && kept.startsWith('k7m2-'), kept)

console.log(failed ? `\n${failed} sample(s) failed` : '\nall samples of the artifacts pass')
process.exit(failed ? 1 : 0)
