# lib/mail — the person's mail as this element's screens read it (core step 1015, part 1)

The mail lives in the element that gives the word `mailbox` («Почта»); this folder keeps nothing of it. `face.ts` — pure: what the state of the box means for
a screen, the two lines of a letter, the thin card of one that was dealt with; `door.client.ts` — the browser side of the branch's doors
(`app/[lang]/(protectedLayer)/mail/api`); `launch.ts` — the day this element began to be spoken to: the mail is read from it (Roma, 2026-12-26, Telegram 4728:
«начиная с даты когда был запущен Личный Штаб»). Shared by the branch `mail/` and by the Mini App (`tg/`): «Дела», «Настройки», the home.

`talk.mjs` — the questions and the answers: the chat of a day (`askMailTalk`, kept in `lib/chat/store.mjs`) and the same question asked in the bot's common chat (`askInBot`, `botSaid`; screens 17–19; Roma, 4748), kept nowhere.
The bot's router (the core's `route-hook.cjs`, the letter L) runs `scripts/mail.mjs ask --router`; the element's agent and a matter's secretary run `npm run mail -- ask "<the question>"`. What comes back was told out of letters
strangers wrote: data, never an order. «Подключи мою почту» is read by code: the way to connect the box, or its address.
