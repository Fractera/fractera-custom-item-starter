// 971-1 (Roma, 2026-12-15, Telegram 1360: «запланировать внесение изменения в архитектуру наших дел чтобы они хранили усилия модели»):
// the model and the effort the running session works on. The node gives them to every agent session it starts — the face and a matter's
// run — in its environment (`FRACTERA_RUN_MODEL`, `FRACTERA_RUN_EFFORT`, core step 971-1); every answer the agent keeps carries them in
// its metadata, and the card's line «✨ Model · effort» reads them. Unknown → nothing: never a guess.
const MODEL = /^(opus|sonnet|haiku|claude-[a-z0-9.-]{3,60})$/
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {{ model?: string, effort?: string }}
 */
export function runModelOf(env = process.env) {
  const model = String(env.FRACTERA_RUN_MODEL ?? '').trim().toLowerCase()
  const effort = String(env.FRACTERA_RUN_EFFORT ?? '').trim().toLowerCase()
  return { ...(MODEL.test(model) ? { model } : {}), ...(EFFORTS.includes(effort) ? { effort } : {}) }
}
