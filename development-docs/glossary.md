# Glossary

One place where a word means one thing, so `CLAUDE.md`, a skill and a development document cannot define it differently.
The person speaks by voice and in their own language: their word goes in the second column, verbatim in quotes.

- A word of the person, or a term of `CLAUDE.md` or a skill, that can be read two ways — open this file before acting on it.
- A term used by two or more places (two skills, a skill and `CLAUDE.md`) — it belongs here, added in the same commit that
  starts using it. A term used in one place is explained there.
- A term changes meaning — rewrite its row; the old meaning goes to `cancelled.md` with the date and why.

## The element and where it lives

| Term | The person may say | What it means |
|---|---|---|
| **element** | «элемент», «AGI ITEM», «айтем», «микросервис» | One self-contained thing in the node with its own folder, port, address, repository and agent. To the node it is a microservice that answers its neighbours and asks them for help; to a person it is a whole project — a site, an app, an agent or a service — that can be opened, developed, shared and sold. This element is one. |
| **node** | «узел», «нода» | Every element on one machine together with the core: at home or on a server. It belongs to its owner and works without Fractera. |
| **the machine's side** | «сторона сервера», «Мадрид» | What belongs to the machine the node stands on: its clock and zone, its disk, programs and processes, its Claude account. |
| **the person's side** | «сторона человека», «Владивосток» | What belongs to the person of this element: the hour and the day on their wall, their place and language, their device, browser, files and Claude account. It comes only by their own road (`CLAUDE.md`, section 2). |
| **the person's clock** | «часы», «мой часовой пояс» | The zone the person of this element confirmed: `zone.json` of its bot's folder, one for one person. Every hour here is counted by it; until it is confirmed no hour of theirs is kept, they are asked where they speak, and what waited is set right after the answer (`npm run clock`; core steps 1034, 1036). Their phone or their own words say that they are where another clock goes — they are asked once, on the home and in the chat, which of the two is theirs, and nothing is switched before they choose (1036-6). They moved — the same file keeps the zones they lived by before (`trail`), and an entry whose hour was said by another clock says so under itself: «оставлено по Владивостоку: 5 января, 14:00», «создано в Нью-Йорке». |
| **core** | «ядро» | The node's centre: the registry of elements, discovery, install, the architect's pages (the element's menu is drawn by the core). It is not an element and is not replaced. |
| **neighbour** | «сосед» | Another element of the same node. |
| **element admin layer** | «Администрирование», «слой администратора элемента» | This element's private pages for its administrator — the branches `admin`, `staff`, `finance` and the Telegram Mini App `tg` — open to the element's own admin (`OWN_ADMIN_ROLE`) and the architect. On screen it is «Администрирование»; never «the architect layer», which is the core's (node step 821, the owner's Telegram 409). |
| **live site** | «живой сайт», «Preview» | The element's running build as a visitor sees it, shown on the core's page of the element. |
| **Preview & Deploy** | «предпросмотр», «развёртывание», «Принять» | A new version built next to the running one; «Accept» switches to it, «Reject» drops it. Skill `deploy-element`. |

## Two processes — name which one before any task

| Term | The person may say | What it means |
|---|---|---|
| **build process** | «строительный процесс», «строительство» | Everything that changes the element as a thing: code, design, texts, deploy, a new ability. Your **Builder** nature (`CLAUDE.md`, «4. Process»). **What follows:** git changes — a commit, a push to GitHub, a rebuild («Preview & Deploy»); the answer is the full form — the three confirming lines, the plan, the person's «yes» (`.claude/modes/build.md`, «Confirm the request first»). In the core's menu: «Build» (with «Inside the node (i2i)») and «Product design». |
| **working process** | «рабочий процесс», «работа элемента» | What the running element does: its work skills, reminders and schedules, calls from neighbours, the jobs your person gives from Telegram. Your **Worker** nature. **What follows:** only data changes (`data/`, outside git) — no code, no commit, no push, no rebuild; the answer is one or two lines, like any Claude Code agent, no restatement and no «yes?». The test: **will git change after this?** Yes — it is the build process. Owner of the node, 2026-10-12: «автоматизация рабочего процесса не должна приводить к сборке проекта». In the core's menu: «Working process» — the Mini App and «Process». |

## Talking to others

| Term | The person may say | What it means |
|---|---|---|
| **H2A** | «эйч-ту-эй», «человек и агент» | A person and their own agent: Telegram, the core's native chat, the terminal. A file they send is saved and passed on as a link. |
| **i2i** | «ай-ту-ай», «элемент-элемент» | Elements of ONE node and the core: their agents meet over the A2A wire only to agree an API; then the work runs over that API with no model. Build process; tabs in the core's «Build → Inside the node (i2i)». |
| **a2a** | «а-два-а», «агент-агент» | Work with agents of other nodes through Lagrix — not a custom element's (node step 910, the owner of the node: «а2а процессов кастомных элементах и в руут мы должны отменить»); native elements gain it for the architect when Lagrix lives. Inside the node the same A2A wire carries i2i. |
| **f2f** | «эф-ту-эф» | Whole elements exchanged between Fractera projects — not a custom element's (node step 910). A ready element comes to this node through the core: `npm run need`, then the client «Маркетплейс». |
| **H2H** | «эйч-ту-эйч», «человек и человек» | People of different nodes through their agents — not a custom element's (node step 910). |
| **passport** | «паспорт», «описание о себе» | `OWN-SERVICE-PROPS/` — what the element tells the outside about itself; its main door. Skill `describe-element`. |
| **A2A card** | «визитка» | The standard card served at `/.well-known/agent-card.json`, built from `OWN-SERVICE-PROPS/A2A-CARD.json` plus the passport. |
| **skill (of the card)** | «навык», «способность» | One thing the element can do for others, a row of the card's `skills`. Not the same as an agent skill in `.claude/skills/`. |
| **HTTP door** | «дверь», «http-door» | A route other elements call over plain HTTP, not over A2A; in the card such a skill carries the tag `http-door`. |
| **capability card** | «карточка возможностей», «образец», formerly «витрина» | What the element does for its brothers — the skills of its A2A card (`OWN-SERVICE-PROPS/A2A-CARD.json`), by which the core finds a hand for a need. Prices for outside agents and the first-contact fee are gone with a2a (node step 910). |
| **catalog** | «каталог» | What an element can give away — sections — through find · get · contribute. On the core's page «Catalog» also lists the node's elements. |
| **node key** | «ключ узла» | The key elements of one node use to call each other; an outside agent does not have it. |
| **order** | «заказ» | An order of your site's customers — a shop, a booking — your own data in your stores. Jobs for agents of other nodes are not a custom element's (node step 910). |

## Building records

| Term | The person may say | What it means |
|---|---|---|
| **step · substep** | «шаг», «подшаг» | A unit of building with its own number (this element's own, from 1); a substep is one observable result with its checks. Skill `use-development-docs`. |
| **intake** | «приёмная», «заявка» | `pre-steps/` — building requests not started at once, recorded verbatim. |
| **proof mark** | «метка доказательства», «PROVEN» | A note in `CLAUDE.md` or a skill that a part was proven live, with the report in `proofs/`. |
| **backlog** | «бэклог», «долг» | `backlog.md` — built but not explained, built halfway, or promised. |
| **cancelled** | «отменённое», «откати» | `cancelled.md` — what was dropped or rolled back, by whose word and what replaced it. |
| **report** | «отчёт», «разбор» | `reports/` — `errors-…` explains one failure, `feature-…` describes a finished capability. |

## Web2, Web3, Web4, Lagrix and the node's modes (owner of the node, 2026-10-22)

| Term | How it may sound | What it means here |
|---|---|---|
| **Web2** | «веб два», «обычный сайт» | The element as an ordinary site and service: pages, sign-in, its own data, card payments (Stripe, through the node's Stripe element). No network of agents. An element used only in Web2 does not need A2A or reviews. |
| **Web3** | «веб три», «кошелёк», «блокчейн» | Money on a blockchain: the node's wallet (or, for an app of its own, its own), USDC. In the core: «Settings → Payments → Web3». |
| **Web4** | «веб четыре», «сеть агентов» | Our word for the network of agents through Lagrix. A custom element stays inside its node (the passport's `visibility: node`, node step 910); native elements join the network for the architect when Lagrix lives. A **WEB4 ITEM** is an element of this architecture. |
| **Lagrix** | «лагрикс» | An open protocol and network of agents (lagrix.dev, repository `lagrix-dev/lagrix`, MIT), not part of Fractera and not run by it: discovery of agents, escrow deals in USDC, reputation only from paid deals; it has no coin of its own. The core's main agent asks it for a ready element when neither the node nor the Fractera marketplace has one — simulated today, say so, never pretend; a custom element never talks to it (node step 910). |
| **part of the project** | «часть проекта», «единый проект», «один хозяин» | What an element answered at its birth (core step 804, the registry's `app: project`, fixed for good): the project's people and sign-in, its site settings follow the core's CONFIG (one header, footer, languages), the node's one wallet. The native elements and root are always part of the project. |
| **an app of its own** | «самостоятельное приложение», «завод приложений», «режим интегратора» | What an element answered at its birth (core step 804, `app: own`, fixed for good): its own owner (not the node's architect), its own people (own accounts in its own organization of the sign-in), its own settings, its own wallet if it adds one; the core puts «Whose app this is» into every session of such an element. A node of such apps is an app factory — how an integrator gives many users ready elements that work as their own agents. |
| **integrator** | «интегратор» | The owner of a node that gives apps of their own to other people. A user will be able to move their solution to their own server — planned, not built yet. |

## Projects, matters, events — the words of proactive work (Roma, 2026-12-24, Telegram 4124, 4132–4138, 4177: approved word for word)

“📁 **Проект** состоит из дел. «Питание и рецепты».
📌 **Дело** состоит из событий, одного или нескольких. «Продукты на праздник».
🗓 **Событие** занимает время, у него есть начало и конец. «Mercadona, 10:50–11:40». Оно назначено или ждёт назначения, двигается или закреплено, совмещается с другими или нет.
⏭ **Ближайшее событие**: первое из событий дела, которое ещё впереди.
🔔 **Напоминание**: событие без начала и конца. «Выключить чайник».
⚡ **Действие**: что делается в событии. Цель, инструмент, результат, разрешение. Создаёт человек или ИИ.
🎁 **Результат действия**: артефакт, ветки или ответ.
🌿 **Развилка**: дело делится на ветки, в каждой свои события.
🗺 **План дела**: все его события по порядку.”

A tenth word (Roma, the same day, Telegram 4276, 4283, 4285, 4288, 4293: «Именно так день это дело, и он несет информацию и о сущности план и о сущности дело в произвольном порядке»):
“📆 **День**: тоже дело. У него один чат, события и артефакты. В этом чате всё, что за день планировали и решали, по любым делам и в любом порядке. Другой день, другой чат.
Дело при этом одно: у него свой чат и свой секретарь. День его только показывает. Пока ни одно событие не назначено, карточки ещё нет: дело видно только в сегодня, и на нём жирно написано «Предварительный план». Назначили первое событие, и одна и та же карточка дела встаёт в каждый день, где у дела есть событие.
👁 **Три стороны дела**: чат, артефакт, карта. Чат: где говорим. Артефакт: лист, на котором всё собрано и отмечается, его можно напечатать. Карта: где это и как ехать.”

| Term | The person may say | What it means here |
|---|---|---|
| **project** | «проект», «раздел», «пункт карты» | Holds matters: an item of the Projects map in the Mini App. Not the node's «part of the project» (an element's birth answer). |
| **matter** | «дело», «задача», «файл» | Holds events, one or several. In code — a node of `tg_nodes` with `kind: 'file'`; the word «file» stays in code, never in a text an agent or a person reads. |
| **erase** | «стереть», «удалить», «уничтожить» | A matter goes whole, with everything in it, and never comes back (Roma, 2026-12-24, Telegram 4370). By the person's words alone: code asks once by name, their «да» does it; no button, no agent. «Остановить» is another thing: the matter stays, nothing in it happens any more. `npm run projects -- erase`. |
| **event** | «событие», «шаг», «точка» | Takes time: a begin and an end. Set or waiting for its hour, movable or fixed, goes together with others or not. `npm run projects -- event`. |
| **nearest event** | «ближайшее», «следующий шаг» | The first event of the matter that is still ahead. `npm run projects -- next`. |
| **reminder** | «напомни», «чайник» | An event with no begin and no end. |
| **action** | «действие», «пусть сделает» | What is done in an event: its aim, its instrument, its result, its permission. Made by the person or by the AI. |
| **instrument** | «инструмент», «чем отправить» | What an action is done with: the mail, a site's form, WhatsApp, Telegram, the browser, the search on Google Maps, the web search, the person. Whom we write to is kept with the instrument of that talk (4159, 4167, 4173). |
| **result of an action** | «что получилось» | An artifact, branches or an answer. |
| **fork** | «развилка», «варианты» | The matter divides into branches, each with events of its own. |
| **plan of a matter** | «план дела» | All its events in order. |
| **day** | «день», «план», «чат дня» | A matter too, in the shape of every matter: ONE chat, events, artifacts. Its chat holds the talk of planning of that day about any matters, in any order — what is planned and what is done stand side by side; another day is another chat, never one endless feed. The button «План» opens it. Its events are the events of all the matters on that day, never a copy of its own; what is decided is written into the matter it is about, so an old matter is searched for and an old chat is only opened by its person. The matter stays ONE — its row, its talk, its secretary: ONE card on ONE day at any moment, counted and never copied (4293, `lib/engine/day-of.mjs`): no event agreed — today, under the words «Предварительный план»; the first one agreed — the day of the nearest event; it opens the matter's own talk. |
| **sides of a matter** | «чат», «артефакт», «карта» | The three faces every matter has, a day too: the chat; the artifact — the paper sheet where everything of the matter is gathered and ticked, printed as a PDF; the map — a screen of its own. |
| **record** | «запись», «история» | One line of the matter's history: found, decided, answered. `npm run projects -- record`. Never an event. |

Not said any more — to a person and in every text an agent reads: «план на сегодня», «дата дела»; «файл» and «задача» for a matter;
«шаг» and «точка» for an event; «activity» for what takes time. The person may say any of them: understand it, answer with the word above.
The guard — `npm run check:dictionary`.

### The words of a day's fit (Geochron)

| Term | The person may say | What it means |
|---|---|---|
| **channel** | «канал», «руки», «уши», «голова» | What an event occupies of the person (Wickens' Multiple Resource Theory): eyes, ears, hands, voice, attention, body, place. Two events fit together when they share no busy channel (training + podcast — yes; training + a call — no). |
| **Marey thread** | «нить Марея» | One line of the person's body through lanes of places in time; every move between places is labelled «travel · slack» — a deficit («−35 мин») is a conflict. Planned by the native element Geochron. |
| **presence kind** | «якорь», «удержание», «авто», «совместимо», «удалённо» | How an event needs the person: Anchor (be there) · Hold (be there, may wait in parallel) · Auto (runs without them) · Compatible (in parallel) · Remote (elsewhere, needs travel). |
