// THE PICTURE AT EVERY NEXT STEP OF A MATTER (node step 972-7; Roma, 2026-12-15, Telegram 1512: «сейчас у меня лимит есть я продолжаю
// общение а карточке всё равно не рисуется … карточки должны на любом следующем шаге проверить существуют или нет картинки а потом
// отрисовать»). One function for every step that shows the matter's picture: the answer's card (`npm run projects -- reply`) and the
// press «Сделать публичным» (a link's picture in a messenger is the same cover). ✗ 2026-12-15: both covers of his first two matters were
// refused by the Claude limit at 18:08, and the rule «asked once an hour» left the next answers without a picture too.
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { coverBusy, runMatter } from '../matters/dispatch.mjs'
import { askCover } from '../projects/covers.mjs'
import { coverTask } from './task.mjs'

/**
 * The matter has its picture — nothing; its run works or waits — nothing; otherwise its cover run goes to the core now.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ id: string, title: string }} matter
 * @param {{ env?: Record<string, string | undefined>, root?: string, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<{ asked: boolean, drawing?: boolean, ok?: boolean, queued?: number, reason?: string }>}
 */
export async function coverStep(sql, { id, title }, { env = process.env, root = process.cwd(), fetchImpl = fetch } = {}) {
  const svg = join(String(env.SERVICE_DATA_DIR ?? '').trim() || join(root, 'data'), 'covers', `${id}.svg`)
  return askCover(sql, id, () => {
    mkdirSync(dirname(svg), { recursive: true })
    return runMatter(sql, { chat: id, title, text: coverTask({ id, title, svg }), why: 'cover' }, { env, fetchImpl })
  }, { busy: () => coverBusy(id, { env, fetchImpl }) })
}
