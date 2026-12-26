# lib/projects — the matter's card in the general feed (the standard)

Node step 971, agreed with Roma (the owner of Fractera) on 2026-12-15, Telegram 1348–1391: «напиши мне из чего состоит карточка … я хочу
окончательно быть уверенным в том что мы согласовали» (1369). No skill builds it — a script does, free and the same every time; a model
writes only part 4 and draws part 6.

## When

Every answer of this element's agent about ONE matter — `npm run projects -- reply "<answer>" --gist "<one paragraph>" --chat <id> --open
<the matter | one of its artifacts>`, from the face or the matter's own run. A reply about a folder, an item, a design or two matters stays
a message with buttons. A card Telegram refuses is sent as that message: the answer is never lost. The full answer is kept in the matter's
talk (`keepReply`, with its model, effort and gist) — «💬 В Проекты» leads there. Its keyboard is kept with it (993-11-1): the rows the
bot sent — `rowsOf` for a message, `cardRowsOf` for a card, the same function for Telegram and for the store — less the key into that
very chat; Projects draws them under the bubble. The place question is its OWN message under the answer (993-15, Roma 3524), kept with
its id: once answered, the place door turns only that message — in Telegram and in the store — into the outcome's words with no keys
(`closeAsk`).

**One matter — one card in the chat, the last one** (972-7; Roma, Telegram 1502: «во всём чате всегда существуют только одна последняя
карточка … удалить все ранее созданные карточки с проектом с тем же идентификатором»). The new card goes first, then `leaveOneCard`
(`one-card.mjs`) deletes every earlier card of the same matter in the same chat (`metadata.cardGone` on its message). Telegram lets a bot
delete its message only within 48 hours of its sending: an older card is folded into the thin one that says the new card is below. Only
the matter's cards: the answers stay in the talk; a message with buttons, a reminder and another person's chat are never touched.

**A matter the person dealt with — its card stands small** (core step 1016; Roma, 2026-12-26, Telegram 4778: «вместо этого рисовать на её месте другую карточку»). The engine
marks the card with the deed (`cardSettled`); within a minute, or at once after a press, `small-in-bot.mjs` puts the thin photo in its place (`editMessageMedia`, of any
age): the cover, the name, «Вы отметили это …», no caption, no keys. A photo message never becomes a text one, and an iPhone draws no photo lower than 74 points of 300
(Telegram-iOS, `ChatMessageItemCommon.swift`), so it is 1200×296 (`lib/snippet/strip.mjs`), its lower right corner left for the hour of the message. A tap opens the
picture, not the matter. Finished matters of an older template are found by `settleOver` and made thin a few a turn.

## The eight parts — one message, Bot API `sendPhoto`, the caption above the photo (`show_caption_above_media`, ≤ 1024)

1. `<section emoji> <b>Раздел › Группа › Пункт › …</b>` — 💼 business, 📣 audience, 📚 knowledge, ❤️ life. **One line, never wrapped**
   (1380): measured by the phone font's widths (`widths.mjs`, 210 px — a photo card is only as wide as its photo, measured on Roma's phone (1429)); a path that does not fit drops the section's
   NAME first — its emoji names it (1391 «Б») — then the last level keeps 40 %, the others share the rest, three letters at least, «›»
   with no spaces; when three letters each do not fit, the middle folds into «…».
2. `📅 <i>Создан dd.mm.yy · шагов N</i>` (1375) — N is the matter strip's «Шаги»: its events.
3. `✨ <b>Model</b> · effort` (1359) — of the session that wrote this answer (`FRACTERA_RUN_MODEL`/`EFFORT`, 971-1); unknown → no line.
4. A quote (Telegram's stripe) with ONE paragraph — the gist the answering agent wrote in the same answer (`--gist`, 1365); none → the
   answer's first words with «…», never a one- or two-letter word before it.
5. The snippet's left 60 % — the matter's title.
6. The snippet's right 40 % — the matter's drawn cover (971-4), never a person's photo; until it is drawn the title takes the whole card.
   Every next step of the matter checks that the picture exists and draws it when it does not (972-7, `lib/covers/README.md`).
7. «💬 В Проекты» — the matter's talk.
8. «📄 В артефакты» — only with an artifact: one opens it, several open the side «Артефакт» of the matter (`?side=artifact`).

All words go through `keepTogether` (`lib/snippet/typeset.mjs`): a number holds its word, a short word never hangs at a line's end.

## A matter's start — the person's choice (972; Roma 1437, 1446, 1456, 1478–1480)

A matter is PROPOSED before it exists: `npm run projects -- propose <group>/<item> "<title>" --text … --choice "<what I do without you · what
I need from you>" --recommend work|later|talk` keeps a draft (`tg_matter_drafts`, `choices.mjs` its only writer), and the answer with `--open
<its id>` is a plain message whose button «<section emoji> <title> — уточнить» (cut so the suffix survives Telegram's 60) opens the Mini
App's one-message window `tg/choice/<id>`. The press there bears the file («В работу», «Позже», «Обсудить» — `choice-press.mjs`) or drops the
proposal («Удалить»), once, through the window's door only.

## Where

`feed-card.mjs` — the caption, the path, the buttons, the Bot API form (pure); `telegram.mjs` — `sendCard`, `editCard`, `removeCard`;
`one-card.mjs` — the earlier cards leave; `scripts/projects.mjs` `reply` — the decision and `matterCard`. `choices.mjs` — the start choice.

**What waits for the person, inside Projects too** (core step 993-11-4). Proposals nobody pressed yet stand on the home of Projects under «Ждёт
вашего решения» — `openDrafts` through `tg/api/choice?open=1`; a row opens the same start window. The morning question (`projects ask`) is kept
in each asked matter's own chat (`review.mjs` `keepQuestion`: the secretary's message with «✅ Закрыть · ⏰ Отложить», `metadata.review` — the
notice's id from the core); this morning's takes the place of yesterday's unanswered one. The press goes to `tg/api/next` with `review` and
`outcome`, and `settleQuestion` rewrites the message once into those words. Where it stands in the talk — `review-place.mjs`, pure.
Tests: `feed-card.test.mjs`, `one-card.test.mjs`, `choices.test.mjs`. The router of the main feed (970) will reuse the same card.
