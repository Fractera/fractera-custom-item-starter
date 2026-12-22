// WHAT STANDS IN THE WAY OF THE PERSON'S AGENT, FOR A MATTER'S CHAT (core step 993-11-5). Roma, 2026-12-22 (Telegram 3611): the question «go on under the
// new account?» and the subscription's window lived only in Telegram — «в проектах, в чате проекта у нас тоже должны эти окна всплывать». One thing at
// a time, the heaviest first: the account stands (nothing answers at all) → a question of Claude Code in this element's terminal (its agent
// reads nothing until it is answered; the architect's alone — the door gives it to nobody else) → the person's own card of this element. A
// card already pressed («Проверяю…») waits for the agent, not for the person; the core's offer to update the template stands in nobody's way.

/**
 * @param {{ stop?: { kind: string, until?: string | null } | null, asks?: { id: string, node?: boolean, update?: boolean, claimedAt?: string | null }[] | null }} state
 * @returns {{ kind: 'stop' | 'ask', id: string } | null}
 */
export function standOf({ stop = null, asks = [] } = {}) {
  if (stop?.kind) return { kind: 'stop', id: `${stop.kind}:${stop.until ?? ''}` }
  const waits = (asks ?? []).filter((a) => a?.id && !a.claimedAt && !a.update)
  const a = waits.find((x) => x.node) ?? waits[0]
  return a ? { kind: 'ask', id: a.id } : null
}

/** @param {{ kind: string, id: string }} stand */
export const standKey = (stand) => `${stand.kind}:${stand.id}`

/** A window comes up by itself once for each thing that stands; closed by the person, it waits for their tap. `seen` — the keys shown before. */
export const popsUp = (stand, seen = []) => Boolean(stand) && !seen.includes(standKey(stand))

/** Is the thing of an OPEN window still there: a card pressed («Проверяю…») or outweighed by a heavier one keeps its window — the words the
 *  person began to write in it are theirs — until it is settled. @param {{ stop?: object | null, asks?: { id: string }[] | null }} state */
export function lives({ stop = null, asks = [] } = {}, key) {
  if (!key) return false
  const s = standOf({ stop })
  return (s !== null && standKey(s) === key) || (asks ?? []).some((a) => a?.id && standKey({ kind: 'ask', id: a.id }) === key)
}
