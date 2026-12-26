// ONE MATTER — ONE CARD IN THE CHAT, THE LAST ONE (node step 972-7; Roma, 2026-12-15, Telegram 1502: «моя лента превращается в сообщении
// из одних и тех же карточек это полная катастрофа … я ожидаю что во всём чате всегда существуют только одна последняя карточка таким
// образом ты должен удалить все ранее созданные карточки с проектом с тем же идентификатором»; 1510). The new card goes first, then every
// earlier card of the same matter in the same Telegram chat leaves it (`removeCard`): the person always sees the matter once, at its
// newest place, and never a moment without it. 🔒 Only the matter's CARDS, only in the chat the new one went to: the answers stay whole in
// the matter's talk, a message with buttons, a reminder and another person's chat are never touched. Core step 1016: one too old to be deleted
// (48 hours) becomes the matter's thin card, never a big photo with nothing under it.
import { markCardGone, standingCards } from '../chat/store.mjs'
import { belowStrip } from './small-in-bot.mjs'
import { removeCard } from './telegram.mjs'

/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {Record<string, string | undefined>} env
 * @param {{ file: string, chat: string | number, keep: number, lang?: string, root?: string }} m  keep — the Telegram id of the card that stays; root — where the element's code stands (its colours)
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ deleted: number, folded: number, left: number }>} left — cards that did not go: the next card tries again
 */
export async function leaveOneCard(sql, env, { file, chat, keep, lang, root = process.cwd() }, fetchImpl = fetch) {
  const out = { deleted: 0, folded: 0, left: 0 }
  for (const m of await standingCards(sql, file, chat)) {
    if (m.metadata.tg.msg === keep) continue
    const { how } = await removeCard(env, { chat, messageId: m.metadata.tg.msg, lang, thin: () => belowStrip(sql, { env, root, lang: lang ?? 'en' }, file) }, fetchImpl)
    if (!how) { out.left++; continue }
    await markCardGone(sql, m.id, how)
    if (how === 'folded') out.folded++
    else out.deleted++
  }
  return out
}
