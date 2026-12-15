// Core step 950-2: the design studio `design/` and the prototypes it opens stand behind ONE lock — the admin category (the architect and
// this element's own admin) — in every place that decides it: the edge (proxy.ts), the signs (layouts), the doors, the page locks and the
// pages door's table. ✗ Before 950-2 the prototypes were the architect's only: the admin of an app of its own hit «no access» on a
// prototype the studio opened. The studio's door checks the role itself and never forwards an element id (the core names it by its key).
// Each group has its negative control. `npm run test:design-studio`.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BRANCH_GROUP, pageLock } from '../lib/page-lock.mjs'
import { decideAdminPage } from '../lib/auth/admin-pages-gate.mjs'
import { artifactPages, fileIdOf, filePageOf, studioOpenOf } from '../lib/design/pages.mjs'
import { fileWorkDir } from '../lib/design/work-dir.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const P = join(ROOT, 'app', '[lang]', '(protectedLayer)')
const read = (...p) => readFileSync(join(...p), 'utf8')
let passed = 0
const ok = (c, what) => { assert.ok(c, what); passed++ }

// the edge
const proxy = read(ROOT, 'proxy.ts')
const branches = (src) => new Set((src.match(/const ELEMENT_ADMIN_BRANCHES = new Set\(\[([^\]]*)\]\)/)?.[1] ?? '').split(',').map((x) => x.trim().replace(/"/g, '')))
ok(branches(proxy).has('design') && branches(proxy).has('prototypes') && branches(proxy).has('tg'), 'the edge locks design and prototypes with the Mini App')
ok(!branches(proxy.replace('"design", "prototypes"', '')).has('design'), 'negative control: without them the edge would pass the HTML')

// the signs — the layouts
const adminLayout = (src) => /PROTECTED_GROUP_ROLES\.admin/.test(src) && !/ROLES = \["architect"\]/.test(src)
ok(adminLayout(read(P, 'design', 'layout.tsx')), 'the studio\'s layout: the admin category')
ok(adminLayout(read(P, 'prototypes', 'layout.tsx')), 'the prototypes\' layout: the admin category')
ok(!adminLayout('const ROLES = ["architect"] as const'), 'negative control: the old architect-only sign fails')
ok(JSON.parse(read(P, 'prototypes', '_data', 'meta.json')).roles?.[0] === 'admin', 'the prototypes\' list page asks the admin group')

// the page locks and the pages door
const groups = { admin: ['architect', 'elementAdmin002'] }
const lock = (branch) => pageLock({ own: null, metaRoles: ['admin'], branch, rolesThatSee: (r) => [r], groups })
ok(BRANCH_GROUP.design === 'admin' && BRANCH_GROUP.prototypes === 'admin', 'both branches stand behind the admin group\'s lock')
ok(lock('prototypes').includes('elementAdmin002') && lock('design').includes('elementAdmin002'), 'the element\'s own admin opens their pages')
ok(!lock('messenger-h2a').includes('elementAdmin002'), 'negative control: a branch outside the table keeps its own lock')
const pagesDoor = read(ROOT, 'app', 'api', 'pages', 'route.ts')
ok(/design: PROTECTED_GROUP_ROLES\.admin/.test(pagesDoor) && /prototypes: PROTECTED_GROUP_ROLES\.admin/.test(pagesDoor), 'the pages door lists them with the same roles')

// the doors
const shot = read(ROOT, 'app', 'api', 'prototypes', '[id]', 'shot', 'route.ts')
ok(/PROTECTED_GROUP_ROLES\.admin/.test(shot) && !/includes\("architect"\)\) return/.test(shot), 'a prototype\'s picture opens to the admin category')
const studio = read(P, 'design', 'api', 'studio', 'route.ts')
ok(/^\/\/ @api /.test(studio) && (studio.match(/requireRoles\(req, PROTECTED_GROUP_ROLES\.admin\)/g) ?? []).length === 2, 'the studio\'s door checks the role on GET and POST')
ok(/\/api\/node\/my-design/.test(studio) && /"x-node-key": key/.test(studio), 'it asks the core with this element\'s own key')
const forwardsId = (src) => /pick\("(item|element|id)"\)|item:|element:/.test(src)
ok(!forwardsId(studio), 'it never forwards an element id')
ok(forwardsId(studio + '\n...pick("element")'), 'negative control: a forwarded id would be caught')

// inside Telegram the studio opens like the Mini App; outside it is refused or sent to the form
ok(decideAdminPage({ branch: 'design', hasSession: true, hasRole: false, tgParam: null }) === 'tg-open', 'design inside Telegram → the Telegram launch')
ok(decideAdminPage({ branch: 'design', hasSession: false, hasRole: false, tgParam: 'none' }) === 'sign-in', 'design in a plain browser → the form')

// the branch is whole: three route files, three required folders with READMEs, the map
for (const f of ['layout.tsx', 'page.tsx', '[...slug]/page.tsx', 'README.md', 'CLAUDE.md', '_components/README.md', '_libs/README.md', '_widgets/README.md', '_widgets/index.tsx', '_pages/README.md', '_data/en.json', '_data/ru.json']) {
  ok(existsSync(join(P, 'design', f)), `design/${f}`)
}
ok(['site', 'projects', 'skills'].every((s) => existsSync(join(P, 'design', '_pages', s, 'en.json')) && existsSync(join(P, 'design', '_pages', s, 'ru.json'))), 'the three routes in both languages')
// 950-8: a project file's design at its own addresses — named from this element's own tree, never from the request
const F = 'mh2k9x01ab3c4d'
const fileNode = { id: F, kind: 'file', title: 'Учебник', project: 'work/books' }
ok(fileIdOf(`file:${F}`) === F && fileIdOf('site') === null && fileIdOf('file:../../etc') === null && fileIdOf('file:ABC') === null, 'only a file target names a file')
ok(filePageOf(fileNode, 'ru') === `/ru/tg/projects/work/books/${F}`, 'the file\'s page is the Mini App\'s own address')
ok(filePageOf({ ...fileNode, kind: 'folder' }, 'ru') === null && filePageOf(null, 'ru') === null, 'a folder or nothing has no file page')
const pageOf = artifactPages(fileNode, [{ id: 'mh2kaa00f00d1234', thread: F }, { id: 'mh2kbb00f00d5678', thread: 'otherfile0000001' }], 'ru')
ok(pageOf('mh2kaa00f00d1234') === `/ru/tg/projects/work/books/${F}/mh2kaa00f00d1234`, 'an artifact of the file gets its page')
ok(pageOf('mh2kbb00f00d5678') === null && pageOf('mh2kcc00f00d9999') === null && pageOf('../x') === null && pageOf(null) === null, 'another file\'s artifact, an unknown or a malformed id get none')
ok(artifactPages({ ...fileNode, kind: 'folder' }, [{ id: 'mh2kaa00f00d1234', thread: F }], 'ru')('mh2kaa00f00d1234') === null, 'negative control: no file page — no artifact page')
// 969 (✗ Windows CI red since 950-6, 2026-12-11: the paths are the OS's own, `join`; a POSIX string never equals them there)
ok(fileWorkDir('/el', 'cover-k9x2', { SERVICE_DATA_DIR: '/data/el' }) === join('/data/el', 'design', 'cover-k9x2') && fileWorkDir('/el', 'cover-k9x2', {}) === join('/el', 'data', 'design', 'cover-k9x2'), 'a file prototype works in the element\'s data')
ok(fileWorkDir('/el', '../x', {}) === null && fileWorkDir('/el', 'A', {}) === null, 'a work folder\'s id is checked before the path')
ok(/withFilePages\(lang, body\)/.test(studio) && /withFileTitles\(lang, body\.targets\)/.test(studio), 'the door names files and artifacts from its own tree')
ok(/const ACTS = new Set\(\["star", "unstar", "next", "approve"\]\)/.test(studio) && !/"made"/.test(studio), 'the person\'s door has no «made»: only the agent\'s script reports a prototype')
ok(/fileWorkDir\(elementRoot\(\), id, process\.env\)/.test(shot), 'a file prototype\'s pictures come from its work folder')
const widgets = read(P, 'design', '_widgets', 'index.tsx')
ok(/prototypeScreen\(slug, lang\) \?\? fileScreen\(slug, lang\)/.test(widgets), 'a file\'s set and prototype are screens of the studio')
const files = read(P, 'design', '_widgets', 'dynamic', 'widget-dynamic-design-projects', 'file-screens.tsx')
ok(/target=\{`file:\$\{set\[1\]\}`\}/.test(files) && /target=\{`file:\$\{file\}`\}/.test(files) && /\[a-z0-9\]\{12,40\}/.test(files), 'both screens of a file take its id in the file id form')
const client = read(ROOT, 'lib', 'design', 'studio.ts')
ok(/design\/projects\/\$\{encodeURIComponent\(target\.slice\(5\)\)\}/.test(client), 'the projects list and the hub lead into each file\'s set')

// 950-6: the agent's design answer opens its canvas — `projects reply --open design | design:site | design:<file id>`
ok(studioOpenOf('design', 'ru')?.href === '/ru/design' && studioOpenOf('design:site', 'en')?.href === '/en/design/site', 'the studio and the site\'s look by their words')
ok(studioOpenOf(`design:${F}`, 'ru', fileNode)?.href === `/ru/design/projects/${F}` && studioOpenOf(`design:${F}`, 'ru', fileNode).label.includes('Учебник'), 'a file\'s designs, its button named by the file')
ok(studioOpenOf(`design:${F}`, 'ru', { ...fileNode, kind: 'folder' }) === null && studioOpenOf(`design:${F}`, 'ru', null) === null && studioOpenOf('design:../x', 'ru', fileNode) === null && studioOpenOf('designx', 'ru') === null, 'NEGATIVE: a folder, no file, a strange word — no button')
const projectsCli = read(ROOT, 'scripts', 'projects.mjs')
ok(/studioOpenOf\(o, LANG, id && isId\(id\) \? await getNode\(sql, id\) : null\)/.test(projectsCli), 'projects reply builds the studio\'s buttons from the tree')

const map = read(P, 'design', 'README.md')
ok(/`site`/.test(map) && /`file:<id>`/.test(map) && /prototypes\/_pages\/<id>/.test(map) && /admin\/design/.test(map), 'the map names both targets and where each result goes')

console.log(`===DESIGN_STUDIO_OK=== ${passed} checks: one admin lock for the studio and its prototypes, the door asks the core by its own key, a file's design at its own addresses`)
