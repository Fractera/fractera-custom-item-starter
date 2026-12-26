// WHERE THE MORNING QUESTION STANDS IN THE TALK (core step 993-11-4; Roma, 2026-12-22, Telegram 3598: one set of buttons in a talk — only
// the last message that carries a keyboard draws it, lib/chat/one-keyboard.mjs). A kept question stands where it was asked. The person who came
// from the morning card (`?review=`) came for its two keys: when another keyboard stands below it, or the question was never kept (an older
// core), the question is the talk's LAST message — the same one, never twice. A finished matter and an answered question are asked no more.
// Pure and without imports: the browser draws by it, the test reads it.

/**
 * @template {{ text?: string | null, who?: string | null, buttons?: unknown[] | undefined, small?: unknown }} M
 * @param {{ talk: M[], reviews: (string | undefined)[], stand?: M | null, asked?: string | null, settled?: { id: string, small: NonNullable<M['small']> } | null,
 *   closed?: boolean, who: string, made?: M | null }} q
 *   talk — the messages, oldest first; reviews — the notice id of each one that is such a question; stand — the node's message at the end;
 *   asked — the question the person came from; settled — the one pressed just now and its small card (core step 1016: what is dealt with stands small); made — the question when none was kept
 * @returns {M[]}
 */
export function placeQuestion({ talk, reviews, stand = null, asked = null, settled = null, closed = false, who, made = null }) {
  const outcome = (m) => ({ ...m, who, text: null, buttons: undefined, small: settled.small })
  const own = talk.map((m, i) => {
    if (!reviews[i]) return m
    if (m.small) return m
    if (settled?.id === reviews[i]) return outcome(m)
    return closed ? { ...m, who, buttons: undefined } : { ...m, who }
  })
  const end = stand ? [...own, stand] : own
  const at = asked ? reviews.lastIndexOf(asked) : -1
  const pressed = Boolean(asked) && settled?.id === asked
  if (!asked || (!pressed && (at < 0 ? closed : !own[at].buttons?.length))) return end
  if (at >= 0 && !end.some((m, i) => i > at && m.buttons?.length)) return end
  const question = at >= 0 ? own[at] : made && (pressed ? outcome(made) : made)
  return question ? [...end.filter((m) => m !== question), question] : end
}
