# `/<lang>/tg` — the element's Telegram Mini App

A branch of the element's frame (node step 778). The owner, 2026-11-17: «В файловую архитектуру root и основного шаблона нужно внести
маршрут в котором будет храниться Telegram мини app для этого элемента в его папке маршру readme.md я пишу назначение».

## Назначение этого элемента

<!-- What this element's Mini App is for — written by the owner or by the element's agent, in the person's own words. Until then the
     Mini App shows its start screen. -->

## What this branch is

- **The element's face inside Telegram.** Its bot's menu button opens `https://<the element's address>/tg` (the core sets the button per
  allowed chat once the element has a bot and an address on the node's own domain). The person never types it.
- **Closed by the element's admin role.** Only the architect and this element's own admin (`lib/roles.ts` → `OWN_ADMIN_ROLE`, one of
  `elementAdmin001…elementAdmin980`, its number in the node's registry) get in. The lock stands at the edge (`proxy.ts`, «ворота страниц
  управления элементом»): a guest who types the address gets the sign-in form and comes back here, a signed-in person without the role
  goes to the home page with a notice — the page's HTML never leaves for either.
- **Inside Telegram — no sign-in form** (node step 832-6; the owner of the node, Telegram 628: «Telegram сам защищает. Убрать это всё»).
  The gate sends a visitor with no session to `/api/tg/open`: it reads Telegram's signed launch (`#tgWebAppData`), trades it at
  `POST /api/tg/session` — checked with this element's own bot token and its bot's admitted people (`lib/auth/telegram-ticket.mjs`) —
  for the HttpOnly ticket `fractera-telegram` (24 h), which `getSession` reads as this element's own admin. An ordinary browser has no
  launch data and goes on to the sign-in form, as before; a Telegram account the bot did not admit gets one line, no form.
- **No site chrome.** `data-tg-app` on the layout's wrapper hides the site's header, footer, menus, banners and badges
  (`styles/globals.css`, the rule with `[data-site-chrome]`); the element's own design tokens stay — its look is its own.
- **Telegram's own header wears the element's background.** `components/tg/tg-bridge.client.tsx` (shared with the design studio, core
  step 950-4) tells Telegram the app is ready, expands
  it and paints its header and background with the element's background colour (core.telegram.org/api/web-events:
  `web_app_ready`, `web_app_expand`, `web_app_set_header_color`, `web_app_set_background_color`).

## What is here

| Path | Role |
|---|---|
| `page.tsx` | the ROOT of the branch — `/<lang>/tg`, words in `_data/{meta,en,ru}.json` (the start screen) |
| `layout.tsx` | the sign of the lock (`AccessGate`, the admin category's roles), the chrome-less wrapper, the Telegram bridge |
| `[...slug]/page.tsx` | the ONE child route — draws every folder of `_pages/` and, with no folder, the projects catalog's own screens (`virtual`, 821) |
| `_data/` | the words of the root: `meta.json`, `en.json` (required), `ru.json`; **`menu.json` — the ONE menu of the Mini App and of the core's «Working process»** (below); **`projects.json` — the catalog of Projects: 4 sections, 46 directions** (821) |
| `_components/` | the branch's own components: `tg-place.client.tsx` (the place at every opening — 917, 918; the bridge itself is `components/tg/tg-bridge.client.tsx`), `tg-shell.client.tsx` (the left drawer), `tg-head.client.tsx` (☰ beside a screen's large title), `tg-list.tsx` (the grouped lists), `tg-to-chat.client.tsx` («Перейти в чат») |
| `_libs/` | the branch's own logic without markup: `tg-menu.ts` (the menu in one language), `projects.ts` + `projects-catalog.mjs` (the catalog and its numbers; test `npm run test:tg-projects`), `element-facts.ts` (what the element knows about itself), `words.ts` (plurals) |
| `_widgets/` | the branch's widgets: `static/widget-static-tg-{home,cron,element,settings}`, `dynamic/widget-dynamic-tg-projects` (with the catalog's screens), `dynamic/widget-dynamic-tg-day` (1006: the day on three screens — «План» `/tg/plan`, «Дела» `/tg/deeds`, «Карта дня» `/tg/geochron`; one door `tg/api/day`, the roads counted by Geochron), `dynamic/widget-dynamic-tg-build` (931: «Строительство» — four rows, each its own screen: «Квиз» `/tg/quiz`, «Реверс-инжиниринг» `/tg/study` (the studies of `study/`), GitHub, «Развёртывание»; the quiz — 852: analytics, depth and F, open questions, revisions; 871: the versions of the product, `/tg/quiz/p2`; the tree's own screens `/tg/quiz/1/2`, `/tg/quiz/v3`, their way back to `/tg/quiz`) |
| `_pages/<slug>/` | the Mini App's screens — data only, one folder per screen |

## One menu — two windows (node steps 789, 790)

The owner of the node, 2026-11-18: «очень важно понимать что мы одновременно все что делаем и строим в Telegram отображается в рабочих
процессах на левом меню». The Mini App IS this element's working process, seen from the phone; the core's «Working process» shows the
same thing on the computer.

- **The source is one file:** `_data/menu.json` — one mode; home = drawer 1:1 (core step 951, Roma 608): «Главная» · «Ваш сайт •
  Приложение» (one item, `id: site` — its screen: «Открыть сайт», then «Строительство», the ONLY place of building) · «Проекты» (data only;
  its five sections; `add` «Все направления») · «Cron» · «Geo» · «Telegram-боты» · «Пользователи» · «Настройки» (with «Приложения» —
  `apps-<kind>` while a kind has no app, `lib/tg-apps.mjs` — and «Гаджеты», the window «Скоро») · «Как начать». The A2A screens return
  when the network lives.
- **Telegram** draws it in the drawer of `/tg` (`_components/tg-shell.client.tsx`, through `_libs/tg-menu.ts`).
- **The core** draws the same tree in the left menu of this element under «Working process», asking the door `GET /api/tg-menu`
  (`app/api/tg-menu/`, the node key) — it never copies the file; a press opens the same screen `/<lang>/tg/<slug>`.
- **So:** an item is added ONCE, in `menu.json`, with its screen — and it appears in both windows. Never build a screen for the core
  separately, never keep a second menu. `common` stays empty in the shape the core reads.
- **Projects** (821): the catalog `_data/projects.json`; a project's work lives on the element's site (a page names its project in
  `meta.json`: `"project": "<group>/<item>"`), its tasks in the calendar (`data/cron.json`, the same `project`). Skill
  `telegram-mini-app`, §3b.

## The clock on the home (core step 1036-4; Roma, 29 Dec 2026, Telegram 5894, 5896; the screens agreed in 5939)

The server stands in one place and its person in another. Until they say whose hour it is, the element knows no hour of theirs: the calendar takes none and the words that named one wait.
- **What stands there**, above «Сегодня» (which day is today depends on it): the server's own hour, large, its seconds running; «Совпадает с вашим?»; «Да, совпадает» and «Изменить». The
  list under it — the clock of the thing in their hand first, then the 61 clocks of the planet from west to east. A row pressed writes nothing: the clock turns and asks again. The phone shows another
  hour than the one they said yes to — both hours stand on the keys, and the second answer is taken as it is. Confirmed — one thin line till the end of their day, then nothing.
- **Who is asked:** a person the bot admitted, or the element's own admin who came in by the site. The architect in the panel looks at another person's element and is asked nothing.
- **Where things are:** the screens — the tool `_tools/tool-person-clock`, its words `_components/tg-clock.i18n.ts`; the door `api/clock/route.ts` (the locks, who looks), `lib/clock-door.mjs` (what it
  says), `lib/clock-confirm.mjs` (what a press means, the pen of `zone.json`), `lib/zones.mjs` (the clocks of the world and their names, `npm run build:zones`).
- **An hour was named and the clock is not known** — «завтра в 14:00 катер» in the bot, or in the planner's chat: the words wait whole, and one question stands where they were said (`lib/clock-ask.mjs`): the
  server's hour, why it is asked, the key «Сверить часы» that opens this home. An element with no address of its own has no home to open: the clocks of the world stand as keys under the input line. Asked again
  under later words, the question leaves its older place. Once the clock is known it becomes «✓ Часы ваши: Владивосток, 23:25» with no key, the words are thought over anew (their «tomorrow» — from the moment
  they were said), the talk of that day goes over into the person's own day, and the agent is woken with what it could not set. The agent's hand is `npm run clock`.
- **In «Настройки» it stands for good** (core step 1036-5; the screens 5–7): the same clock, smaller, running, its city, «Изменить» with the same list under it. A clock taken says what follows before anything is
  written — how many entries repeat and will go by the new wall, how many dated ones keep the former — and the same as done after «Да, совпадает»: `lib/clock-change.mjs`, one counting for this card and for
  `npm run clock -- set`. A kept clock throws away the pages drawn by the former wall. The way back is the same key.
- **They have moved** (core step 1036-6; the screens 10–12). Two roads tell it. Their device: `PhoneArrival` of the tool, mounted by `<PageClock>` in `tg/`, `mail/`, `browser/` and `admin/`, lays what the device says now — the zone
  it names, an hour set by hand — beside what it said at its last opening here (`localStorage`, `tg-clock-device`), and only a difference is sent to the door: `POST { do: "here", phone, before }`. Their words: the node's quick router
  marks them, or the agent runs `npm run clock -- moved`. The rule is one, `moveOf` of `lib/clock-moved.mjs`: an ARRIVAL is asked about and never a zone, so a laptop at home is silent, the second trip asks again, and Madrid → Paris is
  silence. The question is one file, `clock-ask.json` beside `zone.json` (`lib/clock-asked.mjs`); while it stands the old clock goes on, and an hour they name waits (`clockSure`).
  Asked in two places at the same minute — this card, on an orange edge, and one chat with the clocks of the world as keys under the input line (`raiseMove`) — and closed in both by one answer (`settleClock`): «Да, совпадает», «Остаюсь
  по Мадриду», a clock of the list, a key in the chat (the node's code takes it, no model runs), or their words. Another person's phone and the architect in the panel ask nothing.
- **By whose clock an hour lives** is said under the entry: «оставлено по Владивостоку: 5 января, 14:00», «создано в Нью-Йорке», «по Лондону: 10:00» — `markOf` (`lib/cron/mark.mjs`), for a screen
  `marker(lang)` (`_libs/mark.ts`), drawn by `TgMark` (`components/tg/tg-mark.tsx`; a row takes it as `mark`, its hour as `hour`). Who never moved sees none: the zones they lived by before are the `trail` of
  `zone.json`. A reminder says the same when it rings. Two clocks that show one hour the year round (Madrid, Paris) are no move.
- 🔒 **The page counts no zone.** The door says the moment and how far a wall stands from Greenwich, the page adds what has run since the answer came (`askDoor` gives `came`) and prints the sum. What it says
  of the device is only what the device shows: its zone, its hour.
- **How a page says an hour** (core step 1036-5): `const clock = useClock()` (`lib/clock.client.ts`) in a component, `theClock()` (`lib/clock-window.mjs`) in a helper or an event: `clock.today()`,
  `dayAt(ms)`, `timeAt(ms)`, `hour(ms, lang)`, `say(ms, lang, how)`, `momentOf(day, "14:00")`, `spanOf(day)`. A named day (`2026-12-30`) is nobody's clock: `sayDay(day, lang, how)`, `dayOn(day, 1)`
  (`lib/clock-wall.mjs`). A phone in Tokyo and a phone in New York show one hour, their person's. `getHours()`, `toLocale…` and `Intl` with no zone are the device's: `check:two-places` refuses them;
  how long something lasts and how old an answer is — `Date.now()`, a length has no wall. A tool takes the clock from its caller (`<ThreadTimeline clock={clock} …>`).
- **Who tells a page whose hours these are:** `<PageClock>` (`components/shell/page-clock.tsx`), first in the layouts of `tg/`, `mail/`, `browser/` and `admin/`: the zone and when its wall changes, two
  years each way; the door says it anew at every opening. A new branch that speaks of the element's own person prints it too. A page of other people — a visitor of the site, a customer's account —
  does not: there the same calls show them their own hours. Set by words (`npm run clock -- set`), the clock redraws the pages as the press does (`lib/pages-redraw.mjs`).

## The branches that open from here

`browser/` (the node's browser, core step 1012-2) and `mail/` (the person's mail, 1015) are branches of their own with the Mini App's look: the home pays for them with one small island each. What they share with this branch
lives in `components/tg/`, `lib/browser/` and `lib/mail/`.

**«Ждут вас»** (core step 1015; the screens agreed in Telegram 4776): one plate of the home under the browser's and the feed `/tg/waits` behind it — the questions about the matters nobody answered
and the letters somebody waits for, from one door `tg/api/waits` (`lib/waits/`). A press leads to where it is decided: a letter, the matter's chat with the question and its keys (`?ask=<id>`), the
chat of the day the question was asked in; Telegram's Back returns to the feed.

## How the element's agent builds it

- Screens are pages of this branch (`_pages/<slug>/`) built from the element's own sections and widgets — the same frame as every
  branch; data comes only through the element's own doors under `/api/*`, each asking `requireRoles(req, PROTECTED_GROUP_ROLES.admin)`.
- Design for a phone: 390 px first, the day theme, one hand; short «do / show» stays a bot command, cards and dashboards come here.
- The node's skill `telegram-mini-app` (in the element's skills) says when a job wants a Mini App and when a command.

## The rule of the frame

This element is built on Next 16.2 and grows only inside its frame (`CLAUDE.md`, section «The frame»). A branch has its root page, its
child route and the five folders above; a new screen is a data folder, never a new `page.tsx`.

## Alive in a second (core step 1013; Roma, 25 Dec 2026, Telegram 4630, 4633)

A cold opening of the home on the stand (a Mac) behind HTTP/2, phone network: the first button 0.9 s, the last skeleton gone 1.0 s (it was 1.0 and
1.3), the first question 0.44 s (1.19), no jumps. What holds it — a new screen keeps to it:
- **It asks with its first frame.** The widget prints `earlyStart([...])` (`lib/early-door.mjs`), the island takes the answer by `askDoor` — one
  question for all who need it — and draws it in `startTransition`, never in one piece with the waking of the screen.
- **Links — `components/tg/tg-link.client`**, never `next/link`: a page loads at the touch, four at most ahead once the screen is quiet.
- **Icons of an island — by name from `tg-list.client`**; `import * as` of an icon set is refused by `tg-icons.test.mjs`.
- **Everything keeps its place**: a skeleton as high as the answer; what depends on this browser alone (`tg-intro.client.tsx`) is decided by an inline
  script before the first paint. From the press on a link until the screen is
  here its outline stands (`components/tg/tg-going.client`); never a `loading.tsx` — it shows nothing before the server answers, and a wrong address
  under it says 200 instead of 404.
- **The site's frame is not here at all**: `components/shell-kit/site-chrome.client.tsx`.
- **The weight is guarded**: `scripts/check-weight.mjs` stops a build whose screen carries more than its budget and names what it is made of.
