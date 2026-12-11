// Samples of the Mini App guard (node step 848-5, `npm run test:check-tg-menu`): a good menu passes; an item without a kind, a nav link to
// no page, an href on a non-nav item and a screen outside the menu are named — a warning by default, a failure with --strict. 910-7: a
// `build` item outside the group «Ваш сайт • Приложение» (id: site) and a child of «Проекты» that is not a projects/ section are named.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const GUARD = join(dirname(fileURLToPath(import.meta.url)), 'check-tg-menu.mjs')
let failures = 0
const check = (label, ok, got) => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : `\n     ${got}`}`) }

/** `items` — the items of one group, or `{ groups }` — the groups themselves (910-7). */
function sample(items, screens = []) {
  const root = mkdtempSync(join(tmpdir(), 'tg-menu-'))
  const put = (p, v) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), typeof v === 'string' ? v : JSON.stringify(v)) }
  const A = 'app/[lang]'
  put(`${A}/(publicLayer)/page.tsx`, '')
  put(`${A}/(protectedLayer)/admin/page.tsx`, '')
  put(`${A}/(protectedLayer)/admin/[...slug]/page.tsx`, '')
  put(`${A}/(protectedLayer)/admin/_pages/orders/en.json`, { title: 'Orders' })
  put(`${A}/(protectedLayer)/tg/_data/menu.json`, { modes: [{ id: 'work', title: { en: 'Work' }, groups: Array.isArray(items) ? [{ items }] : items.groups }], common: [] })
  for (const s of screens) put(`${A}/(protectedLayer)/tg/_pages/${s}/en.json`, { title: s })
  return root
}
const run = (root, strict) => spawnSync(process.execPath, [GUARD, '--root', root, ...(strict ? ['--strict'] : [])], { encoding: 'utf8' })
const T = (en) => ({ en })

const good = sample([{ slug: '', kind: 'stats', title: T('Home') }, { slug: 'go-orders', kind: 'nav', href: '/admin/orders', roles: ['architect'], title: T('Orders') }, { slug: 'cron', kind: 'schedule', title: T('Cron') }], ['cron'])
const g = run(good, true)
check('a good menu passes even with --strict', g.status === 0 && g.stdout.includes('===TG_MENU_OK==='), g.stdout)

const bad = sample([
  { slug: '', title: T('No kind') },
  { slug: 'odd', kind: 'dashboard', title: T('Odd kind') },
  { slug: 'dead', kind: 'nav', href: '/admin/missing', title: T('Dead link') },
  { slug: 'stats-link', kind: 'stats', href: '/admin/orders', title: T('Href on stats') },
], ['shop-copy'])
const w = run(bad, false)
check('negative: problems warn and pass without --strict (live elements built before the law)', w.status === 0 && w.stdout.includes('===TG_MENU_WARN=== 5'), w.stdout)
const f = run(bad, true)
check('negative: --strict fails the build', f.status === 1 && f.stdout.includes('===TG_MENU_FAILED==='), f.stdout)
for (const [label, needle] of [['no kind', '«No kind»: no kind'], ['an unknown kind', 'unknown kind «dashboard»'], ['a nav link to no page', 'href «/admin/missing» is not a page'], ['an href on a non-nav item', '«Href on stats»: only a nav item'], ['a screen outside the menu', 'tg/_pages/shop-copy: a screen outside the menu']]) {
  check(`negative: named — ${label}`, f.stdout.includes(needle), f.stdout)
}
// 910-7: the folding group holds the site and «Строительство»; building beside «Проекты» or inside them is refused.
const projects = (children) => ({ slug: 'projects', kind: 'chat', title: T('Projects'), children })
const site = { id: 'site', collapsible: true, title: T('Your site • App'), items: [{ slug: 'open-site', kind: 'nav', href: '/', title: T('Open the site') }, { slug: 'build', kind: 'build', title: T('Building') }] }
const fold = sample({ groups: [{ items: [{ slug: '', kind: 'stats', title: T('Home') }] }, site, { items: [projects([{ slug: 'projects/life', title: T('Life') }])] }] }, ['build'])
const o = run(fold, true)
check('910-7: the folding group with «Строительство» passes with --strict', o.status === 0 && o.stdout.includes('===TG_MENU_OK=== 4'), o.stdout)
const beside = sample({ groups: [{ items: [projects([{ slug: 'projects/life', title: T('Life') }]), { slug: 'build', kind: 'build', title: T('Building') }] }] }, ['build'])
const b = run(beside, true)
check('negative 910-7: a build item beside «Проекты» fails --strict', b.status === 1 && b.stdout.includes('«Building»: building lives only in the group'), b.stdout)
const inside = sample({ groups: [site, { items: [projects([{ slug: 'projects/life', title: T('Life') }, { slug: 'quiz', title: T('Quiz') }])] }] }, ['build'])
const i = run(inside, true)
check('negative 910-7: a building child inside «Проекты» fails --strict', i.status === 1 && i.stdout.includes('«Проекты» → «Quiz»: Projects work only with data'), i.stdout)
// 950-4: a screen listed in an item's `rows` stands in the menu; without the row it is a screen outside the menu; a malformed `rows` is named.
const settings = (rows) => ({ slug: 'settings', kind: 'control', title: T('Settings'), ...(rows === undefined ? {} : { rows }) })
const listed = sample([{ slug: '', kind: 'stats', title: T('Home') }, settings(['keys'])], ['settings', 'keys'])
const l = run(listed, true)
check('950-4: a screen in an item\'s rows passes with --strict', l.status === 0 && l.stdout.includes('===TG_MENU_OK==='), l.stdout)
const unlisted = sample([{ slug: '', kind: 'stats', title: T('Home') }, settings(undefined)], ['settings', 'keys'])
const u = run(unlisted, false)
check('negative 950-4: the same screen in no item and no rows warns', u.status === 0 && u.stdout.includes('tg/_pages/keys: a screen outside the menu'), u.stdout)
const malformed = sample([{ slug: '', kind: 'stats', title: T('Home') }, settings('keys')], ['settings'])
const m = run(malformed, true)
check('negative 950-4: rows that are not a list of screen names fail --strict', m.status === 1 && m.stdout.includes('«Settings»: rows must be a list'), m.stdout)
const odd = sample([{ slug: '', kind: 'stats', title: T('Home') }, settings(['Keys!'])], ['settings'])
const o2 = run(odd, true)
check('negative 950-4: a row that is not one word is named', o2.status === 1 && o2.stdout.includes('«Settings»: rows must be a list'), o2.stdout)
for (const r of [good, bad, fold, beside, inside, listed, unlisted, malformed, odd]) rmSync(r, { recursive: true, force: true })

if (failures) { console.error(`===TEST_CHECK_TG_MENU_FAILED=== ${failures}`); process.exit(1) }
console.log('===TEST_CHECK_TG_MENU_OK===')
