// node lib/cron/starter-letter.test.mjs — the starter-page letter (core step 923): its gate, its season, its three thoughts, its interest,
// and the seed that fires it once 15 minutes after the first start.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seasonOf, starterInterest, starterLetter, stubStillThere } from './starter-letter.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
let failed = 0
const check = (name, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` — ${String(JSON.stringify(got)).slice(0, 300)}`}`); if (!ok) failed++ }

// the gate: the template's own home page is the stub; a page with its own design is not; no page → no letter
check('the template itself ships the stub (awaitingDesign)', stubStillThere(ROOT) === true)
const built = mkdtempSync(join(tmpdir(), 'starter-letter-'))
const meta = join(built, 'app', '[lang]', '(publicLayer)', '_data')
mkdirSync(meta, { recursive: true })
writeFileSync(join(meta, 'meta.json'), JSON.stringify({ ogImage: '/og.png' }))
check('negative: a home page with its own design → no letter', stubStillThere(built) === false)
check('negative: no home page at all → no letter', stubStillThere(join(built, 'nothing')) === false)

// the season of the opening
check('seasons by month', seasonOf(new Date(2026, 11, 7)) === 'winter' && seasonOf(new Date(2026, 3, 1)) === 'spring' && seasonOf(new Date(2026, 6, 1)) === 'summer' && seasonOf(new Date(2026, 9, 1)) === 'autumn')
const winter = starterLetter('ru', new Date(2026, 11, 7), 'https://shop.example')
const summer = starterLetter('ru', new Date(2026, 6, 7))
check('winter evenings only in winter (the owner: «не подходит для тех кто активировал сайт летом»)', /зимним/.test(winter) && !/зимним/.test(summer) && /летним/.test(summer), summer.slice(0, 300))

// his three thoughts, in his order, and the address
const at = (re) => winter.search(re)
check('three thoughts in order: examples → delete the stub and build your own → the links of a personal brand', at(/примеров/) > 0 && at(/заглушка/) > at(/примеров/) && at(/личный бренд/) > at(/заглушка/), winter)
check('the element\'s address in the letter when it has one, none when not', winter.includes('https://shop.example') && !/\(\)/.test(summer))
check('english for any other language', /starter page/.test(starterLetter('de')) && /portfolio/.test(starterLetter('en')))
check('fits the core\'s notice door (≤ 1500 characters) in both languages', winter.length <= 1500 && starterLetter('en', new Date(), 'https://x.example').length <= 1500, winter.length)

// the interest fits `npm run interests -- add` (key 1–4 words, said ≤ 30 words, ≤ 3 «also»)
for (const lang of ['ru', 'en']) {
  const i = starterInterest(lang)
  const words = (s) => s.trim().split(/\s+/).length
  check(`interest (${lang}) fits the interests command`, words(i.key) <= 4 && words(i.said) <= 30 && i.also.split(';').length <= 3, i)
}

// the seed: once, 15 minutes after the first start, and the event is in the catalog
const cron = JSON.parse(readFileSync(join(ROOT, 'OWN-SERVICE-PROPS', 'CRON.json'), 'utf8'))
const seed = cron.seed.schedules.find((s) => s.event === 'starter-page-letter')
check('seeded once at +15 minutes', seed?.afterHours === 0.25 && seed.enabled === true && !('repeat' in seed), seed)
check('the event is in the catalog', cron.events.some((e) => e.id === 'starter-page-letter'))
check('the runner knows the event', /"starter-page-letter": starterPageLetter/.test(readFileSync(join(ROOT, 'lib', 'cron', 'runner.ts'), 'utf8')))

if (failed) { console.log(`starter-letter: ${failed} FAILED`); process.exit(1) }
console.log('===STARTER_LETTER_TEST_OK===')
