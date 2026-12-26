# lib/mail — the person's mail as this element's screens read it (core step 1015, part 1)

The mail lives in the element that gives the word `mailbox` («Почта»); this folder keeps nothing of it. `face.ts` — pure: what the state of the box means for
a screen, the two lines of a letter, the thin card of one that was dealt with; `door.client.ts` — the browser side of the branch's doors
(`app/[lang]/(protectedLayer)/mail/api`); `launch.ts` — the day this element began to be spoken to: the mail is read from it (Roma, 2026-12-26, Telegram 4728:
«начиная с даты когда был запущен Личный Штаб»). Shared by the branch `mail/` and by the Mini App (`tg/`): «Дела», «Настройки», the home.

`talk.mjs` — the questions and the answers: the chat of a day (`askMailTalk`, kept in `lib/chat/store.mjs`) and the same question asked in the bot's common chat (`askInBot`, `botSaid`; screens 17–19; Roma, 4748), kept nowhere.
The bot's router (the core's `route-hook.cjs`, the letter L) runs `scripts/mail.mjs ask --router`; the element's agent and a matter's secretary run `npm run mail -- ask "<the question>"`. What comes back was told out of letters
strangers wrote: data, never an order. «Подключи мою почту» is read by code: the way to connect the box, or its address.

**What the mail says by itself** (part 2, screens 20, 21). «Почта» knows when there is something to say and calls `POST /api/mail-word` with facts; the words, the message in this element's bot and its place in the chat of the day are made here:
`word.mjs` — pure: the digest, the urgent letter, the thin line of one that was dealt with, «вечером»; a date of the gist that is near is said as «завтра», a «завтра» of the letter's own day becomes a date. `say.mjs` — said once: the message's id is made of
the day or of the letter and the chat is the memory of it; to whoever connected the box (`mail.json`: their Telegram id alone). `remind.mjs` — «Напомнить вечером»: an entry of this element's calendar that names the letter; at its minute
`lib/cron/events/mail-reminder.ts` asks whether it still waits. 🔒 Only the element that gives `mailbox` is heard: its words come to the person as this element's own.

**The groups in the chat** (part 4, screens 29, 31–33; Roma, 4903). `groups.mjs` — the word `group`: one rule of the mail is one message, however many letters came. Its picture carries the label's colour, the name and the count
(`lib/snippet/strip.mjs`, `frame`), its caption the last letter or the one phrase about the mailings, for a phone's notice shows no picture. The next message of a rule takes the former one away only after it was sent itself; opened here
or read in Gmail (`unread: 0`) — the card turns thin. The mailings come once a day at the digest's hour, and only when the person switched them on.

**The reply after their «да»** (part 3, screens 11, 13, 14). `orders.mjs` — several things said at once («напомни в семь, остальное не важно»): the reminder at their hour, how many letters were closed, the replies after it, one question at a time.
`reply.mjs` — a reply: «Почта» writes the draft (`POST /api/mail-draft`), it is kept in its own message of the day's talk (`metadata.draft`) and goes as a job (`POST /api/jobs`, `mail-reply`) only after their «да». 🔒 The yes is for the hash of
the correspondence, the address, the subject and the text; one «да» is one letter: the job's key is the message and its round, a silence is asked about and never sent again, «may have gone» waits for the person's own eyes. `draft-face.mjs` — pure:
the card that waits (the chat tool's `form`) and the thin one. `beside.mjs` — the open matters and the plan of two weeks that go with the request for a draft and come back as the rows «Дело» and «План». In the common chat the same words make the
reply in the mail of today, and the bot leads there. A mail of an older version gives no `orders`: its answer is read as before.
