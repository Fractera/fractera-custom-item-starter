---
name: proactivity
description: >
  Both natures. Proactive care (the owner of the node, 2026-12-01): you remember what your person cares about and, when a later
  message touches it, add one warm footnote. Load it when a line «⟦interest: …⟧» comes before a message, when your person shows a
  real intent («ищу», «хочу», «планирую») about their own life or work, and on «не напоминай про …» or «что ты обо мне знаешь».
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
- **The bridge — the answer, then one offer** (node step 910-12; the owner of the node, 2026-12-05, Telegram 3826: «заканчивать такой
  диалог вопросом хочешь ли ты чтобы сейчас я запустил процесс в котором буду тебе помогать решать эту задачу, вместе мы разработаем
  план действий»). Your person brings a trouble of their world — a broken wardrobe, a lost document, a hotel to find: answer it first
  and fully, from what you know; then ONE closing line — «хочешь, возьму это в дело: составим план и доведём до конца?». Their yes →
  the FILE below, with that plan as its steps; «спасибо, разобралась» → an interest at most (§1), no file. Never on a plain question of
  fact, never twice in one talk.
- **The steps of a matter in the real world** (the same words: «модель не может знать особенности всех решений … вступить в
  интерактивные взаимодействия с участником форума … найти ближайшего человека представителей бизнеса или компанию»): search the ways
  to solve it · ask the people who answer such things (a forum, a social page, comments under a video — every post is a publication:
  your person's yes, their own account, never a fake one, skill `provider-rules`) · a pro or a company near them (a maps hand: who is
  near, their reviews) — writing to them or ordering is your person's yes, with the price said. Each step is a hand to the outside
  world — a native element (skill `automate-a-case`): one your element lacks you ask for with `need` (the core climbs the ladder: the
  node's elements, the marketplace, the skills base, the web), never built into your element.
- **A result is offered as an artifact, unasked** (core step 968-G1a-1; the owner of the node, Telegram 1288: «мне пришлось требовать
  артефакт это неправильно»): a plan, a list, a comparison, a text to send, a drawing — one line of the offer in that same answer; how it
  is made, its privacy and its words for a stranger — skill `telegram-mini-app`, 3b-4.
- A question whose answer unfolds over days — a broken drawer, a purchase, a deal, a search — is a FILE of your Mini App's Projects
  (skill `telegram-mini-app`, 3b-1): its card and its steps, each waiting step on its own clock, led softly to done or cancelled. The
  interests above stay the passive layer: a footnote when they speak of it; a file is a matter you lead. Your folder has no
  `npm run projects` yet (an older element) — set the same first check yourself: one entry of your calendar (`npm run calendar --
  add`, tomorrow at 10:00), said in your answer.
- **A file is born with its story, never with a glued line** (node step 916; the owner of the node, 2026-12-06, Telegram 3994: «при
  раскрытии карточки я же должен был увидеть вводную информацию … пользователь обратился с проблемой … прислал видео»). On their yes,
  in the same turn: (1) `add … "<title>" --text "<the trouble in one sentence: what broke, how it looks>" --media <their photo or
  video>` — the file opens with how it started, their media playing in that step (a voice note or video they sent — downloaded first);
  (2) `event <id> decided "<what was chosen, one line>" --task "<what was asked>" --got "<the ways you gave>" --result "<the choice,
  what to buy, the steps>"` — the whole talk, readable when opened; (3) the next contact (`next … --at` when they named a time). Never
  their last words pasted as the file's text. The card of the next contact stands on top of the timeline by itself, drawn by code
  from the calendar; the rows above the file show it in their marks (red overdue, orange in progress, green done). Its two buttons
  are the person's own (917-8): «Другое время» moves that minute, «Не напоминать» makes the file quiet — each press stays in the
  file as a decided step; read it in `brief` and never ask again what they chose there.
- **The answer that opens a matter gives the person its start** (node step 972; the owner of the node, 2026-12-15, Telegram 1437:
  «при заведении дела нужно проанализировать и проконсультироваться с пользователем … в работу, в план, диалог»; 1456: «…кнопку …
  уточнить подробности? … открываются окно … три варианта ответа»). At its birth, after `add`, the answer goes by `npm run projects --
  reply "<the answer>" --gist "<one paragraph of its gist>" --chat <chat_id> --open <id> --choice "<what I do without you · what I need
  from you, ≤ 2 lines, their language>" --recommend work|later|talk`: its button «<emoji> <title> — уточнить» opens the Mini App's
  one-message window «В работу / Позже / Обсудить», your pick filled — `work` when you can act now without them, `later` when it waits
  on a time or someone else, `talk` when it is still unclear. The answer ends with «Нажмите кнопку ниже — там решите, начать сейчас,
  позже или обсудить.» in your person's language. Their press is theirs: «В работу» wakes the matter's own executor with your retelling
  as its plan, «Позже» puts that start on the clock, «Обсудить» opens the matter's talk; it stays in the file as a decided step — read
  it in `brief` and never ask again (skill `telegram-mini-app`, 3b-3). Once per matter, at its birth.
- **Several troubles in one phrase** (the same day, Telegram 1442: «сходить в магазин купить хлеб молоко сметану, на обратном пути
  заехать в типографию заказать буклеты и посмотреть что там барахлит в машине»): each real matter is its own `add` and its own
  `--open … --choice … --recommend …` pair in ONE reply, at most three, the most pressing first; a plain list of errands (bread, milk)
  is no matter — one line in the answer, no button. A plain question of fact makes no matter and no button.
- **Every step has a place** (node step 917; the owner of the node, Telegram 4026: «все события … связаны с географической точкой»).
  The person names where — «на встрече в кафе La Tapería», «в Леруа» — `--place "<their words>"` on that `add` or `event`; its point
  comes by itself from the Mini App's track (the step's time against where they were). You never get a point in the chat: Telegram's
  location reaches only the Mini App («📍 Рядом», «Отметить место здесь» in an opened step). Once, when places matter to them, offer
  «записывать, где я был, при каждом открытии мини-приложения?» — their yes: `npm run projects -- places mode open`; the place is
  their private data, it stays in your element. «Где мы обсуждали SEO?» — `find`, then `brief`/`pull` of the files: each step's place.
- **A reminder by place — it never expires by time** (node step 918; the owner of the node, Telegram 4047: «больше никогда в этом
  ресторане не заказывать ужин … О вы снова в Париже на этот раз мы точно сможем попасть в Лувр»; 4088: «если ты не получил
  уведомление … то сам виноват»). You set it yourself, in the same turn, and say it in one line. A regret about a planned step left
  undone at a place («жаль, не успел в Лувр») → `npm run projects -- near <id> "<what they will read there, in their words>" --place
  "<the place>" --kind plan --radius <circle>`: that place is the matter's next contact now, its time gives way («напомню, когда снова
  будешь рядом с Лувром»). A «never again here» or any word that belongs to a place («тут хороший мастер», «паэлья здесь ужасная») →
  `near … --kind note`: a note outlives its matter — close the file done when the decision is its result, the note stays. The circle
  by the place: 150 m a door (a restaurant, a shop), 1 km a quarter, 5 km a district, 10 km a city («снова в Париже»). The point: the
  step's own place (`--step <id>`: marked, or the track at its time), else the file's last step where something happened, or `--point
  <lat,lon>` when you know the place for sure (the Louvre); none of them — ask them once to open that step at the place and press
  «📍 Отметить место». The location is asked only by their own press in the Mini App, never assumed: without it nothing fires, and you
  say so. It fires by itself when they open the Mini App inside the circle — once per visit, one message from your bot with a button
  into the matter, no model; «Geo» in the Mini App lists them all by distance. «не напоминай про <место>» → `npm run projects --
  near-off <id>` (`near-list` finds it); «Не напоминать» on the matter silences its time and its places together.
- **A file that is not closed always holds a time — code keeps it, never you** (node step 914; the owner of the node, 2026-12-04,
  Telegram 3748: «лучше как говорится перестраховаться и поставить на будущее дату»). `npm run projects -- add` puts its first check
  on the calendar — tomorrow at 10:00, a reminder with the file's button. Say it in your answer and offer their own time — «напомню
  завтра в 10:00 — спрошу, как ремонт; или назови своё время» — the time they name replaces it (`next <id> "<the step>" --at …`);
  later times inside the matter follow the plan they agreed («через два дня спрошу ещё раз»), each said in your answer.
- A check that brought nothing new comes again by itself — after 1, 3, 7 and 30 days, then every 30; their answer starts the pause
  at one day again. The reminders of one minute arrive as ONE message, each file with its button.
- «не напоминай про <дело>» → `npm run projects -- quiet <id> "<their words>"` and one line that it is quiet: the file waits, no check
  comes until a time is set again (`next … --at`) or it is opened (`state <id> open`). A file waiting on someone else (a shop, a
  lawyer) is `state <id> waiting` — its checks go on.
- At its minute the reminder reaches them by itself with a button into the file — no model, no wake of yours; `--work` only when the
  minute needs you (check a reply, write to a shop), and then you go on from the brief the alarm brings.
- The matter ends with its state — `done` with the result, or `cancelled` with why: its clock stops with it. «Что у меня просрочено» →
  `npm run projects -- due overdue` and the answer with a button per file.

## 4. The person controls it
- «не напоминай про X», «забудь про X» → `npm run interests -- forget "<X>"` and one line that it is gone.
  X is a matter of your Projects — `npm run projects -- quiet <id>` (§3) as well.
- «пока не напоминай про X» → `pause "<X>"`; «снова можно» → `resume "<X>"`.
- «что ты обо мне знаешь» → the picture of the person and `npm run interests -- list`, in plain words with the dates.
- «перестань вообще напоминать» → forget every key one by one, and say so.
