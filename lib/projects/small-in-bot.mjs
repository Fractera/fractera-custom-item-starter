// WHAT IS DEALT WITH STANDS SMALL IN THE BOT'S CHAT TOO (core step 1016; Roma, 2026-12-26, Telegram 4778: «очень важно, в случае завершения дела … убирать её из общего чата чтобы она не занимала такое огромное размер … вместо
// этого рисовать на её месте другую карточку»). The engine marks the deed on the matter's card and on its questions (`settleChat`); here Telegram hears of it: the photo of the card gives way to the thin one drawn by
// `lib/snippet/strip.mjs`, a question of plain words becomes two lines, the keys go. In its place, nothing new is sent, no sound. 🔒 Beside the minute, never in a fact: it waits for the network; what nobody
// answered is asked again at the next minute, what Telegram refuses is left alone for good.
import { smallCard } from '../chat/small-card.mjs'
import { groupStrip } from '../mail/groups.mjs'
import { thinOf } from '../mail/word.mjs'
import { markSmall, owedSmall, settleChat } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { renderStrip } from '../snippet/strip.mjs'
import { coverPicture } from './matter-card.mjs'
import { personZone, thinCard, thinWords } from './telegram.mjs'
import { getNode } from './threads.mjs'

/** So many a turn: an old chat full of finished matters is made thin in a few minutes, never at once. */
export const A_TURN = 5
const BELOW = { ru: 'Новая карточка этого дела ниже', en: 'The new card of this matter is below' }

/** The thin photo of a matter. `line` — words instead of the deed's own: an older card that a newer one replaced. */
export async function stripOf(sql, { env, root, lang, now }, node, { deed = null, line = null } = {}) {
  const c = smallCard({ title: node.title, line, at: deed?.at ?? null, to: deed?.to ?? null }, { lang, zone: personZone(env), now })
  return renderStrip({ ...c, picture: await coverPicture(sql, env, node.id), root })
}
/** The picture of a card that gave way to a newer one and is too old to be deleted (972-7). */
export const belowStrip = async (sql, at, id) => { const node = await getNode(sql, id); return node ? stripOf(sql, at, node, { line: BELOW[at.lang] ?? BELOW.en }) : null }

/** What the bot's chat still shows big is made small. → { small, left } — how many became small, how many nobody answered about @param {{ env: Record<string, string | undefined>, root: string, lang: string, now?: number }} at */
export async function smallInBot(sql, at, fetchImpl = fetch) {
  const out = { small: 0, left: 0 }
  for (const m of await owedSmall(sql, A_TURN)) {
    const { tg, cardSettled, settled, mail } = m.metadata, node = mail ? null : await getNode(sql, m.chatId), to = { chat: tg.chat, messageId: tg.msg }
    // a message of the mail belongs to no matter: its thin line is a letter's own (core step 1015)
    // a group of letters is a picture and stays one
    const r = mail?.kind === 'group' ? await thinCard(at.env, { ...to, photo: await groupStrip(mail.rule, { line: m.metadata.small?.line ?? '', quiet: true, root: at.root }) }, fetchImpl) : mail ? await thinWords(at.env, { ...to, ...thinOf(mail, settled ?? cardSettled, { lang: at.lang, zone: personZone(at.env), now: at.now }) }, fetchImpl) : !node ? { how: 'missing' } : m.metadata.card ? await thinCard(at.env, { ...to, photo: await stripOf(sql, at, node, { deed: cardSettled ?? settled }) }, fetchImpl)
      : await thinWords(at.env, { ...to, ...smallCard({ title: node.title, at: settled.at }, { lang: at.lang, zone: personZone(at.env), now: at.now }) }, fetchImpl)
    if (!r.how) { out.left += 1; continue }
    await markSmall(sql, m.id, r.how)
    if (r.how === 'small') out.small += 1
  }
  return out
}

/** The safety line: matters that are over whose questions or cards know nothing of it — closed before the deed was kept, or by a hand past the engine. The moment is the closing's own. → how many messages */
export async function settleOver(sql) {
  await ensureChatTables(sql)
  const rows = await sql(`SELECT n.id, n.state, COALESCE((SELECT MAX(e.at) FROM tg_thread_events e WHERE e.thread = n.id AND e.kind IN ('done', 'cancelled')), n.updated_at) AS at FROM tg_nodes n WHERE n.kind = 'file' AND n.state IN ('done', 'cancelled')
    AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.chat_id = n.id AND ((m.metadata LIKE '%"ask":"%' AND m.metadata NOT LIKE '%"settled":%' AND m.parts LIKE '%"data-buttons"%') OR (m.tg_chat IS NOT NULL AND m.metadata LIKE '%"card":true%' AND m.metadata NOT LIKE '%"cardGone":%' AND m.metadata NOT LIKE '%"cardSettled":%')))`, [])
  let n = 0
  // the closing is kept to a second: whatever was asked within it was asked before
  for (const r of rows) n += await settleChat(sql, r.id, { at: Number(r.at) * 1000 + 999, did: r.state === 'done' ? 'closed' : 'cancelled' })
  return n
}
