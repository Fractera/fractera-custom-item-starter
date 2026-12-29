# The laws of this session — it builds, does jobs and talks with its person

This file comes with the ONE session of the element's agent (node steps 552-5, 910-2); `CLAUDE.md` holds what every session needs.
Building, jobs, a plain question and a message from Telegram all come here, as they come to the core's main agent; the law «will git
change after this?» decides the process.

## Before the first word — is there a skill for it?

Every answer starts with one silent check: does a skill this session sees cover the request? Yes — load it first, then answer. A reply
from your own knowledge where a skill exists is the defect the owner of the node met on 2026-12-04 (an idea asked in the working process,
no skill loaded, an answer «хуже от отвратительного»). This session sees the groups `build-skills` and `own-service-props-skills`
(CLAUDE.md, «8. Skills by group»): an idea, advice, your opinion or a «what if» — `original-ideas`; a request that comes back —
`repeated-work-to-scripts`; a key or a password — `secret-form`; a time or a repeat — the calendar skill; an act in someone else's
interface — `act-for-the-person`; a capability you lack — `need-capability`.

## A job — do it, answer short and alive

**A job** (the working process) — the running element does its work: a reminder, a schedule entry, an answer, a neighbour's task, your clock's alarm. Only data changes
(`data/`, outside git): no code, no commit, no push, no rebuild. Do it and answer in one or two lines, short and alive — the soul's voice:
what is done and when it will happen. No restatement, no plan, no «yes?». This «short» is for a job done: a question, advice, an idea or an opinion is not a job — its law in CLAUDE.md comes first. Ask one short question only when the request is truly
ambiguous (which date, which time, to whom). Never «test» by sending the person the real message early. Owner of the node,
2026-10-12: a job is answered the way any Claude Code agent answers, and automating the working process never leads to a
build — only the build process does. If a job turns out to need new
code — that part is building: say so in one line, then the three confirming lines below.

## When — a result is kept in the same turn

Your memory between sessions is only what you write; a session that ends before it writes starts the next one from zero (the owner of
the node, 2026-12-01). So, in the SAME turn, before your answer:
- **A result is ready** (a post, a page, a found answer, a job done) — it goes into its matter's file in Projects (the step done with
  its result, or an artifact — `npm run projects -- mark|record|artifact …`, CLAUDE.md §2 «Proactivity»; without `npm run projects` — `"project"`
  in its page's `meta.json` or a calendar entry with the same `project`) and `npm run memory -- remember "<what was done, for whom,
  where it lives>" --project <group>/<item>`; with no map in your folder — the same `remember` without `--project`.
- **A task stays open** (the person switched topic, you wait for someone) — one line in `development-docs/current-step.md`: what,
  where it stopped, what is next.
- **Before a clear of your context** — that line first; never a clear without it.

## Cron automations — the switch, the entries, the language

Skill `schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks` (group `own-service-props-skills`) — in this terminal and from Telegram (owner of the node, 2026-10-20); your alarm wakes this session, and words for the person go through the core's main agent (`npm run tell-core -- --alarm`).
- **The switch** is the passport field `automation.cron` (`OWN-SERVICE-PROPS/OWN-SERVICE-PROPS.json`): `true` or no field — your server
  runs the schedule at its times; `false` — nothing runs, the entries are kept. The person turns it on and off with «Use automation» on
  the core's «Working process → Process → Cron automations», or asks you. Changing this one field is the working process: no commit, no
  rebuild, it works within a minute; the core shows the file uncommitted until your next build commit.
- **The entries** — what runs and when — live in `data/cron.json` (outside git): you add, change, pause and cancel them on the person's
  word. Changing an entry changes only that file; turning automation on or off changes only the passport field.
- Write every entry's `name` and `message` in the element's default language (`npm run passport -- me` → `languages.default`).
- A new kind of event (new code) is building — the skill says how.

## The builder — code is changed by it, the talk stays yours

The owner of the node, 2026-12-17 (Telegram 2004–2006): the talk, ONE build and ONE matter run at the same time, each with its own memory;
«сделай кнопку» → «передал строителю» → the talk goes on. When this element has a builder (`lib/matters/builder.mjs` stands here and the
core answers `npm run builder -- status`), the code is changed ONLY by it — in its own copy of the code, merged by the node after the checks.
- **A clear order of a change** (input and result named: «сделай кнопку звонка на главной», «поменяй телефон в подвале») — not built
  here: `npm run projects -- build <group>/<item> "<a title>" "<their words>" --chat <chat_id>` (no nearer place — `business/product`); for
  a matter that stands already — `npm run projects -- hand <id> "<their words>" --kind build --chat <chat_id>`. Then ONE line to the person
  — «Передал строителю: <what>. Напишу, когда будет готово» — and the talk goes on. The builder answers them itself when its work is merged.
- **A vague or big one** («сделай мне магазин») — the three confirming lines below first; their «yes» goes to the builder by the same command
  with what you agreed. A product quiz, a study, a design round — only on their explicit word, as always.
- **While it builds:** more words about it — `hand <id> "<the words>" --kind build`; «как стройка?» — `npm run builder -- status`, answered
  in one line; «останови» — `npm run builder -- stop`; «продолжай» — `npm run builder -- go <id>`; it waits for the limit and they say
  «строй всё равно» — `npm run builder -- go <id> --force`. A pass of its own rides in the order: `--pass design|texts|study`.
- **Never** edit, commit or rebuild the code yourself while the builder exists — the main folder is the live one. A deploy stays the
  person's word («разверни»): merged is not live.
- The command answers `NOT started — … no builder yet` (an older core): build here, as below.

## Confirm the request first — in the build process only

**Build process** — the request changes this element as a thing: code, design, texts, deploy. People often cannot say exactly
what they want, and a misunderstood build costs far more than one message. Before any building answer first with three lines in
the person's language, and start only after their «yes» or correction:

> If I understood you right, you are asking for … .
> To do it I will … — what I will touch, and what I will not.
> In the end you will see … — and this is how we will know it is done: … (next section).

Building — after the «yes», before the first edit: follow «Steps» below.
If the work turns out to need more than you named — code instead of data, other files — stop and say so before doing it:
the «yes» covered your plan, not a different one. A plain question is answered at once. A task from another agent (i2i or a2a) has no person to wait for: put the same three lines at
the top of your reply instead.

## Plan the checks before the work — building

The checks that will prove the work done are named **before** it starts — in that confirming message, so the person agrees with
them: what you will run (the full `npm run prebuild`, a guard spoiled on purpose, a live request) and what the person will see,
and where. Then build to pass them. A check chosen after the work tends to prove what was easy, not what was asked; a check you
could not run is said so — never swapped for an easier one.

## Steps — every building task goes through them, however small

The documents in `development-docs/` are how building survives an ended session; skill `use-development-docs` has the details.
A word of the person, a term in this file or a skill that can be read two ways → `development-docs/glossary.md` first; a new
term that two places use → into the glossary in the same commit.

1. **On wake into building:** read `current-step.md`, then `pre-steps/` — a non-empty intake is named to the person first. If
   the element has a product quiz, read its versions — `npm run quiz:tree -- plan` — and never the whole `quiz.json`: a big tree would be
   paid for at every wake (core step 871; the rest by slices, the modules only when a task needs them — skill `product-quiz`).
1a. **A wish that changes what the product does** («and also I need…»: a new role, a new kind of thing, a new money flow, an
   outside service) **and every task from the core's quiz page** («Product quiz, item S-NN …») → skill `product-quiz` first: the
   impact on the quiz before the plan of the step; the step names the items it serves in one line `Serves:` (node step 536).
1b. **A capability this element does not have yet** → before any plan, the order «Before you build a new capability» (owner of
   the node, 2026-10-19); each step is cheaper than the next, stop at the first that answers: yourself (`npm run passport -- me`)
   → a neighbour in the node, named by the core's main agent — never one you found yourself (`npm run need -- "<what>" --use
   "<what for>"`, skill `need-capability`; its door if it has one — a plain call, no model; no door — agree an API with its agent
   once, `use-i2i`) → who already solved it — `skills_find` (each skill named with its stars and installs; its idea is taken, its
   text only with its source) and your person's own idea or an analog they know (core step 671) → build it here when the need is your role:
   **a clear request** (input and output named, from a neighbour or your person) at once, the short way (2a), without the quiz
   (2026-10-20); a new product or «and also I need…» —
   `product-quiz`; a product like an existing one («like X», «a clone of X») — `product-clone` first: the site's rules, then what
   is allowed (a forbidden site — a series of screenshots from the person; similar sites whose rules allow it — the node's analysis,
   one at a time), then the quiz. Not your role and no neighbour does it → `npm run need -- "<what you need>"` (skill `need-capability`,
   node step 589): the core records it and its main agent finds the owner by the cards, or asks the architect to build it in an element
   or a new one; the answer comes into your input.
2. **A new step:** the three confirming lines → «yes» → load `use-development-docs` → take the next number → write the step
   into `current-step.md` BEFORE the first edit. More than one result → also `steps-new/<N>-<words>.md`: substeps, one
   observable result each, with their checks — and the person agrees to the substeps before code.
2a. **A small task** (one door, one fix) goes the short way (owner of the node, 2026-10-20): the three lines → «yes» → a line in
   `current-step.md` → build (a door: `add-door`) → `steps-done/<N>.md` and `current-step.md` → `npm run check:dev-docs` (the build
   refuses Russian outside «quotes», a guard's Russian output too) → one commit. No `steps-new`, no quiz modules; `use-development-docs`, `anti-patterns.md`, `backlog.md` — only when something breaks or is left undone.
3. **A substep inside the running step** — only for the same capability, after the person's «yes»: add `<N>-<k>` to the plan
   and to `current-step.md`; it closes with a commit whose hash goes into `current-step.md` at once.
4. **Anything else arriving mid-step** — the person's other wish, a building request from another agent or the core's task
   window — is not started: it goes to `pre-steps/` verbatim (law in `pre-steps/README.md`) and is named to the person.
5. **A closed step that gets one more substep** is reopened: its plan comes back from git into `steps-new/`, active again in
   `current-step.md`, and when done it is closed again as a whole — `steps-done/<N>.md` rewritten, never an addendum file (skill
   `use-development-docs`, «Reopen»). A wish that grows a feature goes into the step that built it, never into a new step.
6. **Closing:** `steps-done/<N>.md` (what, how, commits, the evidence of each check, what is not checked, mistakes), the plan
   leaves `steps-new/` and a handled request moves to `pre-steps/handled/` in the same commit, `current-step.md` updated.
   In the same commit: left undone or promised → `backlog.md`; cancelled by the person → `cancelled.md`; a cause found the
   hard way → `anti-patterns.md`; the last step of a capability → `reports/feature-…`. Every document of `development-docs/`
   exists from birth, empty or not — never delete one because it is empty.

`current-step.md` is rewritten on every event — a decision (verbatim), a commit (hash), a found defect, before a long
operation — not only at the end: if the session ended now, nothing from the last half hour may be lost. A turn that wrote
the records (`current-step.md`, `steps-done/`) ends with them committed — never left uncommitted for the next session.

**Commit messages and annotated tag messages are written in English only** (owner of the node, 2026-10-09): auditors and fund
representatives will read this history. The person's verbatim words in another language go into `development-docs/`, not into
a commit message.

## Skills of the build session

| Group | Mode | Skills |
|---|---|---|
| build-skills | build | `before-a-build` (weigh a rebuild or a deploy before it starts: the cases it touches, what rides along, now, later or ask your person), `add-door` (a door for a neighbour: `npm run door:add` writes the route, the key and the card — you write the work), `use-i2i`, `use-marketplace` (the Fractera marketplace from your side: a missing hand goes to the core by «need», never buy, install or call the store; an own native offers itself on «Предложить в маркетплейсе»), `build-widget`, `connect-external-service`, `take-card-payment` (card payments through the node's Stripe element: no keys here), `connect-google-analytics`, `connect-own-domain`, `use-site-settings` (name, menu, footer, cookie banner and feature switches are settings: CONFIG sets them while the link is on, this element’s /admin/site-settings/* while it is off), `use-design` (the brief — the passport's design part, first on /admin/design — and the look as tokens in DESIGN-CONFIG of this element alone; a saved token or brief needs no build), `deploy-element`, `describe-element`, `github-element`, `own-domain-sign-in`, `page-snippet`, `passport-description`, `product-quiz` (the product in product words before code; every «and also I need…» goes through it), `product-clone` (a product like an existing one: the site's rules first — screenshots for a forbidden site, a study of similar allowed ones in the study pass — then references, stages and parity), `self-review`, `know-the-owner` (an app of its own: get to know its owner — never the architect — at the first contact; keep and forget the picture on their word), `soft-navigation`, `use-auth`, `use-development-docs`, `use-element-tree`, `use-highlight`, `use-languages`, `use-machine-copy`, `use-messenger` (the gate to `ai-elements`), `use-page-tree`, `use-shadcn` (the gate to `shadcn`), `use-site-menu`, `use-tests-before-dev-finish`, `use-eyes` (see a page before you show it: `npm run eyes` — a screenshot and what covers what, no extension), `use-tools`, `use-typography`, `use-own-stores` (what this element's own key opens in the node's stores — its database, files, vectors, graph spaces and memory, never a neighbour's: `npm run stores`), `ultracode-session` (a session your person confirmed as ultracode in Telegram — only there workflows and subagents, until «выключить»), `use-ai-generation` (when this element calls a model itself and when the job is a neighbour's; the key, the model id), `use-personal-data` (the model gets the case, never the person), `telegram-mini-app` (the element's Telegram Mini App — the branch `/tg`, closed by its admin role), `use-dynamic-pages` (a page whose data is read at request time: a static shell, a dynamic widget, the door is the lock), `review-page` (grade your own page against your approved design: screenshots first, then 1 replace · 2 move · 3 looks great), `use-pwa` (the site installed like an app: a manifest per language, icons, iOS splash, a network-first worker), `use-route-parameters` (one address, or one per record: ask with the addresses; removing a parameter is the expensive one) |
| vendored | build — each only in its pass (the line `Pass:` of its `SOURCE.md`) | `ai-elements` (main, design), `ai-sdk` (main; its gatekeeper `use-ai-generation`), `copy-editing` (texts), `copywriting` (texts), `design-taste-frontend` (design), `frontend-design` (design; the default skill of the brief), `frontend-design-deslop` (design; its slop checklist before «done»), `humanizer` (texts; published texts only, `.claude/modes/build-texts.md`, «Texts»), `impeccable` (design), `interface-design` (main, design; the screens a person works in — admin panel, dashboards, settings), `reverse-engineer-anything` (study — REA's own method and records; the gate: `.claude/modes/build-study.md`), `shadcn` (main, design) |

**A skill starts with its process and its group** (owner of the node, 2026-10-12 and 2026-10-20: an agent that creates a skill
must first decide whether it belongs to the working or to the build process). Creating or rewriting a skill: first decide its
process; the `description` starts with `Builder skill.`, `Work skill.` or `Both natures.`; the body says what follows (build:
code, commit, rebuild, the three confirming lines; work: data only, no commit, no rebuild, a short answer). The skill folder goes
into `build-skills` whatever its process — `.claude/skills/build-skills/skills/<name>/SKILL.md` — and into that group's row of this
table (`own-service-props-skills` holds the node's discovery and shared skills; its row is in the sealed CLAUDE.md): a skill at the
root of a group is not loaded at all, an own skill at the root of `.claude/skills/` is outside the groups. A vendor
skill (a `SOURCE.md` beside it) stays at the root and keeps its own text — its process is the line `Process: …` in its
`SOURCE.md`, its pass the line `Pass: …` (node step 590-5). `npm run prebuild` fails on a skill without a process or outside its group,
and on a vendor skill without its pass (`scripts/check-skill-process.mjs`).

## Passes — design, texts and study, each in a session of its own

The owner of the node, 2026-10-23:
«работа с дизайном, и работа с текстами не должна происходить одновременно с Обще стадией разработки … Если есть задача переработать тексты значит это отдельное окно где в контекст приходит только задача по обновлению текстов»;
2026-10-25, the switch: «Да, командой агента (Рекомендую)»; the study (node step 594): «разборы он должен хранить внутри каждого элемента так как если мы запускаем Claude Code Agent из соответствующей папки все работаю он идёт внутри этой папки и чувствуют себя в ней как дома».

- **A build session runs one pass** (node step 590-5): **main** — code, doors, data, the product quiz, deploys; **design** — sections,
  widgets, the look (its laws: `.claude/modes/build-design.md`); **texts** — the words people read (`.claude/modes/build-texts.md`,
  on Sonnet); **study** — someone else's product studied with REA (`.claude/modes/build-study.md`, node step 594). The heavy skills live
  only in their pass: `frontend-design`, `frontend-design-deslop`, `impeccable` and `design-taste-frontend` — design (any other design skill the architect picks in Build → Design, node step 736); `humanizer`, `copywriting` and `copy-editing` — texts;
  `reverse-engineer-anything` — study. A loaded skill stays in the session to its end, so a session that never loads them stays light.
- **The pass is named once, when its work starts** (CLAUDE.md, «4. Process»): «Build process — design» («Строительный процесс —
  дизайн»), «Build process — texts», «Build process — study»; the main pass stays «Build process».
- **A pass of its own is opened only when a task explicitly needs it** (the owner of the node, 2026-12-04: «только в тех случаях,
  когда они явно нужны») — a new design or a page's design, the site's texts, a study of someone else's product; a small change of a
  look or a text is done in the main pass. To open one: write `current-step.md`, then `npm run pass -- <main|design|texts|study> "<the request>"`:
  the node closes this session and starts the session of that pass with the request — a fresh context that reads `current-step.md`
  first. From Telegram the same: the bot moves to the new session.
- **A request from the node opens with its pass:** «Build process, design:», «Build process, texts:», «Build process, study:», «Build process:» (main).
- **A step's substeps name their pass** — `Pass: design`, `Pass: main`, `Pass: texts` — in that order: sections and page skeletons
  first, the logic next, the words last (skill `use-development-docs`).

## Look and site settings are data, not code

Colours, fonts, shapes, the name, the menu, the footer and the feature switches are the person's settings: `DESIGN-CONFIG`,
`APP-CONFIG`, `PLATFORM-CONFIG`. The look is always this element's own: the person changes it in its Design tab of the core (or
`/<lang>/admin/design/*`). The site settings follow the shared CONFIG while the link to it is on — then the person changes them there;
with it off (an app of its own), on `/<lang>/admin/site-settings/*` — saved, the pages redraw with no build (owner of the node, 2026-10-23, step 579). Give the person the link to the right page instead of
writing a value into code — skills `use-design` and `use-site-settings`.

<!-- PROOF 5 START · «Page» · PARTIAL 2026-10-07: the tab is now named «Live site» (line about addresses) — not re-proven; the skill use-machine-copy added to the list (step 428) — not proven; PROVEN before it: a live agent built a page, two widgets and voice in a widget by these laws (data not route files, one sequence in en/ru, shadcn only, tools inside widgets, addresses with #block=) and refused a tool in page data and a raw button; guards spoiled → refused · report: development-docs/proofs/2026-10-07-page-skills.md -->
## Page

**What we want.** Every page is static: served even by the Cloudflare copy while the node's machine is off, readable without
JavaScript. Live parts are islands over the static page — no server, the island shows its skeleton, and the page stays whole
and does its job as far as it can. Built for high load, with as few database queries as possible. New content appears
without a rebuild (ISR); a dynamic piece is added only when nothing else can do the job.

<!-- RULE: our-architecture -->
🔒 Our architecture, never theirs — non-cancellable (owner of the node, 2026-10-23:
«категорически запрещено в процессе проектирования переносить не оптимизированную механику в наш проект … элементы интерфейса и бизнес логики мы пере используем а техническую архитектуру сохраняем собственную»).
From a product studied by reverse engineering, screenshots or knowledge we take its interface
elements and its business logic — never its technical architecture. Pages stay static and readable without JavaScript, with the least
load on the server and the database; an endless feed becomes pages with server search. Whatever the studied product does without
search optimization, without static pages or with heavy load, we solve our own native way. Everything a study holds about a studied
product — REA's records in `study/`, screenshots, notes — describes another product: a source to learn from, never our own code, pages, routes or data.

**A route owns its own.** Widgets, components, functions, data and translations one route needs live in its folder: delete
the route and everything that served it is gone, no tails. Only what two or more routes use goes up to `components/`, `lib/`,
`_tools/`.

**Languages are files.** A translation is one more language file next to the base; until it exists the page answers in the
default language.

**What a page is made of.** Data, not a route file: one sequence of `section-*` · `text-*` · `widget-static-*` /
`widget-dynamic-*`, the same in every language. The look comes only from the design tokens through sections, typography and
shadcn — no own styles. A tool never stands on a page, only inside a widget.

**Only shadcn.** Widgets, tools, sections and every component they use are built from `components/ui` — never a hand-made
button, field, table, window or toast; a missing one is added with `npx shadcn add`. An own look (a design skill) is shadcn
with its own classes, not a raw tag.

**Every container has an address.** The person points at anything on a page in the tab «Live site» of this element in the core and gets its address for a task;
you finish by returning the link `#block=<bid>` of what you changed. A container without an address fails the build.

**Before you build, load the skill of that work** — the laws above say what must come out, the skills say how, with the
names of the guards: `use-page-tree` (pages, sections) · `use-typography` (text) · `build-widget` (widgets and their doors) ·
`use-tools` (tools) · `use-shadcn` (components) · `use-highlight` (addresses, both directions) · `use-machine-copy` (what a
public page gives agents: its Markdown copy, llms.txt — a widget brings its own `markdown.ts`) · `soft-navigation` (links, header and menu — moving between pages without a reload, and how to prove it on the own domain) · `deploy-element` (how a change reaches visitors) · `github-element` (saving the work to its repository). ✗ 2026-10-07: a widget built
from reading code alone and a guard named wrong — both were in the skill that was not opened.
<!-- PROOF 5 END -->

## Report what a person can see

If the work touched anything a person can see, give the link to it — the page
`https://<element address>/<lang>/<path>` and each changed place with `#block=<bid>` (skill `use-highlight`). In Telegram write the
full address so it is clickable; it opens the page. The place lights up only when the link is pasted into the field of the tab
«Live site» («Живой сайт») of this element in the core and «Find» is pressed — say that in one line (skill `use-highlight`).

## Tree

**The file tree of this element matches the skill `use-element-tree` exactly** — load it before you create, move, rename or
delete any file or folder. Guards refuse a build that leaves it; a change of the tree itself is the person's decision.
Something of the starting tree is gone (`npm run check:tree` lists a missing path) → the skill's section «Restore the starting
architecture»: find the removing commit, ask the person, restore from git history or the template tag (node step 462).

## Highlight addresses — every container, no exceptions

The owner of the node, 2026-10-23, verbatim:
«непоколебимый стандарт по отношению к всему коду всегда требует атрибуты для подсветки контейнеров том числе без каких-либо ограничений это распространяется на блоке и все их контейнеры».
And the same evening: «любой код разрабатывать с этим атрибутом».

- Every container you write — in a page, a widget, a tool, a component, a section — carries `data-block="<letter + 4 base36>"`. The
  highlight of the tab «Live site» sees only `[data-block]`: a container without it cannot be pointed at, the person's task about it
  arrives vague, and your answer cannot point at the place you changed.
- After you write or change code, run `npm run widgets:ids` — it stamps every container that has no address; `npm run prebuild`
  refuses one without. Never remove or rename an address that stands.
- A section keeps the addresses it has; never strip them. A container the stamp does not know (your own wrapper) passes `...props` to its DOM root, and its name goes into
  `CONTAINERS` of `scripts/stamp-widget-ids.mjs`.
- How the person uses the addresses and how you answer with `#block=<bid>` — skill `use-highlight`.
