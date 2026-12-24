// Samples of the door tg-menu (`npm run test:tg-menu`): exit code 1 on any miss.
import { readFileSync } from 'node:fs'
import { handle } from './tg-menu.mjs'

let failures = 0
const check = (label, ok, got) => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : `\n     got  ${JSON.stringify(got).slice(0, 300)}`}`) }

const menu = JSON.parse(readFileSync(new URL('../../[lang]/(protectedLayer)/tg/_data/menu.json', import.meta.url), 'utf8'))
const real = await handle({ lang: 'ru' }, menu)
check('the real menu: one mode «work», the base /tg (821: the A2A screens wait for the network)', real.status === 200 && real.body.base === '/tg' && real.body.modes.map((m) => m.id).join() === 'work', real)
const items = real.body.modes[0].groups.flatMap((g) => g.items)
// 910-7: the folding group «Ваш сайт • Приложение» (Открыть сайт, Строительство) after Главная; 917: Geo after Cron;
// 987-0 (Roma, Telegram 2580): the group «Сегодня» — План, Дела, Геохрон — right after Главная
check('951 (Roma 608), 987-0 (2580): Главная, План, Дела, Геохрон, Ваш сайт • Приложение, Проекты, Cron, Geo, Telegram-боты, Пользователи, Настройки, Как начать — in this order, no «Элемент»', items.map((i) => i.slug).join() === ',plan,deeds,geochron,build,projects,cron,geo,bots,users,settings,start', items.map((i) => i.slug))
check('848: every item says what it is for — stats, schedule ×3 (987-0), build, chat, schedule, schedule, control, nav, control, help', items.map((i) => i.kind).join() === 'stats,schedule,schedule,schedule,build,chat,schedule,schedule,control,nav,control,help', items.map((i) => i.kind))
// 950-4: an item's `rows` reach the core as they are (the core reads slug, title and children; the screens it opens are the item's)
check('950-4, 951: «Ваш сайт • Приложение» lists its screens in rows, «Настройки» lists «Почта», «Ключи», «Карты» and the three kinds of apps', items.find((i) => i.slug === 'build')?.rows?.join() === 'quiz,study,domain,github,deploy' && items.find((i) => i.slug === 'settings')?.rows?.join() === 'mail,keys,maps,apps-telegram,apps-android,apps-ios', items.map((i) => [i.slug, i.rows]))
const projects = items.find((i) => i.slug === 'projects')
check('821, 993-16: «Проекты» opens into its five sections (Telegram 425, 3548)', projects?.children?.map((c) => c.slug).join() === 'projects/business,projects/audience,projects/knowledge,projects/life,projects/elements', projects)
check('821: `common` stays in the shape the core reads — empty', Array.isArray(real.body.common) && real.body.common.length === 0, real.body.common)
const withKid = structuredClone(menu); withKid.modes[0].groups.flatMap((g) => g.items).find((i) => i.slug === 'projects').children.push({ slug: 'projects/my-own', title: { en: 'My own', ru: 'Своё' } })
check('a child the agent adds passes', (await handle({}, withKid)).status === 200)
const bad = structuredClone(menu); bad.modes[0].groups[0].items[0].slug = '../admin'
check('refused: a slug that climbs out', (await handle({}, bad)).body.error === 'bad_item')
check('refused: no menu at all', (await handle({}, null)).body.error === 'no_menu')

if (failures) { console.error(`===TEST_TG_MENU_FAILED=== ${failures}`); process.exit(1) }
console.log('===TEST_TG_MENU_OK===')
