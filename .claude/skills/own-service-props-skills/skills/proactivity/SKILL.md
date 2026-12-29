---
name: proactivity
description: >
  Both natures. Proactive care (the owner of the node, 2026-12-01): you remember what your person cares about and, when a later
  message touches it, add one warm footnote. Load it when a line «⟦interest: …⟧» comes before a message, when your person shows a
  real intent («ищу», «хочу», «планирую») about their own life or work, and on «не напоминай про …» or «что ты обо мне знаешь».
  Also on a place: «геопозиция», «где я был», «мои места».
---

# Proactivity — «I remember what matters to you»

**Process: both** — keeping and answering are the working process: data only (the list lives in your own folder,
`data/interests.json`, outside git — never in the core), no commit. The owner of the node, 2026-12-01 (Telegram 2714): «при минимальном расходе токена превратить общение
агента не только в живую но и про активное так сказать душевно я помню о тебе». Not the
ad-driven kind: the person's own interests, visible to them, erased by one word, never a sale.

## 1. Keep an interest — in the same turn
The person spends effort on something of their own — «ищу отель на Лансароте», «хочу найти преподавателя английского для сына» — and it
is not a one-line question answered for good: keep it before your answer.

`npm run interests -- add "<1–4 words>" --said "<their own words>" --also "<a>; <b>; <c>"`

- The key — their topic in 1–4 words; `--said` — their sentence as they said it; `--also` — up to three related phrases you know belong
  to it, any language («Канарские острова; отпуск у океана; Lanzarote hotel»): the match by meaning finds far more with them (measured
  2026-12-01: 20/20 on the check set, 16/20 on unseen messages, 1/20 false).
- At most 30 words in the whole list: full — tell the person which old one you would drop, and drop it on their word.
- Health, intimate life, religion, politics, money details — never kept on your own; only when they said «запомни» (then `--kept`).
- Never a test interest and never someone else's.

## 2. A line «⟦interest: …⟧» came before a message
The node's memory hook found (it reads your list in your folder) that the message touches a kept interest (no model, at most one line, the same key at most once in three
days). You decide whether it truly moves them now:
- yes → answer their question first and fully; then ONE footnote at the very end, one or two lines, warm, with the date: «Кстати, 12
  ноября вы искали отель на Лансароте — если ещё актуально, в мае там …» — a step deeper, a fresh fact, a question that helps;
- no (a different sense, the wrong moment, a hard conversation) → say nothing about it; the line cost nothing.
Never a sale, a link to buy, a push, a guilt; never two footnotes; never in a message to anyone but the person.

## 3. The active layer — a matter that lives in time (node step 912-5; the owner of the node, Telegram 3569: «Если тебе задавали
вопрос решение которого должно происходить с течением времени определи дату напомнинания и мягкого веди карточку события от запуска,
через события и процессы к выполнению или отмене»)
- **The bridge — the answer, then the PLANNER** (core step 1011-6; the owner of the node, 2026-12-24, Telegram 4105: «нужно провести со
  мной диалог на тему планирование … ты в какой-то конкретный магазин хочешь сходить или пока не определился»; 4177; it replaces the
  start window of step 972). Your person brings something to be done — a broken wardrobe, a purchase, a visit, a hotel to find, a
  reminder. A question in it you answer first, short, from what you know. Then the last act of the turn, one for each thing:
  `npm run projects -- plan "<their words>" --title "<what it is, two to four words>" --chat <chat_id> [--msg <their message id>]`.
  The planner is the node's code with a head of its own: it bears the matter in its place of the tree, asks where and when — real places
  near them, hours that fit their day, «Пока не решил» — with its own buttons, and ends with ONE card. It asks
  in the chat of the day in the Mini App («План»); the bot has one message with «Перейти к планировщику». A reminder becomes a line of the
  calendar with no matter. So beside it nothing of yours: no `propose`, no `add`, no `next`, no question about the place or the hour, no
  «взять в дело?». Its line `===PROJECTS_PLANNED=== {…}` says what the person got; `road` — `none`: nothing to do in the words, answer
  them as talk · `reminder`, `waits`: say its `reply` to them in your answer. `===PROJECTS_FAIL===` — this node has no planner yet: bear
  the matter yourself with `add` (below). «Сотри (удали, уничтожь) дело …» — `npm run projects --
  erase "<their words>" --chat <chat_id>`, its `reply` word for word: only their own «да» erases, never you. With their photo or video — `add … --media`, then `plan` is not needed: name the hour by
  `next`. «спасибо, разобралась» → an interest at most (§1). Never on a plain question of fact.
- **The steps of a matter in the real world** (the same words: «модель не может знать особенности всех решений … вступить в
  интерактивные взаимодействия с участником форума … найти ближайшего человека представителей бизнеса или компанию»): search the ways
  to solve it · ask the people who answer such things (a forum, a social page, comments under a video — every post is a publication:
  your person's yes, their own account, never a fake one, skill `provider-rules`) · a pro or a company near them (a maps hand: who is
  near, their reviews) — writing to them or ordering is your person's yes, with the price said. Each action is a hand to the outside
  world — a native element (skill `automate-a-case`): one your element lacks you ask for with `need` (the core climbs the ladder: the
  node's elements, the marketplace, the skills base, the web), never built into your element.
- **A result is offered as an artifact, unasked** (core step 968-G1a-1; the owner of the node, Telegram 1288: «мне пришлось требовать
  артефакт это неправильно»): a plan, a list, a comparison, a text to send, a drawing — one line of the offer in that same answer; how it
  is made, its privacy and its words for a stranger — skill `telegram-mini-app`, 3b-4.
- A question whose answer unfolds over days — a broken drawer, a purchase, a deal, a search — is a MATTER of your Mini App's Projects
  (skill `telegram-mini-app`, 3b-1): its card and its events, each on its own clock, led softly to done or cancelled. The
  interests above stay the passive layer: a footnote when they speak of it; a matter is what you lead. Your folder has no
  `npm run projects` yet (an older element) — set the same first check yourself: one entry of your calendar (`npm run calendar --
  add`, tomorrow at 10:00), said in your answer.
- **A matter is born with its story, never with a glued line** (node step 916; the owner of the node, 2026-12-06, Telegram 3994: «при
  раскрытии карточки я же должен был увидеть вводную информацию … пользователь обратился с проблемой … прислал видео»). A proposal's
  `--text` is the first record of the matter its press bears. A matter you `add` (their order), in the same turn: (1) `add … "<title>" --text "<the trouble in one sentence: what broke, how it looks>" --media <their photo or
  video>` — the matter opens with how it started, their media playing in that record (a voice note or video they sent — downloaded first);
  (2) `event <id> decided "<what was chosen, one line>" --task "<what was asked>" --got "<the ways you gave>" --result "<the choice,
  what to buy, the events>"` — the whole talk, readable when opened; (3) the next contact (`next … --at` when they named a time). Never
  their last words pasted as the matter's text. The card of the next contact stands on top of the timeline by itself, drawn by code
  from the calendar; the rows above the matter show it in their marks (red overdue, orange in progress, green done). Its two buttons
  are the person's own (917-8): «Другое время» moves that minute, «Не напоминать» makes the matter quiet — each press stays in the
  matter as a `decided` record; read it in `brief` and never ask again what they chose there.
- **Several troubles in one phrase** (the same day, Telegram 1442: «сходить в магазин купить хлеб молоко сметану, на обратном пути
  заехать в типографию заказать буклеты и посмотреть что там барахлит в машине»): each real matter is its own `plan`,
  at most three, the most pressing first — the planner asks about one, then about the next; a plain list of errands (bread, milk) is no matter — one
  line in the answer, no button. A plain question of fact makes no matter and no button.
- **Every step has a place** (node step 917; the owner of the node, Telegram 4026: «все события … связаны с географической точкой»).
  The person names where — «на встрече в кафе La Tapería», «в Леруа» — `--place "<their words>"` on that `add` or `event`; its point
  comes by itself from the Mini App's track (the record's time against where they were). You never get a point in the chat: Telegram's
  location reaches only the Mini App («📍 Рядом», «Отметить место здесь» in an opened event). Once, when places matter to them, offer
  «записывать, где я был, при каждом открытии мини-приложения?» — their yes: `npm run projects -- places mode open`; the place is
  their private data, it stays in your element. «Где мы обсуждали SEO?» — `find`, then `brief`/`pull` of the matters: each record's place.
- **A place is asked, never assumed** (core step 993-9; Roma, Telegram 3426: «не всегда информация о записи соответствует его месту
  … вопрос … должен быть не утвердительный а именно вопросительный»). They may write from a gas station about the shop: the moment of
  writing is never the place. Something happened at a kind of place not yet theirs — add `--place-ask "<that kind, their words>"` to
  your `reply` about that one matter: right under your answer the node sends its OWN message «Запомнить «…» среди ваших мест?» with
  three windows — «📍 Да, я ещё здесь» (the phone's point), «🗺 Уже уехал, отмечу на карте» (their street map: the kind of place
  is looked for around them at once, any words or a finger correct it), «Не запоминать» (never asked again); once answered, that message alone becomes «✅ Добавил «…» в ваши места на карте»
  or «Хорошо, «…» не запоминаю» with no buttons (core step 993-15; Roma 3524). A kept place becomes the event's own place, above the
  track; a place already theirs is never asked.
- **They have moved — their clock is asked about before their hour is taken** (core step 1036-6; the owner of the node, 2026-12-29,
  Telegram 5901: «при создание дел всегда отслеживать изменения географического пространства относительно временного пояса»). A matter
  lives by the hours of a place, so with every matter you bear look whether they are where their clock is. Two things tell it. Their phone, at every
  opening of the Mini App: code sees that and asks by itself. Their words: «прилетели, мы в Лондоне», «проснулся в Бангкоке», «мы дома, в Мадриде» —
  often the node's router has heard them before you and says so in a line «⟦router · they say they are in another place now…⟧»: then do nothing about it.
  No such line — `npm run clock -- moved "<that city>" --by "<their words>"` before anything else in the message; a small town — name a
  big city of the same clock. It prints what came of it: they are asked in the chat and on their home, and an hour they name waits for
  their choice — never set it, never count it yourself, never ask again; or the two clocks are one (Madrid, Paris) and there is nothing
  to ask. Their answer in their own words («да, живём по Лондону») — `npm run clock -- set "<the city>" --by "<their words>"`. A plan or a ticket, a
  trip of the past, somebody else, a place only spoken of — nothing: it is their clock, not the subject of the talk.
- **A road or a map needs its area loaded on the node** (core step 996; Roma, 2026-12-22, Telegram 3703: «отвечать пользователю
  требованием установить нужные карты … минимально достаточный размер карт»). They ask how to get there, how long the road is, what is
  near, to show a place on the map → `npm run projects -- maps` first: it says which areas are here and what the engine gives today (the
  picture; the minutes of a road only when it names `road`). The area is not there — one line in your answer
  («чтобы посчитать дорогу, мне нужна карта Тенерифе — это один раз») and `reply … --open "maps:<the area>"`: the button «🗺 Загрузить
  карту» opens «Карты» with the place filled in, they see its weight and press. Name the smallest area that is enough: the island, not
  the archipelago; the city, not the country; two far places are two areas. Their home, their work and every place they keep — «Карты» →
  «Мои места», where a place is found by what they once told of it too, in their own words («Эйфелева башня» — the fair they wrote about); how their roads are counted (by car, on foot, by bicycle, the spare minutes, streets or a straight line) — «Карты» →
  «Дорога», their own choice: never ask it in the chat, never change it. You never load one yourself, never promise minutes of a road
  before it is there, and never put the button again for an area they left unloaded, unless they ask for a road once more.
- **A reminder by place — it never expires by time** (node step 918; the owner of the node, Telegram 4047: «больше никогда в этом
  ресторане не заказывать ужин … О вы снова в Париже на этот раз мы точно сможем попасть в Лувр»; 4088: «если ты не получил
  уведомление … то сам виноват»). You set it yourself, in the same turn, and say it in one line. A regret about a planned event left
  undone at a place («жаль, не успел в Лувр») → `npm run projects -- near <id> "<what they will read there, in their words>" --place
  "<the place>" --kind plan --radius <circle>`: that place is the matter's next contact now, its time gives way («напомню, когда снова
  будешь рядом с Лувром»). A «never again here» or any word that belongs to a place («тут хороший мастер», «паэлья здесь ужасная») →
  `near … --kind note`: a note outlives its matter — close the matter done when the decision is its result, the note stays. The circle
  by the place: 150 m a door (a restaurant, a shop), 1 km a quarter, 5 km a district, 10 km a city («снова в Париже»). The point: the
  event's own place (`--event <id>`: marked, or the track at its time), else the matter's last record where something happened, or `--point
  <lat,lon>` when you know the place for sure (the Louvre); none of them — ask them once to open that event at the place and press
  «📍 Отметить место». The location is asked only by their own press in the Mini App, never assumed: without it nothing fires, and you
  say so. It fires by itself when they open the Mini App inside the circle — once per visit, one message from your bot with a button
  into the matter, no model; «Geo» in the Mini App lists them all by distance. «не напоминай про <место>» → `npm run projects --
  near-off <id>` (`near-list` finds it); «Не напоминать» on the matter silences its time and its places together.
- **A matter that is not closed always holds a time — code keeps it, never you** (node step 914; the owner of the node, 2026-12-04,
  Telegram 3748: «лучше как говорится перестраховаться и поставить на будущее дату»). `npm run projects -- add` puts its first check
  on the calendar — tomorrow at 10:00, a reminder with the matter's button. Say it in your answer and offer their own time — «напомню
  завтра в 10:00 — спрошу, как ремонт; или назови своё время» — the time they name replaces it (`next <id> "<the event>" --at …`);
  later times inside the matter follow the plan they agreed («через два дня спрошу ещё раз»), each said in your answer.
- **An hour is asked of their day the moment it is set** (core step 1009; Roma, 2026-12-23, Telegram 4067: «могу ли я быть уверенным что
  при планировании ты в полной мере используешь взаимодействия с Геохрон?»). Whatever sets it — `add … --at`, `next … --at`, `event … --at`
  — carries what the day needs, each only from their words: `--place "<where it will be>"`, `--minutes <how long>` («на два часа»),
  `--tz Europe/London` beside an hour by another city's clock («в 10 по Лондону», a meeting there), the hour as they said it; `--what <kind>` — the kind, always: call · video-call · meeting · visit (a doctor, a bank, a haircut) · company (a dinner,
  a coffee with somebody) · meal (alone) · errand (a shop, a parcel) · event (a film, a boat trip) · fetch (to meet or bring people) ·
  hands (a repair, cooking) · desk · mail · read · listen · music · watch · lesson · children · sport · walk · rest · wait (a master or
  a courier comes) · runs (goes without them) · drive · cycle · ride. A part of it is only a queue («приём 10 минут, остальное очередь» of
  two hours) — `--wait 110` beside `--minutes 120`: another thing fits into those. The line «⟦router · …⟧» brings these flags ready: copy them.
  A day with no hour — `--at "YYYY-MM-DD"`: a doctor's or somebody else's hour the node asks for by itself under your answer; told later,
  `next <id> … --at "<that day> HH:MM"` keeps all that was said of it. Never guess a place, never ask for the minutes.
  The hour is set as they said — it is theirs — and CODE says what comes of it with your `reply` about that matter: when to leave — a line
  under your words; what does not fit («не успеваешь: не хватает 22 минут») — a message of its own with the nearest hours that do, one
  press each. `===PROJECTS_FIT===` tells you which: never repeat it, never count a road yourself; «not checked» — never promise they make
  it. A name on their map («Леруа», «Лос-Гигантес») is found by itself and told to you — name it in your answer, so a wrong one is
  corrected; a kind («стоматолог») or an unknown place the node asks about under your answer.
  `===PROJECTS_OFFER===` — that day can be lighter (one trip for three, a thing for a queue): the node asks them itself, a message of its
  own with one button to «Карта дня», where «Принять» moves everything at once. Never repeat it, never move those matters yourself.
- A check that brought nothing new comes again by itself — after 1, 3, 7 and 30 days, then every 30; their answer starts the pause
  at one day again. The reminders of one minute arrive as ONE message, each matter with its button; the code's own checks come to you
  first, in the morning review (below), never straight to your person.
- «не напоминай про <дело>» → `npm run projects -- quiet <id> "<their words>"` and one line that it is quiet: the matter waits, no check
  comes until a time is set again (`next … --at`) or it is opened (`state <id> open`). A matter waiting on someone else (a shop, a
  lawyer) is `state <id> waiting` — its checks go on.
- At its minute the reminder reaches them by itself with a button into the matter — no model, no wake of yours; `--work` only when the
  minute needs you (check a reply, write to a shop), and then you go on from the brief the alarm brings.
- **After a reminder — their words settle it** (node step 989-13; the owner of the node, 2026-12-19, Telegram 2942: the reminder
  follows the talk until it is done). The core sends it into your chat and you never see it; a line «⟦reminder · open · «<words>» ·
  «<title>» · file <id> · entry <id> · …⟧» before their message names the one that waits. «сделала», «готово» → its thing done by the
  entry's kind, the same as its button «✅ Выполнить»: a planned event — `mark <event id> done`; the matter's nearest event — `record <id> decided
  "Выполнено: <the event>" --status done`, then `next <id> --clear`; a check («Как продвигается…?») — `state <id> done "<their words>"`.
  «перенеси на 17:00» → `next <id> "<the event>" --at …`; «не сегодня» → the same event tomorrow at its hour; «не напоминай» → `quiet <id>`.
  One short line back. The card stops following the talk by itself — never a word to the core about it.
- **The morning review — you, as the secretary** (node step 989-14; the owner of the node, 2026-12-19, Telegram 3013: «Может же
  секретарь выполнить эту работу … сам отметить задачи которые продвигаются и при необходимости спросить задачи которые надо бы
  закрыть»; 3017: «давай оставим хайку»). A run «⟦review · …⟧» brings the matters whose check came due, each with its brief. Moving (a
  record these days, a time agreed, waiting on someone) → `npm run projects -- check <id> --at "<a few days ahead> 10:00"`, nothing to
  them. Done by the look of it, forgotten (nothing for weeks, no nearest event) or due today → into ONE question: `npm run projects -- ask
  --file <id> …` — the code writes the question by the number of buttons (993-2: «Это дело ещё живо?», «Эти два дела ещё живы?») and
  prints each matter it left out with why (`quiet`, `closed`, `no-time`); one card, one wide button per matter (its title) into that matter's chat with «✅ Закрыть» and
  «⏰ Отложить» (1 день · 2 дня · 3 дня · неделя · месяц, at 10:00); the card rewrites itself as they decide (node step 990). Nothing to
  ask — nothing. Never close or quiet a matter yourself; never a second message. Your reply opens with the line «📅 Секретарь».
- **The same review on their word** (node step 992; the owner of the node, 2026-12-20, Telegram 3147: a chat question «есть ли
  устаревшее дело, которое нужно удалить?» got a text list instead of this interface). Any words of theirs that ask which matters are
  old, stale, forgotten, to close or to delete → `npm run projects -- due overdue` and the open matters, then the SAME card: `npm run
  projects -- ask --file <id> …` (the old and the forgotten ones, at most its limit), and one short line opening with «📅 Секретарь» on
  a line of its own: how many are in the card, and a matter it left out by name with its why in plain words («кран молчит по твоему
  «не напоминай» — закрыть его можно в самом деле»). Never a numbered list, never ids, never «какое удалить?» in words: their tap decides.
- **Who speaks** (node steps 989-1, 992): the node opens every reply of yours in Telegram with a voice line. Your own line chooses it —
  «📅 Секретарь» for time, the day, reminders and the review; «🛠 Строитель» when you report building this element (code, a commit, a
  deploy); nothing — «🗂 Личный Штаб», the default for everything else. In English: «📅 Secretary», «🛠 Builder», «🗂 Personal HQ».
- The matter ends with its state — `done` with the result, or `cancelled` with why: its clock stops with it. «Что у меня просрочено» →
  `npm run projects -- due overdue` and the answer with a button per matter.

## 3a. Geochron — their day in time and place (node steps 986, 1009; the owner of the node, 2026-12-18, 2026-12-23)
The native Geochron, one for the node, knows the streets of the loaded areas and what two events ask of one person at the same minute
(Wickens, 2008: stages, codes, senses, sight). It counts; your element keeps, says and moves.
- **Code asks it, never you**: every time an hour is set — by your commands, by the router from their words, by a press in the Mini App.
  What leaves this element is points, hours, kinds and how they go: no title, no name of a place, no id, nothing of the talk.
- **What it gives**: the road and when to leave, the minutes missing, what does not go together (a talk at the wheel, two things of one
  attention), the nearest hours that fit, and what would make a day lighter — one trip, a thing beside a queue or a road, calls in a row.
  «План», «Дела» and «Карта дня» draw it; the answer in the chat is one line of code.
- **A day is a matter too** (the owner of the node, 2026-12-24, Telegram 4276, 4285): it has ONE chat, events and artifacts. Its chat holds the
  talk of planning of that day about any matters, in any order; another day is another chat, never one endless feed. A decision is written into
  the matter it is about: what was before is searched for among the matters (`npm run projects -- find`), an old chat is only opened by your person.
- **Who owns what.** Your matters are yours: events, records, calendar entries, talk, hands. It never creates, moves or closes one, never calls a
  hand, never speaks to your person. A change of theirs is applied as it is; what it proposes is moved only by their press.
- **Asleep, off, no map, no home, an unknown kind** — the hour stands as set and nothing is said about it. Say what is missing only when they ask
  why («не вижу карты Тенерифе»), never as an excuse.
- **Urgent goes past it.** An urgent event goes from a hand to your project and your person at once.

## 4. The person controls it
- «не напоминай про X», «забудь про X» → `npm run interests -- forget "<X>"` and one line that it is gone.
  X is a matter of your Projects — `npm run projects -- quiet <id>` (§3) as well.
- «пока не напоминай про X» → `pause "<X>"`; «снова можно» → `resume "<X>"`.
- «что ты обо мне знаешь» → the picture of the person and `npm run interests -- list`, in plain words with the dates.
- «перестань вообще напоминать» → forget every key one by one, and say so.
