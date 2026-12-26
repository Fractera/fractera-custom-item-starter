# mail — the person's own mail, seen from this element (core step 1015)

Roma, the owner of the node, 2026-12-26: «Почта за сегодня» is a matter of one day like «План» (Telegram 4750), no new button on the home — «сегодня почта, завтра Messenger» (4761), the day's mail is the first row of
«Дела» (4764), the whole project of 48 screens — «Хорошо отправляй работу» (4776). A branch of its own beside `tg/` and `browser/`; the screens are agreed pictures: change a look only after his word. The numbers below are
those of «Почта вашего узла», the living page of the element that keeps the mail.

| Route | What it shows | Screen |
|---|---|---|
| `/<lang>/tg/deeds`, the first row · `/<lang>/tg/settings`, the row «Почта» | the ways in; nothing stands in «Дела» while no box is connected | 4 |
| `/<lang>/mail` | the mail of a day: «Письма» — who waits, what is dealt with (thin cards), what needs no answer; «Чат» — a question about the letters, the first check on the day of the connection, a reply that waits for «да», whom to answer | 7, 8, 10, 11, 13, 14 |
| `/<lang>/mail/letters/<id>` | one letter: the gist, the sender's text, what to do with it; `?remind=1` — «Напомнить вечером» of the bot: the reminder is set and a strip above the letter says when | 9, 21 |
| `/<lang>/mail/connect` | what is allowed and who sees the letters; the address and the way to the secure window | 5, 6 |
| `/<lang>/mail/topics`, `/topics/<id>` | the whole mail by topic and by who waits for whom | 22 |
| `/<lang>/mail/box`, `/closed`, `/mode`, `/why` | the settings, whose letters are not read, the two modes, the exact reason why not now | 45–48 |

## Where the data lives

Nothing of the mail is kept here. The box, the labels, the settings and the letters' cards belong to the element that gives the word `mailbox` («Почта»), each caller has a folder of its own there; the text of a letter is read from
Gmail at the minute it is opened. The door `api/mail` asks that element through `lib/neighbour.mjs`; no such element on the node — it says `here: false`. Only the talk of a day is kept here, where every talk of this element is
(`lib/chat/store.mjs`, the chat `mail-<day>`): the question and the answer, never a letter.

🔒 **The password never comes through this element.** The page sends the person to the core's secure window (`/api/node/my-keys`, `MAIL_PASSWORD` given to `mailbox`), the core puts it into the vault of «Почта». Nothing begins without the
person's tick (`consent`), and the mail is read from the day this element was first spoken to (`lib/mail/launch.ts`; Roma, 4728).

## What is not built yet says so

«Ответить», «Добавить в план», «Сделать делом», «Что считать важным», Turbo stand with «скоро». The switches of urgent letters, of the digest and of answers from spam come alive by themselves when «Почта» stops naming them in `notYet`.

## Speed

The Mini App pays for the mail with one small island (`tg/_components/tg-mail-row.client.tsx`); the branch's code loads when it is opened, the chat tool — with the side «Чат» alone (Telegram 4630). What two branches share is `lib/mail/`.

Build cost: four route files, seven data folders, `revalidate = 30`; a letter is drawn at its first visit and holds nothing but its id.
