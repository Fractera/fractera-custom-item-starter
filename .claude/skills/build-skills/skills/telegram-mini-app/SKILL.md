---
name: telegram-mini-app
description: >
  Builder skill. This element's Telegram Mini App, the branch `/<lang>/tg` for its admin: home, «Ваш сайт • Приложение» with
  «Строительство» (quiz, studies, design, GitHub), Projects (data only), Cron, Element, Settings. Load it when the person asks for «мини-приложение»,
  «экран в боте», «дашборд на телефоне», names a project («мой Instagram»), asks where its work goes, and before adding
  anything under `app/[lang]/(protectedLayer)/tg/`.
---

# telegram-mini-app

**Process: build** — this skill changes the element as a thing: code, commit, rebuild; confirm with the three lines of `.claude/modes/build.md` («Confirm the request first»).

Node step 778. The owner of the node, 2026-11-17:
- «нужно внести маршрут в котором будет храниться Telegram мини app для этого элемента»;
- «этот маршрут точно должен быть защищен … той самой ролью»;
- «только он и архитектор всего проекта могут видеть приватные маршруты».

## 0. The purpose — one person's remote (node step 848; the owner of the node, 2026-11-23)

- **What it is for, and only this:** navigation to the project's pages · a jump from a section to the chat on its topic · short
  statistics and results · the tasks on a schedule · search (this element and the node's elements). It grows by sections, categories and items, by analytics, and by build-control forms (a key, the model, switches).
- **Never** a copy of a page, its mobile version or an app's function: the person acts on the real page of the project, by their role
  — a `nav` item leads there. A card that shows a number is fine; a screen that lets the person do the page's work is not.
- **One Mini App — one person.** Two people of one app (Marina and her assistant) are two remotes by their roles; anything that runs
  Claude for the second person runs on their own Claude subscription only (Anthropic's terms) — ask your person and the core, never
  share one account.

- **A matter's field is not yours** (968-B3; the owner of the node, Telegram 1121, 1265): what your person writes, sends or dictates in a
  matter's screen — and that matter's clock — goes to the matter's OWN executor (a headless run with that matter's conversation,
  `lib/matters/dispatch.mjs`), which answers in the same talk and in Telegram. You never answer it, repeat it or do it twice; asked in
  Telegram about that matter, read its talk first: `npm run chat -- load --chat <matter id> --limit 30`.

## 1. What it is, and what it is not

- **The element's face inside Telegram, for its administrator.** The bot's menu button opens `https://<this element's address>/tg`;
  the node sets that button when the bot admits a person and the element has an address on the node's own domain
  (`npm run tg-app -- menu <id>` in the core sets it again).
- **Not a mobile version of the site and not a bot command.** A short «do / show» stays a command of the bot; cards, lists, a
  dashboard, a form of several fields — here.
- **Not for visitors.** The branch is locked by the admin category (`lib/roles.ts` → `PROTECTED_GROUP_ROLES.admin`): the architect and
  this element's own admin (`OWN_ADMIN_ROLE`, one of `elementAdmin001…elementAdmin980`, given by the node from its registry). A Mini App
  for the element's customers is another decision — ask your person, never widen this branch.

## 2. The lock — three layers, already built

| Layer | Where | What it does |
|---|---|---|
| the edge | `proxy.ts`, «ворота страниц управления элементом» | a guest → the sign-in form and back; signed in without the role → the home page with a notice; the page's HTML never leaves |
| the sign | `tg/layout.tsx` (`AccessGate`) | tells a person why they were not let in |
| the door | every `/api/*` the Mini App calls | `requireRoles(req, PROTECTED_GROUP_ROLES.admin)` on its first line — the only lock that decides |

🔒 Data about people or money (accounts, orders, payments) comes only through such a door. Never put data into the page's static
words (`en.json`, `ru.json`), never trust what the browser sends about who it is (Telegram's `initDataUnsafe` included).
821: the facts of this element's own folder — the projects' numbers, the calendar, the settings' summaries — are drawn by the screen's
widget on the server (cached 5 minutes): on the own domain the edge lock keeps the page's HTML from anyone without the role; on a
temporary address the panel is read-only to anyone with the link — the owner's conscious trade-off (`lib/auth/temporary-address.ts`).
Nothing in them is another person's data. What the core knows (the agent) comes through the branch's own doors (below).

Inside Telegram the person signs in once with the node's sign-in form, the same as on the computer.

## 3. Building a screen

- A screen is a page of the branch: a data folder `tg/_pages/<slug>/` (`meta.json`, `en.json`, `ru.json`) read by `tg/[...slug]`
  — never a new `page.tsx` (skill `use-page-tree`). The branch root (`tg/_data/`) is the start screen.
- Working parts — cards, lists, a form — are widgets in `tg/_widgets/{static|dynamic}/<name>/` with their door inside the branch
  (skill `build-widget`), built from `components/ui` (skill `use-shadcn`); `parts_find` first.
- The look is this element's own: its design tokens, the day theme only (core step 1004). The site's header, footer and menus are hidden by
  `data-tg-app` (the layout); Telegram's own header takes the element's background (`components/tg/tg-bridge.client.tsx`).
- A phone first: 390 px, one column, one hand, a 44 px hit area, every state in words (loading, empty, error).
- Alive in a second: how a screen asks, links and keeps its place — `tg/README.md`, «Alive in a second»; `check-weight` holds its weight.
- **Under a moving finger no node is put in or taken out** (core step 1006-4, measured 2026-12-23): each one makes the browser recount the
  styles of the whole screen (`:root:has([data-tg-app])`) — 23 ms a frame, 70 on a slow phone; after it 1 and 3. What scrolls or runs keeps
  its nodes: a row that leaves becomes the next one (`board.client.tsx`, `slot`), a mark comes and goes by a class. A long list — ten rows a
  page and skeleton rows under them, never a lone wheel (Roma, Telegram 3973).
- **A day is a matter** (the owner of the node, 2026-12-24, Telegram 4283, 4285: «день это дело»): one chat, events, artifacts. «План» is the
  chat of that day. Every matter has three sides, always there: the chat; the artifact — the paper sheet where all of it is gathered and ticked, with
  its PDF; the map, a screen of its own. A matter's card stands on ONE day, counted by `lib/engine/day-of.mjs` and never copied: no event agreed —
  today, with «Предварительный план» in bold; then the day of the nearest event (4293). Until these screens are built (core step 1011-11) «План»
  opens the scale of hours, as below.
- **The day has three screens and one door** (core step 1006; Roma, 2026-12-23, Telegram 3955): «План» — the matter under the needle with
  its talk, artifact and road, «Дела» — everything that runs beside it, «Карта дня» (`tg/geochron`) — where to be and when to set off. All
  three and the home's tiles read `GET tg/api/day` (the calendar and the matters, no model). The roads are Geochron's count
  (`lib/day/ways.mjs`): points and hours go to it, never a title, a place's name or an id; without it, a map or a home the screen says which
  one is missing and keeps the order. Never a second screen of a day: «когда выезжать» → the words and the button of this one.
  An hour is asked of the same engine the moment anybody sets it, and code says when to leave or asks with the hours that fit (window
  `tg/day/<id>`, core step 1009); the reminder of a matter with a road comes at the minute to set off. What would make a day lighter — one trip
  for three, a thing for a queue — is one card above the map of «Карта дня» («Принять», «Не надо», the way back) and one line of the chat,
  its button `tg/geochron?day=YYYY-MM-DD`. All of it — `lib/day/README.md`.
- **Big waits, small is done** (core step 1016; the owner of the node, 2026-12-26, Telegram 4778: «огромные карточки мешают … Маленькие карточки не мешают
  работе это хорошо значит я с ними уже что-то сделал», 4779: «везде лента должна быть аккуратная чистая тонкая»). A big card in a feed means «your person is needed here». The moment
  they dealt with it — a key, words, the voice, whatever it was: closed, moved, put in the plan, answered — one thin card stands in its place: a small picture on the left, the name in
  one line, «Вы отметили это 25 дек, 11:45:22» under it. It holds in EVERY feed: the bot's chat, a matter, a day, the mail. One maker — `lib/chat/small-card.mjs`, the chat tool draws it
  (`small`), in the bot `lib/projects/small-in-bot.mjs`. 🔒 The deed settles a question, never the key alone: the engine marks it with the very fact that closed the matter
  (`settleChat`), so no road forgets it. A new feed or a new card takes this maker; never a second small card, never a big one left behind an answer.
- **The clock comes first** (core step 1036-4; the owner of the node, 2026-12-29, Telegram 5894, 5896: «начинаться он должен с того что показывает текущее серверное время … а у вас?»).
  Above «Сегодня» stands the hour of the SERVER with its seconds running and one question, «Совпадает с вашим?», until your person has said whose hour it is; for that day one thin line says so, then
  nothing stands there. Until then no hour of theirs is kept (`npm run calendar` refuses it), and the words that named one wait: the question goes where they were said (`lib/clock-ask.mjs`). It is the tool `_tools/tool-person-clock` with its door
  `tg/api/clock`; `tg/README.md`, «The clock». At the foot of «Настройки» the same clock stands for good: «Изменить» is where they move (1036-5).
  They were seen where another clock goes — it comes back above «Сегодня» on an orange edge, «Вчера вы были в часовом поясе Мадрид, сегодня вы в часовом поясе Лондон», with «Остаюсь по Мадриду» under its keys, and the bot's chat
  asks the same (1036-6): their phone is laid beside the clock at every opening by `<PageClock>` of the layout, so a new branch of theirs prints it and does nothing more. An entry of the calendar in a list of yours says by whose clock its
  hour lives: `mark={marker(lang)(entry)}` of the row (`tg/_libs/mark.ts`). 🔒 A screen of yours counts no zone and never reads the hour of the device: the server says the moment and the wall it stands on.
- **No new button on the home, ever** (the owner of the node, 2026-12-26, Telegram 4761: «Сегодня почта завтра Messenger послезавтра что ещё домашний пылесос. У нас уже очень много видео
  создано в интерфейсе там три кнопки»). A new thing of the person's day is a row of «Дела»; what waits for them is one card «Ждут вас» under the three buttons.
  That card (core step 1015) counts what they were asked about their matters and did not answer and the letters somebody waits for, and opens the feed
  `/tg/waits`; both read `GET tg/api/waits` (no model). Something new that waits for a decision joins it in `lib/waits/`, never a card of its own beside it;
  a row leads to the place where it is decided, and decided there it is gone from the feed.
- A screen is seen before it is shown: `npm run eyes -- <the address>/tg/<slug> --width 390 --telegram` (skill
  `use-eyes`); on localhost of the node's machine you pass every lock — check it as the admin role sees it. A NEW or changed screen goes to your person as
  that screenshot BEFORE any deploy, and is built only after their yes (the owner of the node, 2026-12-08, Telegram 4537: «нельзя мне
  сначала показать скриншот»; a screen checked only at 1440 px ran over itself on his phone).
- A row is `TgRow`: a coloured tile by its icon, the name, a short state on the right, the chevron — the whole row is the act. Never a
  button inside a row, never a description line under it (Telegram 4537: «Зачем нужна кнопка ввести если вместо этого ты можешь сделать
  стрелочку вправо»). One blue primary button per screen (`h-12 w-full rounded-xl`), a secondary one light grey, one muted line under them.
- Telegram's «Назад» works on every screen: `/tg` has its bridge; a page outside `/tg` opened inside Telegram is held by
  `app/[lang]/_components/tg-back-anywhere.client.tsx` (core step 928) — never navigate to a page of your own that removes it.

## 3a. The menu — one file, two windows (node steps 789, 790, 821)

- The drawer of the Mini App (☰, beside the large title of every screen — `tg/_components/tg-head.client.tsx`) and the core's «Working
  process» of this element draw ONE menu: `tg/_data/menu.json`. The core reads it through the door `GET /api/tg-menu`; Telegram through
  `tg/_libs/tg-menu.ts`. Never a second menu, never a screen built for the core apart.
- One mode; home = drawer 1:1 (core step 951; the owner of the node, Telegram 580–608, the mocks approved in 608): «Главная» ·
  **«Ваш сайт • Приложение»** — ONE item (`build`, group `id: site`): its screen holds «Открыть сайт», then «Строительство» (quiz,
  reverse engineering, design, site settings — CONFIG, GitHub, deploy) · «Проекты» (its five sections, `add` «Все направления») · «Cron»
  · «Geo» · «Telegram-боты» (folding, the agent's bot, screen `bots`) · «Пользователи» (`nav` → `/admin/users`) · «Настройки» (instruction,
  owner, project, skills, subscriptions, MCP, keys; groups «Приложения» and «Гаджеты») · «Как начать». No «Элемент». The element's apps
  are many per kind — Telegram, Android, iOS (screens `apps-<kind>`: the list and «Добавить» → the window «Скоро»): a kind with no app
  lives in «Настройки», with its first app it moves to home and the drawer under the site (`lib/tg-apps.mjs` `placeOf`), each app a row →
  «Открыть» + its own «Строительство». Gadgets (очки, наушники, телефон) only open the window «Скоро» (`?soon=<id>`, `tg-soon.client.tsx`,
  the owner's words in `tg-soon.i18n.ts`). `common` stays empty in the shape the core reads. The A2A screens return when the network lives.
- **Every item says what it is for** — `kind`: `nav` (a link to a real page of this element: `href` like `/admin/orders`, optional
  `roles`), `chat` (sections leading to the chat on their topic — «Проекты»), `stats`, `schedule`, `search`, `control`, `help`, `build`
  (the building of the site or app — only inside «Ваш сайт • Приложение»). The drawer opens a `nav` item's page as it is; everything
  else is a screen of `/tg`. `npm run check:tg-menu` names an item without a kind, a link to no page, an `href` on a non-`nav` item, a
  screen folder outside the menu, a `build` item outside the group `site` and a child of «Проекты» that is not `projects/<section>` —
  a warning on this tag, a failure from the next one; its samples — `npm run test:check-tg-menu`.
- **«Проекты» work only with data** (the owner, Telegram 3488: «не имеют ничего общего со строителями процессами»): the person's matters,
  grouped and sorted, with the chat on each. Building — the quiz, studies, the repository, the deploy — lives only in «Строительство».
- **The pages a `nav` item may lead to** are the list of the door `GET /api/pages` (`npm run test:pages`; the core's `npm run pages`
  reads the same door): every address with its access — guest, or the roles of its lock (`lib/page-lock.mjs`).
- **The name at the top** is the element's (`tg/_libs/element-name.ts`): the site name the person gave → the name the core gave the
  element → the passport's name → the site name as it stands.
- Proofs of a menu change: `npm run test:tg-menu`, `npm run check:tg-menu` and eyes of the drawer open at 390 px.

## 3b. Projects — where the person's work lives (node steps 821, 824)

- **The tree of folders is the source** (the owner, Telegram 494): `tg/_projects/<section>/<group>/`. Every section and group folder has
  `meta.json` (order, icon, title, a group's line) and a **README.md — read it before you put anything there**: what the group holds,
  «not here → the neighbour», how work joins it. All 5 sections and 50 groups are visible from the first day, empty but ready (the
  owner: «сама архитектура вдохновит его»). Addresses: `/tg/projects/<section>`, `/tg/projects/<group>`, `/tg/projects/<group>/<item>`.
- **Sections and groups are static**: `npm run tg:projects` compiles them into `tg/_data/projects.json` and the «Projects» children of
  `menu.json` (both generated — never edit by hand); the prebuild stops a build whose files differ from the tree. A new section or
  group = a folder with `meta.json`, `README.md`, `items.json` → `npm run tg:projects` → commit → the element's build; then the Mini App
  and the core's «Рабочий процесс» show it.
- **Items are dynamic**: `items.json` of the group, read at run time. The person's own item («добавь Twitter в соцсети») = one entry —
  `slug`, `title` and `line` in every language — and **no build**: it shows within 30 s, at once after `npm run pages:refresh`.
- **The person adds items with «＋ Добавить»** on a direction's screen (core step 826): the door `tg/api/items` writes the entry with
  `added: { by: "person", at }` — `git status` shows it; commit it with your next work. There is no delete and no rename in the Mini
  App by the owner's word: a typo or «убери пункт» is your job on the person's word — edit `items.json`, commit.
- **«Справка»** at the bottom of a direction's screen shows its `neighbours` from `meta.json` (`{ what: { en, ru }, to }`, `to` — a
  section, a group or `cron`): what goes elsewhere. A new group needs them; `npm run tg:projects` names a missing or broken one.
- **A project's work is a page of the element's SITE or of «Администрирование»** — which one is yours and the person's choice (the owner,
  Telegram 434, 490). The page names its project in its `meta.json`: `"project": "<group>/<item>"` (or `"<group>"`) — the Mini App
  counts it under «страниц на сайте» and «Открыть сайт» opens it.
- **A calendar entry for a project** names it the same way in `data/cron.json`: `"project": "social/instagram"` — it counts as «активных
  в Cron», today's as «задач сегодня», and «Cron» shows its direction. An entry without `project` belongs to the element as a whole.
- **The person names a project** («мой Instagram», «тренировки») → find its group by the READMEs and work there; tell the person the
  address.
- A direction that needs its own dashboard → a folder `tg/_pages/projects/<group>/` with a widget: a real folder wins over the
  catalog's screen.
- Proofs: `npm run test:tg-projects` (the tree whole, items read at run time, counts from the site, «Администрирование» and the
  calendar — with negatives) and eyes of the screen.

## 3b-1. The tree below an item — folders and chats at any depth (node step 912-2; the owner of the node, Telegram 3614: «на любой
вкладке могла быть разные глубина … все кнопки одинаковы просто названия если эта папка, а если это файл … дата»)

- **Below an item** (Instagram) lives a tree of any depth: FOLDERS (an account, «Reels») and MATTERS — a matter is a chat, a THREAD of
  this element's database, never a separate Claude session: its card (title, state `open | waiting | done | cancelled`, the next
  event, two sentences of summary) and its events and records, newest on top — each record with a kind (`said | found | decided | sent | reply | reminder |
  done | cancelled`), a status (`planned | active | done`, Roma 3624) and folding open into `task · got · result`. Every level is ONE
  screen: three numbers on top (records · with tasks · tasks today, by the calendar), the sorts «Новые · Активные · Срочные», ten rows
  a page (3635), «＋ Добавить» for the person. Only a matter has «Перейти в чат» and «Артефакты» (3b-4). Address `/tg/projects/<group>/<item>/<id>`
  at any depth; a new node shows at once, no build. The screens ask one door: `tg/api/level`.
- **A matter's events and records are drawn by the core's tool `thread-timeline`** (912-3, taken with `flow-view` as its part — `_tools/`, never
  edited here): the status mark on a rail, the words and time (a planned event — its calendar minute or «пока без даты»), one short
  line (on the clock — «напоминание из Cron придёт в Telegram»; in progress — `got`; done — `result`), a fold with task · got ·
  result; an event's branch below it, a branch deeper than one level as a diagram on «Схема». So write them the way they read: `text` —
  what happened or will, in the person's words; `got` / `result` — their first sentence is the short line; a branch of an event — `--parent`.
- **One command, the only writer** — never SQL by hand: `npm run projects -- find "<their words>"` (which matter they mean: the graph's
  meaning and the words together, no model; up to three cards with their path) · `show <group>/<item> [--in <folder id>]` (a level and
  its numbers) · `brief <id>` · `pull <id>` · `folder <group>/<item> "<name>" [--in <folder id>]` · `add <group>/<item> "<title>" --text
  "<what they said>" [--in <folder id>] [--with "<name>"]` · `item <group> "<title>"` (a new item first, when none fits) · `record <id>
  <kind> "<words>" [--got …] [--result …]` (history) · `event <id> "<words>" [--at …] [--place …] [--minutes …] [--parent <event id>]` (the plan) ·
  `mark <event id> <status> [--got …] [--result …]` · `state` · `next <id> "<event>" [--at …] | --clear` · `summary` · `due` ·
  `overview [--json]` (993-13: the whole tree in one call — every item's matters by state, the live ones with their ids; «что у меня в
  работе», «сколько дел» — this, never `show` level by level).
- **When:** a matter that lives in time (a purchase, a deal, a series of posts, a search) → the line `⟦threads · …⟧` first (3b-3), no
  line → `find`: one clearly → go on from its `brief`; two close → one question with both titles, never a guess; none → `add` at the
  place that fits (a folder of the person's own words — an account, «Reels»; `find` prints «places that fit») and tell the person the
  address. During the work, for each
  meaningful thing: `record` what happened, `event` what is ahead (with `--at`, or waiting for its hour), never per click; one under way — `mark … active`;
  when it is done — `mark <event id> done --result "…"`. At the end of a turn that moved the matter — `summary` and, if it changed, `state`.
- **Time is the calendar's — and its minute moves the matter** (Roma 3602: «крон первичным а про активность вторично»; 3570; 912-5). A
  time goes with the event itself: `next <id> "<event>" --at "YYYY-MM-DD HH:MM" [--place "<where>"] [--minutes <n>] [--what <kind>]` (the matter's nearest event; a new one replaces the unfired
  one) or `event <id> "<words>" --at …` (one more event of the matter on its own clock); `--say "<words>"` — what the
  person reads, in their language; `--work` — you wake for it instead, with the matter's brief. The entry names the matter and the event, they
  hold only its id — never `npm run calendar -- add` for a matter (the calendar refuses to change a bound entry). At its minute — the
  reminders of one minute as ONE message (914): your bot with a button per matter, the main chat with each matter's full link; the
  timeline gets «Напоминание» beside the event, the event goes «в процессе». A matter done or cancelled, an event done — its entries go off
  and never fire. «Что просрочено», «что было вчера / что сегодня / завтра» → `due overdue|yesterday|today|tomorrow` (no model) → the
  answer with a button per matter (`reply --open`, 3b-3).
- **A matter that is not closed always holds a time — code keeps it** (914; Roma 3744, 3748): `add` puts its first check on the
  calendar (tomorrow at 10:00, `check` in the entry), the time the person names replaces it (`next … --at`), the element's minute
  re-arms a check that brought nothing new after 1, 3, 7, 30 days (then every 30) and gives a matter whose entry was lost — removed, the
  computer asleep — its check (hourly, and right after a matter's minute). Silent only: done, cancelled, or quiet — «не напоминай про …»
  → `quiet <id>` (waiting with no next entry; `next … --at` or `state <id> open` brings the checks back). Say the time in your
  answer — skill `proactivity`.
- **The graph mirror is functions' work in the same run:** this element's own space `projects` gets every folder and matter (the card)
  and each record once; the graph silent → the write stays (`===PROJECTS_MIRROR_OWED===`) and the next run catches up; a write of the
  Mini App's door is mirrored after its answer. The tree is the person's data — the database, never git. Proofs: `npm run test:projects`;
  a live `find` with a paraphrase and with a phrase from nowhere (nothing).

## 3b-2. Focus — the section your person came from, parking, memory (node step 825)

- **`⟦came from the section: …⟧`** before a message (the hook `came-from`, fresh 30 minutes after «Перейти в чат»): the words are about
  that project. Pressed inside a chat of the tree (912-3), the line carries the chat's brief as it stood at the press — and the event
  they pressed, first: go on from it with no question; `npm run projects -- brief <id>` is the fresh state. **An event is a fork point**
  (the owner, Telegram 3570 → 3651: «из этой страницы пользователь переходит в чат и говорит … напиши им и узнай … основная ветка уходит
  в дополнительные направления»): pressed on an event, their words continue THAT event — what the talk creates is its branch (`event
  <matter> "…" --parent <event>`: «письмо компании А», «Telegram компании Б»), each waiting one with its
  own `--at`, its answer back into the same branch — the person forwards or retells it to your bot: `record <matter> reply
  "<who>: <their words>" --parent <event> --with "<who>"` (912-6: your bot never reads the person's own chats with others; Roma 3717
  turned Telegram Business down). A channel that would bring answers or act by itself — a business chat, WhatsApp, a shop's order,
  a payment, a mailbox — is a native element's capability, born only when the person needs it: `npm run need`, never built into you
  (Roma 3720: «каждый кусок этой схемы будет доступен только в том случае если он будет решен при помощи своего нативного элемента»);
  till then the default tools carry it. So a matter grows depth, and «Схема» draws it. Read its group's `README.md`, then its pages (`project` in meta.json) and your memory of it:
  `npm run memory -- recall "<their words>" --project <group>/<item>` — your own space of the node's memory plus the tagged pages.
- **«Продолжим то, что начали в прошлый раз»** → recall with the project first, never ask the person to repeat. «Посмотри, что мы делали
  несколько недель назад» → the same recall plus `git log --since` on the tagged pages; then build the new work from both.
- **After work** that the person will want back — a post, a decision, a plan — keep one line: `npm run memory -- remember "<what and
  why>" --project <group>/<item>`. A memory without the project is found only by luck.
- **A switch mid-task** (a new section's line while a task is open) → park the open task in one line of `development-docs/current-step.md`
  («parked: <task>, next: <step>») — in the working process, a `remember` with its project — and take the new one. Back to the first
  section → read the parked line and go on.
- **Clearing your context** — only when the previous task is closed and its state written; never to switch topic: a parked task lives
  only in writing. The clear itself is the core's (`clear` is the main agent's command): write your state («prepare to reset» of the
  node's commands), then `npm run tell-core -- "clear my context: <the task closed, what is next>"`.
- **The memory sleeps** by default: `===MEMORY_ASLEEP===` → `npm run tell-core` with the line it prints; go on from the pages meanwhile.

## 3b-3. Threads — the matter a vague phrase means (node step 912-4; the owner of the node, Telegram 3577: «Как ты определишь о чем он
говорит о написании поста о свершении сделки?»; 3630: «чат предложит одну или несколько кнопок … перейти на соответствующую вкладку»)

- **`⟦threads · …⟧`** before a message — the core's hook, no model, ≈ 0.1 s; never when they came from a matter's chat (`came-from` names
  it): your matters whose cards are near their words, by meaning, by shared words or both (the line says which). **One clearly nearer** →
  go on from `npm run projects -- brief <id>` without asking which (a match by words alone that does not fit their words — drop it).
  **Close, ask which** → ONE question naming them, never a guess. **No line** and they speak of something earlier («продолжим», «на чём
  остановились») → `find` before a new `add`; nothing → a new matter at the place that fits, a question only when the place is unclear.
- **The live matters come first** (993-13; the owner of the node, Telegram 3519: «сузить поиск … вокруг актуальных задач»): the line
  and `find` read each matter's state — an open or waiting one always before a closed one; a done or cancelled matter is named only when
  their words point at it (clearly nearer, or a word only it holds — «прошлой весной»), marked `· done` / `· cancelled`. Say it is
  closed and answer from its `brief`; it opens again only on their word (`npm run projects -- state <id> open`).
- **In Telegram the answer carries buttons into this Mini App:** `npm run projects -- reply "<your answer or the question>" --chat
  <chat_id> --open <id> [--open <id> …] [--gist "<one paragraph>"]` — an answer about ONE matter arrives as its card (971, Roma
  1348–1391: its place, «Создан · шагов», your model, the quote with your `--gist` — ONE paragraph of the answer's gist, ≤ 90 characters,
  your person's language, always given — its snippet, «В Проекты» · «В артефакты»; the full answer stays in the matter's talk,
  `lib/projects/README.md`); otherwise your own bot sends your words with a button per matter (a folder opens its level, `group/item`
  the item where «＋ Добавить» starts one; one clearly → one, close → two or three, none → the place that fits). That message IS your
  answer of the turn — no `reply` tool after it (the node keeps a turn's last reply only). `===PROJECTS_FAIL===` (no bot, an id the bot
  never admitted, no HTTPS address) → the `reply` tool in plain words. In the terminal — plain words.
- **A new matter is the PLANNER's** (core step 1011-6; Roma, 2026-12-24, Telegram 4105, 4177; skill `proactivity` §3): `npm run projects -- plan`
  bears it by the first thought (`lib/engine/README.md`), its questions open the window `/tg/ask/<question>` (the door `tg/api/ask`).
- **The start window of step 972 stays for the proposals that stand in the chat already** and for the core's `npm run hq` (Roma, Telegram
  1437, 1446, 1456, 1474–1480): `npm run projects -- propose <group>/<item> "<title>" --text "<the trouble in one sentence>" --choice "<what I do
  without you · what I need from you, ≤ 2 lines, their language>" --recommend work|later|talk` keeps a DRAFT (`lib/projects/choices.mjs`,
  nothing in Projects), and `reply … --open <the proposal's id>` gives its button «<emoji> <title> — уточнить» into the Mini App's
  one-message start window (`/tg/choice/<id>`, the door `tg/api/choice`, the press `lib/projects/choice-press.mjs`): «В работу» bears
  the matter (its 10:00 check, `lib/projects/birth.mjs`) and wakes its executor (`runMatter`, why `step`) with your retelling as its
  plan; «Позже» bears it with its start on the clock in work mode; «Обсудить» bears it, keeps «Хочу сначала обсудить…» as their words in
  its talk and wakes the executor on them (why `words`); «Удалить» drops the proposal — no matter, the decision kept in your talk
  `general`. A press stays: the born matter's `decided` record («Выбрано: …» — read it in `brief`), the proposal's outcome (`npm run projects
  -- drafts`; `propose` prints the decided ones — a dropped one is never offered again unless they ask; `reply --open` refuses it).
  Several matters in one phrase → one reply, a proposal each, at most three; a list of errands is one line, no button.
- **Cards are found because the mirror writes them:** every run of `projects` and every write of the Mini App's door puts each changed
  matter's card into your vector collection `threads` — the title with its place, the first words, the newest record, the gist, the nearest
  event. Titles and summaries in the person's words: «Задача 1» is found by nobody.

## 3b-4. Artifacts — a matter's result at its own address (node step 912-7; the owner of the node, Telegram 3614: «Нажатие на артефакт
покажет результат … во всех остальных случаях будет показан просто диалог»; 3569: «артефакты имеющие каждый свой адрес в сети»)

- **You OFFER it — the person never has to ask** (core step 968-G1a-1; the owner of the node, Telegram 1288: «мне пришлось требовать
  артефакт это неправильно модель должна и изначально … рекомендовать создать Artifact в котором будет концентрироваться технический
  результат взаимодействия»). What you give is a RESULT they will come back to — a plan, a list, a comparison, a text to send, a drawing —
  and it is no artifact yet: one line of your own in that same answer («сделать из этого артефакт — страницу, которую можно открыть и
  отправить?»). «Yes» → make it at once. Small talk, a short fact, an event marked done — no offer.
- **Its own page on your site: `/<lang>/artifacts/<id>`** (`app/[lang]/(publicLayer)/artifacts/README.md` says it whole). It is born
  PRIVATE — that page then shows a stranger not one word. 🛑 **Public is the person's press** «Сделать публичным» on the artifact's
  screen in the Mini App; no command does it and you never do it for them, you may name the button. Public = anyone with the link AND the
  search engines. A public one is rewritten only on the person's word: everybody reads the new text at once.
- **Title and `--description` are for a stranger** (Telegram 1295: «который хочется открыть у которого из названия понятно про что это»):
  they are the card of the link in a messenger and the line in a search answer. «Как починить фасад ящика комода за вечер» + «Схема на
  четырёх уголках, список покупок и порядок работы» — never «Схема», «План v2» or a name only you two know. The first picture of the body
  is the card's picture: put the telling one first.
- **An artifact is the RESULT of an action**, kept and drawn: a comparison of three workshops with their photos, a letter's draft, a plan
  — what a chat would answer once and lose in the feed. It is DATA: a row of `tg_artifacts` (its matter, the tool that draws it, a
  title, a body); its screen in the Mini App — `/tg/projects/<group>/<item>/<matter>/<artifact>`: «Артефакт», back to the chat, open · copy ·
  make public. «Артефакты» on the matter: none → the dialog stays (and says so); one
  → its page; several → their list. Make one when the person will come back to the result; a passing answer stays an answer.
- **The kit's kind is Markdown with pictures** — the core's tool `artifact-markdown`: headings, lists, task boxes, tables, quotes,
  links, plain code listings, pictures. `npm run projects -- artifact <matter id> "<title>" --description "<≤160 characters>" --body "<the Markdown>"` (default kind; a long
  body or one with pictures — `--body-file <a .md file>`, its relative paths read from its folder; `--lang <code>` — the language of its words when it is not your person's, left out it is read
  from the letters); a picture written `![words](<a file path>)` (a photo the person sent: `download_attachment`, then its path) goes into your storage and
  becomes `media:<id>`; another site's picture is refused — save it as a file first, where that site's rules allow. A new body of the
  same artifact: `artifact-show <id>` → edit → `artifact … --id <id>` (its address stays; pictures it no longer holds are deleted).
  `artifacts <matter id>` lists them, `artifact-drop <id>` removes one. Then the person gets it: `reply "<one line>" --chat <chat_id>
  --open <artifact id>` — the button opens the artifact itself. No build: data shows at once. The kit's `artifact-design` (a project's
  design, core step 950) is born only by `npm run prototype -- done` for a member of the matter's design set — never by `artifact` by
  hand (skill `use-design`).
- **A kind you do not have is a TOOL, never a new body** (the owner of the node, Telegram 3661: «где нужен артефакт который будет
  показывать например подсветку кода например Java скрипт с комментариями … надо объяснить пользователю что этот шаг потребует
  сборке»). The command refuses an unknown `--tool` and says the road: 1) `parts_find` — a highlighter, a chart, a map may be ready
  (the core's `code-view`, Shiki, highlights code: `npm run tool:take -- code-view`, never a second highlighter); 2) `npm run tool:new --
  <name> "<what it draws>" --artifact --part <the taken tool> --new-anyway` — your own kind `tool-<name>`: its card says `artifact`, its
  entry takes the props every artifact tool takes (`lib/artifacts/types.ts`), the body is in its own format (code, JSON, CSV); 3) its view
  built — and BEFORE the build, say to the person in one line that this new kind is a build («Ухожу на сборку, 10–20 минут — можно?»)
  and wait for their explicit yes; 4) after the build `artifact … --tool tool-<name>`. An artifact of a kind you already have never needs
  a build — say that too, when they ask for another one.
- **No conflict with the kit, ever:** the names `artifact-…` belong to the kit's kinds (from the core) — `tool:new` refuses them; to
  change the kit's Markdown look, `npm run tool:own -- tool-artifact-markdown --as tool-<name>` (a kind of yours; the kit's stays for its
  artifacts). The registry the screen draws by is generated from the cards (`lib/artifacts/kinds.generated.ts`, never committed), so a
  template release and your own kinds never touch the same file. Pictures of a private artifact are the person's data: only the Mini App's
  locked door shows them (`tg/api/artifact`), the open media route refuses them; a public one's go out there without what a camera wrote
  into them (the place, the device). A kind of yours is drawn on the server too — its text in the page's HTML — when its card says
  `"ssr": true` and its view touches no `window` while it draws. Proofs: `npm run test:artifacts`; the page seen with
  `npm run eyes -- <its address> --telegram`.

## 3b-5. A matter's chat and its branches (node step 968; the owner of the node, Telegram 1121, 1149, 1151: «чат дела — его единственный источник правды»)

A matter's screen IS its chat: the talk kept in your chat store (`lib/chat/store.mjs`) on top, ten at a time; the events fold under
«Шаги» until they move into the chat too. When a matter talks to several outside people or weighs several options — two masters, «завтра
за 30 $» against «через месяц за 5 $» — each is a BRANCH, at any depth, and its state is said in the chat itself:
- a party appears or an option opens → `npm run chat -- branch open --chat <matter id> --title "<Вася · мастер>" --party Вася
  [--parent <branch>] --text "<what you tell your person>"` (prints the branch id); a party's words go in with `npm run chat -- save
  --chat <matter id> --via relay --author party:<name> --branch <id> --text "<their words>"`;
- your person says a branch is over — «с Петей больше не общаемся», «дорого, не берём» — close it the same turn, the reason in THEIR words:
  `npm run chat -- branch close --chat <matter id> --branch <id> --reason "<their words>" --text "<one line for them>"`; a question about a
  branch («а что говорил Петя?») closes nothing; they want it back — `branch reopen`;
- `npm run chat -- branches --chat <matter id> [--parent <branch>]` shows a level as your person sees it (state, date, reason, the last
  line). In the Mini App they close with «Закрыть» (a reason asked in the window) and reopen with «Открыть снова» — their own messages.
Never a table, a status column or a file of your own for branches: the index `chat_branches` is rebuilt from the chat's parts.

## 3c. The core's facts and the chat (node step 821)

- **The agent card** (home) and **the bot** («Telegram-боты», `only="bot"`) — the island `tg/_components/tg-agent.client.tsx` asks
  the branch's door `GET /<lang>/tg/api/agent` (the admin category); the door asks the core `GET /api/node/my-agent` with this element's
  own key — the core answers only about this element, never the node's composition or the architect's e-mail.
- **«Перейти в чат»** posts the section the person leaves from to `POST /<lang>/tg/api/context` (`SERVICE_DATA_DIR/tg-context.json`;
  a chat of the tree adds `thread`, an event `event` — the door writes the chat's brief, `briefOf`, ≤ 600, and the bot writes «📍 Вы в
  чате «…»»), then closes the Mini App; the core's hook `came-from` adds «⟦node · came-from …⟧» before the person's next words for 30 minutes.
  Read that line: the person's words are about that section unless they name another.

## 3d. «Строительство» — the building of the site or app (node step 910-7; 931 — the owner, Telegram 4568, 4573, card 6aef9b65)

- **`/tg/build` is the head and ONE card of five rows** (widget `tg/_widgets/dynamic/widget-dynamic-tg-build/`), each a TgRow with a
  chevron and its state in one line, each opening its own screen: «Квиз» (`/tg/quiz`), «Реверс-инжиниринг» (`/tg/study`), «Дизайн»
  (`/design` — the design studio, core step 950), «GitHub» (`/tg/github`), «Развёртывание» (`/tg/deploy`). The head says the version
  being built (871) or the step (`current-step.md`). No «Перейти в чат», no tabs, no eyebrow here (4573: «какой смысл в кнопке чат …
  вообще не понимаю») — the chat lives on the screens whose topic it carries. Telegram's «Назад» from each leads to `/tg/build`: the
  item's `rows` in `menu.json` name them (950-4, `lib/tg-back.mjs`).
- **«Дизайн»** opens the design studio `/<lang>/design` — its OWN branch beside `tg/`, one implementation for the phone and the
  computer (law 848: the Mini App is a remote, never a copy of an app's function). Its line is the comparison's state from the studio's
  door. No design screen lives inside `tg/`; the studio mounts the same Telegram bridge with its own Back (skill `use-design`).
- **«Квиз»** (`/tg/quiz`) is the product quiz (skill `product-quiz`; it designs the site or app and nothing else): «Перейти в чат» with
  the first open question, then the analytics, depth and F, open questions, the tree, revisions. Its own screens keep their addresses —
  a branch `/tg/quiz/1/2`, a product version `/tg/quiz/p2`, a revision `/tg/quiz/v3`; their way back leads to `/tg/quiz`.
- **«Реверс-инжиниринг»** (`/tg/study`) — «Перейти в чат» («Какой сайт… разобрать?» while there is no study), then this element's
  `study/` (the study pass, skill `product-clone`): the site, the day, how much of REA's ledger is checked — never a record, a captured
  page or a script of someone else's product.
- **GitHub** (`/tg/github`, core step 929) — the repository, «Не отправлено», «Новое на GitHub» (a tap asks GitHub and takes what is
  new), «Последняя отправка», «Отправить в GitHub»; not connected — «Подключить GitHub» (the node makes a private repository). **«Развёртывание»**
  (`/tg/deploy`) — on the site, waiting, «Выкатить на сайт», earlier versions (a second tap goes back by a new commit). Both ask
  `tg/api/build`, which asks the core with your own key (`/api/node/my-build`) — the panel's own functions, never a copy of them.
- **«Домен»** (`/tg/domain`, core step 951-4) — where the site answers, a readable name instead of the id (the node moves the subdomain, the
  folder and the bot's button; refused while you work — your person writes «выключить» first), a domain already added in the node's panel
  (a dedicated server only). It asks `tg/api/domain` → the core's `/api/node/my-domain`. root has no name to change.
- A part of building is a row here, never beside «Проекты» (`check:tg-menu`).

## 4. Telegram's side

- The bridge (`components/tg/tg-bridge.client.tsx`, shared with the design studio) tells Telegram the app is ready, expands it and paints its header; 821 — Telegram's day theme
  becomes this element's tokens inside Telegram (`data-tg-theme`, `styles/globals.css`) and Telegram's own Back button walks back
  through the screens. «Перейти в чат» (`tg-to-chat.client.tsx`) closes the Mini App back to the chat. More of Telegram's controls
  (the main button, haptics) — events of core.telegram.org/api/web-events, read there before the code; posted with `tgPost`, no extra
  script.
- The purpose of this element's Mini App lives in `tg/README.md`, section «Назначение этого элемента» — written by your person or by
  you from their words. Keep it true when the screens change.
