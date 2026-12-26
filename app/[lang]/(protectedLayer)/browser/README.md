# browser — the node's browser, seen from this element (core step 1012-2)

Roma, the owner of the node, 2026-12-25: a branch of its own beside `tg/` and `design/`, never a tab inside the Mini App (Telegram 4615); its
screens open inside Telegram and nothing of them leads out of it (4664, 4667). The screens are agreed pictures: change a look only after his word.

| Route | What it shows | Agreed screen |
|---|---|---|
| `/<lang>/tg`, the plate under «Сегодня» | «Браузер выключен · Включить», «Браузер недоступен · Помочь»; on the day it was turned on — one thin line in its place, the way in (4793); then nothing | 25, 26, 27 |
| `/<lang>/tg/settings`, the row «Браузер» | the door to these screens that is always there: is it on, since when, why not (Roma, 4795: «настройки браузера должны жить внутри кнопки настройки») | — |
| `/<lang>/browser` | the switch «Мой браузер», the live state, the ways on; the sheet «Сначала подключим браузер» | 4, 6 |
| `/<lang>/browser/why` | every reason, the one that holds now is marked | 5 |
| `/<lang>/browser/connect` | the helper: five steps, one at a time, each checked by a deed | 7, 8, 9 |
| `/<lang>/browser/journal` | where the agent was in the person's Chrome and what it did | a row of 4 |

## Where the data lives

Nothing is kept here. The switch, the state, the journal and the helper's steps belong to the element that gives the word `browser-gate`
(«Браузер»); the door `api/browser` asks it through `lib/neighbour.mjs`. No such element on the node — the door says `here: false`, and there
is no plate and no screen.

## Who may press

Only the owner of the node, with a finger, from Telegram: the page sends the launch Telegram signed, the core checks it with this element's
bot and signs ONE press (`/api/node/press`), «Браузер» takes that signature once. An agent, a command or a page in an ordinary browser has no
launch — the press is refused. Never add a way round it.

## Speed

The Mini App pays for the browser with one small island (`widget-static-tg-home/browser-plate.client.tsx`) and one question asked with its
first frame; the branch's code loads when it is opened (Telegram 4630). What two branches share is `lib/browser/`.

A row with no code behind it yet carries «скоро»: «Действовать самому в делах», «Мои согласия по сайтам».

Build cost: three route files, four data folders, `revalidate = 30`; no page asks anything before hydration except the plate.
