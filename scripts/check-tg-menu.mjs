// THE MINI APP STAYS ONE PERSON'S REMOTE (node step 848-5; the owner of the node, 2026-11-23, through the aifa.dev server's letter): «Нельзя
// строить внутри Mini App альтернативу странице сайта, его мобильной версии или функции приложения. Действие человек совершает на
// настоящей странице проекта, по своей роли». Model-free, read from this folder:
//   - every item of `tg/_data/menu.json` has a kind — nav · chat · stats · schedule · search · control · help;
//   - a `nav` item leads by `href` to a real page of this element (the list of the door GET /api/pages — the same walk, `pages.mjs`),
//     and only a `nav` item has an `href`; its `roles`, when given, are role names;
//   - every screen folder `tg/_pages/<slug>/` stands in the menu (an item or a child) — a screen outside the menu is the first sign of a
//     page built inside the Mini App;
//   - 910-7 (the owner of the node, 2026-12-04, Telegram 3488: «Проекты внутри Telegram мини приложения работает только с данными не
//     имеют ничего общего со строителями процессами»): building lives ONLY in the folding group «Ваш сайт • Приложение» (`id: site`) —
//     a `build` item anywhere else is refused, and so is a child of «Проекты» that is not a `projects/…` section;
//   - 950-4: an item's `rows` (the screens its own screen opens — «Ключи» of «Настройки») stand in the menu through it and must be a list
//     of one-word screen names; Telegram's Back on them leads to that item (`lib/tg-back.mjs`).
// This tag warns (`===TG_MENU_WARN===`, exit 0): live elements built screens before the law. `--strict` fails the build — the next tag
// of the template turns it on in `prebuild`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handle } from '../app/api/pages/pages.mjs'

const at = process.argv.indexOf('--root')
const ROOT = at > 0 ? process.argv[at + 1] : join(dirname(fileURLToPath(import.meta.url)), '..')
const TG = join(ROOT, 'app', '[lang]', '(protectedLayer)', 'tg')
const KINDS = ['nav', 'chat', 'stats', 'schedule', 'search', 'control', 'help', 'build']
const strict = process.argv.includes('--strict')

const menuFile = join(TG, '_data', 'menu.json')
if (!existsSync(menuFile)) { console.log('===TG_MENU_OK=== no Mini App in this element'); process.exit(0) }
const menu = JSON.parse(readFileSync(menuFile, 'utf8'))
const items = [...(menu.modes ?? []).flatMap((m) => (m.groups ?? []).flatMap((g) => g.items ?? [])), ...(menu.common ?? [])]

// The pages of this element, as the door lists them (no roles needed: only the addresses are compared here).
const { body } = await handle({}, { kind: 'node' }, { root: ROOT, branchRoles: {} })
const pages = new Set((body.pages ?? []).map((p) => p.path))
const ROLE = /^[a-z][a-zA-Z0-9_]*$/

const problems = []
for (const it of items) {
  const name = `«${it?.title?.en ?? it?.slug}»`
  if (!KINDS.includes(it?.kind)) problems.push(`${name}: ${it?.kind ? `unknown kind «${it.kind}»` : 'no kind'} — one of ${KINDS.join(', ')}`)
  if (it?.href !== undefined) {
    if (it.kind !== 'nav') problems.push(`${name}: only a nav item leads to a page (href)`)
    if (typeof it.href !== 'string' || !pages.has(it.href.replace(/\/+$/, '') || '/')) problems.push(`${name}: href «${it.href}» is not a page of this element (npm run test:pages lists them)`)
  } else if (it?.kind === 'nav' && it.slug !== undefined && !existsSync(join(TG, '_pages', it.slug))) {
    problems.push(`${name}: a nav item without href must name a screen folder tg/_pages/${it.slug}`)
  }
  if (it?.roles !== undefined && !(Array.isArray(it.roles) && it.roles.every((r) => typeof r === 'string' && ROLE.test(r)))) problems.push(`${name}: roles must be a list of role names`)
}

// 910-7: building only in the group «Ваш сайт • Приложение»; «Проекты» hold only their sections of data.
for (const m of menu.modes ?? []) for (const g of m.groups ?? []) for (const it of g.items ?? []) {
  const name = `«${it?.title?.en ?? it?.slug}»`
  if (it?.kind === 'build' && g.id !== 'site') problems.push(`${name}: building lives only in the group «Ваш сайт • Приложение» (id: site), never beside «Проекты»`)
  if (it?.slug === 'projects') for (const c of it.children ?? []) {
    if (typeof c?.slug !== 'string' || !c.slug.startsWith('projects/')) problems.push(`«Проекты» → «${c?.title?.en ?? c?.slug}»: Projects work only with data — a child is a projects/<section>, building goes to «Строительство»`)
  }
}
for (const it of menu.common ?? []) if (it?.kind === 'build') problems.push(`«${it?.title?.en ?? it?.slug}»: building lives only in the group «Ваш сайт • Приложение» (id: site)`)

// 950-4: `rows` — the screens an item's own screen opens.
const ROW = /^[a-z0-9][a-z0-9-]*$/
for (const it of items) {
  if (it?.rows !== undefined && !(Array.isArray(it.rows) && it.rows.every((r) => typeof r === 'string' && ROW.test(r)))) problems.push(`«${it?.title?.en ?? it?.slug}»: rows must be a list of screen names (one word: a-z, 0-9, -)`)
}

// Every screen folder stands in the menu — as an item, a child or a row of an item.
const rowsOf = (it) => (Array.isArray(it?.rows) ? it.rows : [])
const inMenu = new Set(items.flatMap((it) => [it?.slug, ...(it?.children ?? []).map((c) => c?.slug), ...rowsOf(it)]).filter((s) => typeof s === 'string'))
const pagesDir = join(TG, '_pages')
const isDir = (p) => { try { return statSync(p).isDirectory() } catch { return false } }
for (const name of existsSync(pagesDir) ? readdirSync(pagesDir) : []) {
  if (!isDir(join(pagesDir, name))) continue
  if (!inMenu.has(name) && ![...inMenu].some((s) => s.startsWith(`${name}/`))) problems.push(`tg/_pages/${name}: a screen outside the menu — give it a menu item with its kind, or turn it into a nav link to the real page`)
}

if (!problems.length) { console.log(`===TG_MENU_OK=== ${items.length} items, every one with its kind`); process.exit(0) }
for (const p of problems) console.log(`  ${strict ? '✗' : '⚠'} ${p}`)
console.log(`${strict ? '===TG_MENU_FAILED===' : '===TG_MENU_WARN==='} ${problems.length} — the Mini App is one person's remote: skill telegram-mini-app, «The purpose»`)
process.exit(strict ? 1 : 0)
