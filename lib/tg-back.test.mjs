// Samples of Telegram's Back inside the Mini App and the design studio (core step 950-4, `node lib/tg-back.test.mjs`, part of prebuild).
// The map `under` is what the layout builds from the menu's `rows` (`tg/_data/menu.json`). The last part reads this folder: every layout
// drawn as the Mini App (`data-tg-app`) mounts the shared bridge, and `tg-back-anywhere` steps aside on such a page — otherwise its
// `history.back()` takes the button (the studio opened from a chat went to `about:blank`, found by the live proof of 950-4).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { backVisible, feedOf, openedBy, parentOf, standsOn } from './tg-back.mjs'

let failures = 0
const check = (label, got, want) => {
  const ok = got === want
  if (!ok) failures++
  console.log(`  ${ok ? '✓' : '✗'} ${label}${ok ? '' : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`)
}

const TG = '/ru/tg'
const UNDER = { quiz: 'build', study: 'build', github: 'build', deploy: 'build', keys: 'settings' }
for (const s of ['quiz', 'study', 'github', 'deploy']) check(`«${s}» opens from «Строительство» — Back leads there`, parentOf(`${TG}/${s}`, TG, UNDER), `${TG}/build`)
check('«Ключи» opens from «Настройки» — Back leads there', parentOf(`${TG}/keys`, TG, UNDER), `${TG}/settings`)
check('«Строительство» itself — Back leads home', parentOf(`${TG}/build`, TG, UNDER), TG)
check('a quiz node — Back leads to its parent node', parentOf(`${TG}/quiz/1/2`, TG, UNDER), `${TG}/quiz/1`)
check('a quiz node of the first level — Back leads to the quiz', parentOf(`${TG}/quiz/1`, TG, UNDER), `${TG}/quiz`)
check('the Mini App home — Back stays home and hides', parentOf(TG, TG, UNDER), TG)
check('the Mini App home hides Back', backVisible(TG, TG), false)
check('any other screen shows Back', backVisible(`${TG}/cron`, TG), true)

const DESIGN = '/ru/design'
const TOP = `${TG}/build`
check('the studio\'s hub — Back leads to «Строительство» of the Mini App', parentOf(DESIGN, DESIGN, {}, TOP), TOP)
check('the studio\'s hub shows Back inside Telegram (it has a top)', backVisible(DESIGN, DESIGN, TOP), true)
check('the skills library — Back leads to the hub', parentOf(`${DESIGN}/skills`, DESIGN, {}, TOP), DESIGN)
check('a prototype of the site — Back leads to the site\'s sets', parentOf(`${DESIGN}/site/p-ab12`, DESIGN, {}, TOP), `${DESIGN}/site`)

// 1015: a letter has an address of its own under a folder that is no screen
const MAIL = '/ru/mail', FROM = { closed: 'box', mode: 'box', letters: '/', connect: '..' }
check('1015: a letter — Back leads to the list it opens from', parentOf(`${MAIL}/letters/g17`, MAIL, FROM, TG), MAIL)
check('1015: one topic — Back leads to the topics', parentOf(`${MAIL}/topics/family`, MAIL, FROM, TG), `${MAIL}/topics`)
check('1015: whose letters not to read — Back leads to the settings', parentOf(`${MAIL}/closed`, MAIL, FROM, TG), `${MAIL}/box`)
check('1015: the mail itself — Back leads to the Mini App', parentOf(MAIL, MAIL, FROM, TG), TG)
check('1015: the connection — Back leaves the branch, never round through its home', parentOf(`${MAIL}/connect`, MAIL, FROM, TG), TG)

// 1015: «Ждут вас» opens a letter, a matter, the chat of a day — Back from that very screen is the feed again
const FEED = `${TG}/waits`, LETTER = `${MAIL}/letters/g17`
standsOn(FEED); openedBy(LETTER, FEED); standsOn(LETTER)
check('1015: a letter the feed opened — Back leads to the feed', feedOf(LETTER), FEED)
standsOn(FEED)
check('1015: the feed itself — Back walks its own way', feedOf(FEED), null)
standsOn(LETTER); standsOn(MAIL); standsOn(LETTER)
check('negative: the same letter opened from its own list — not the feed', feedOf(LETTER), null)
openedBy(LETTER, FEED)
check('negative: another screen was never opened by the feed', feedOf(`${MAIL}/letters/g18`), null)
standsOn(TG)

// negatives
check('negative: a folder nobody named keeps the old way up', parentOf(`${MAIL}/letters/g17`, MAIL, {}, TG), `${MAIL}/letters`)
check('negative: without the menu\'s rows «Ключи» falls back home (the defect before 950-4)', parentOf(`${TG}/keys`, TG), TG)
check('negative: an Object key as a screen never reaches a parent', parentOf(`${TG}/constructor`, TG, UNDER), TG)
check('negative: «__proto__» as a screen never reaches a parent', parentOf(`${TG}/__proto__`, TG, UNDER), TG)
check('negative: an empty parent in the rows map leads home, not to «/tg/»', parentOf(`${TG}/x`, TG, { x: '' }), TG)
check('negative: an address outside the branch leads to its home', parentOf('/ru/admin/orders', TG, UNDER), TG)

// The layouts drawn as the Mini App and the one Back of the rest of the site.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const walk = (dir) => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p] })
/** The layouts that carry the mark `data-tg-app` but mount no `<TgBridge` — each one a page whose Back nobody owns. */
const bridgeless = (files) => files.filter(({ src }) => src.includes('data-tg-app') && !src.includes('<TgBridge')).map(({ path }) => path)
const layouts = walk(join(ROOT, 'app')).filter((p) => p.endsWith('layout.tsx')).map((p) => ({ path: relative(ROOT, p).split('\\').join('/'), src: readFileSync(p, 'utf8') })) // 969: one form of a path on every OS (Windows CI red since 950-6)
const drawn = layouts.filter(({ src }) => src.includes('data-tg-app')).map(({ path }) => path)
check(`the Mini App and the design studio are drawn as the Mini App (${drawn.length} layouts)`, ['tg', 'design'].every((x) => drawn.some((p) => p.includes(`/${x}/layout.tsx`))), true)
check('every layout drawn as the Mini App mounts the shared bridge', bridgeless(layouts).join(), '')
check('negative: a layout with the mark and no bridge is named', bridgeless([{ path: 'x/layout.tsx', src: '<div data-tg-app="">' }]).join(), 'x/layout.tsx')
const anywhere = readFileSync(join(ROOT, 'app', '[lang]', '_components', 'tg-back-anywhere.client.tsx'), 'utf8')
check('tg-back-anywhere steps aside on a page drawn as the Mini App', anywhere.includes('document.querySelector("[data-tg-app]")') && !/MINI_APP\.test/.test(anywhere), true)

// 951: the real menu — the three kinds of apps open from «Настройки», the bots' screen from home, the site's screen is home's own row.
const menu = JSON.parse(readFileSync(join(ROOT, 'app', '[lang]', '(protectedLayer)', 'tg', '_data', 'menu.json'), 'utf8'))
const REAL = {}
for (const g of menu.modes.flatMap((m) => m.groups)) for (const it of g.items ?? []) for (const r of it.rows ?? []) REAL[r] = it.slug
for (const k of ['telegram', 'android', 'ios']) check(`951: «${k}» apps open from «Настройки» — Back leads there`, parentOf(`${TG}/apps-${k}`, TG, REAL), `${TG}/settings`)
check('951-4: «Домен» opens from the site\'s screen — Back leads there', parentOf(`${TG}/domain`, TG, REAL), `${TG}/build`)
check('951: «Telegram-боты» is a menu item — Back leads home', parentOf(`${TG}/bots`, TG, REAL), TG)
check('951: «Ваш сайт • Приложение» (build) — Back leads home', parentOf(`${TG}/build`, TG, REAL), TG)
check('951 negative: a screen nobody lists falls back home', parentOf(`${TG}/apps-watch`, TG, REAL), TG)

if (failures) { console.error(`===TG_BACK_FAILED=== ${failures}`); process.exit(1) }
console.log('===TG_BACK_OK=== Back leads where each screen opens from')
