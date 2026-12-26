// ONE KEYBOARD IN A TALK (core step 993-11-2, round 2; Roma, 2026-12-22, Telegram 3598: «секции с кнопками не дублировали друг друга»; 2026-12-24, 4319: the one before «заменяется на
// текст о выполненном действие»; 2026-12-26, 4778: that line is a small card, `small-card.mjs`): only the last keyboard lives; one before it becomes the small card that says where it stands and still leads there (`past`), or keeps its words
// alone when it has no such line. Keys that act — an open question — win over keys that lead somewhere, wherever they stand. The store keeps every one: this is the drawing.
// 🔒 Every talk of the element is drawn through it: `one-keyboard.test.mjs` reads the screens and refuses one that is not (the chat of a day was built without it on 24 Dec).

/**
 * @template {{ buttons?: { press?: string }[][] | undefined, past?: import('@/_tools/chat/types/chat').ChatSmall | null }} M
 * @param {M[]} list the talk, oldest first @param {{ closed?: boolean }} [how] `closed` — somebody thinks: no keyboard lives, or the one before would open for these seconds
 * @returns {M[]}
 */
export function oneKeyboard(list, { closed = false } = {}) {
  const has = (m) => Boolean(m.buttons?.length), acts = list.findLastIndex((m) => has(m) && m.buttons.flat().some((b) => b?.press)), last = closed ? -1 : acts >= 0 ? acts : list.findLastIndex(has)
  return list.map((m, i) => (!m.buttons || i === last ? m : m.past ? { ...m, buttons: undefined, attachments: undefined, text: null, small: m.past } : { ...m, buttons: undefined }))
}
