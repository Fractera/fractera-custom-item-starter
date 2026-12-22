// ONE BLOCK OF BUTTONS IN A TALK (core step 993-11-2, round 2; Roma, 2026-12-22, Telegram 3598: «секции с кнопками не дублировали друг друга … только
// один блок кнопок всегда существует в проекте»): the last message that carries a keyboard draws it, the earlier ones lose theirs on the
// screen; the store keeps every one — an older page of the talk opened above changes nothing under the last answer.

/**
 * @template {{ buttons?: unknown[] | undefined }} M
 * @param {M[]} list the talk, oldest first
 * @returns {M[]}
 */
export function oneKeyboard(list) {
  const last = list.reduce((at, m, i) => (m.buttons?.length ? i : at), -1)
  return list.map((m, i) => (m.buttons && i !== last ? { ...m, buttons: undefined } : m))
}
