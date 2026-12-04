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
import { artifactOfMedia, dropArtifact, getArtifact, listArtifacts, pictureKind, picturesOf, rewritePictures, writeArtifact } from './artifacts.mjs'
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
check('an empty body and a folder are refused', /body/.test(await refuses(() => writeArtifact(sql, { ...md, body: '  ' })) ?? '') && /no file/.test(await refuses(() => writeArtifact(sql, { ...md, thread: 'nope0000000000' })) ?? ''), null)
const gone = await dropArtifact(sql, a1.id)
check('a dropped artifact gives back its pictures and leaves no row', JSON.stringify(gone.media) === '["bbbbbbbb-2"]' && (await getArtifact(sql, a1.id)) === null && (await artifactOfMedia(sql, 'bbbbbbbb-2')) === null, gone)

// ── the registry of kinds, generated from the cards ──
const dir = mkdtempSync(join(tmpdir(), 'artifact-kinds-'))
const card = (id, extra) => { mkdirSync(join(dir, '_tools', id, 'client'), { recursive: true }); writeFileSync(join(dir, '_tools', id, 'tool.json'), JSON.stringify({ id, entry: `client/${id}.client.tsx`, version: '1.2.0', en: { title: id }, ...extra })) }
card('artifact-markdown', { artifact: true }); writeFileSync(join(dir, '_tools', 'artifact-markdown', 'client', 'artifact-markdown.client.tsx'), '')
card('tool-code-js', { artifact: true }); writeFileSync(join(dir, '_tools', 'tool-code-js', 'client', 'tool-code-js.client.tsx'), '')
card('tool-crop', {}); writeFileSync(join(dir, '_tools', 'tool-crop', 'client', 'tool-crop.client.tsx'), '')
card('tool-ghost', { artifact: true }) // its entry is not on disk
const kinds = artifactKinds(dir)
rmSync(dir, { recursive: true, force: true })
check('only the cards that say artifact and hold their entry are kinds — the kit\'s and own alike', kinds.map((k) => k.id).join() === 'artifact-markdown,tool-code-js', kinds.map((k) => k.id))
const text = render(kinds)
check('the registry imports each kind lazily by its entry', text.includes('import("@/_tools/tool-code-js/client/tool-code-js.client")') && text.startsWith('"use client"'), text.slice(0, 200))

// ── the kit's names (refused before anything is written) ──
const run = (script, args) => { try { return execFileSync(process.execPath, [join(ROOT, 'scripts', script), ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return String(e.stdout ?? '') } }
check('tool:new refuses a name of the kit\'s artifact kinds', /TOOL_NEW_REFUSED.*artifact-… belong to the kit/.test(run('tool-new.mjs', ['artifact-code', 'shows code of a file highlighted', '--artifact'])), null)
check('tool:own keeps the kit\'s kind under its own name', /TOOL_OWN_REFUSED.*kind of the kit/.test(run('tool-own.mjs', ['tool-artifact-markdown'])), null)
check('tool:own never renames into the kit\'s names', /TOOL_OWN_REFUSED.*belong to the kit/.test(run('tool-own.mjs', ['tool-thread-timeline', '--as', 'tool-artifact-timeline'])), null)

console.log(failed ? `\n${failed} sample(s) failed` : '\nall samples of the artifacts pass')
process.exit(failed ? 1 : 0)
