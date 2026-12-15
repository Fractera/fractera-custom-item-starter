// The words of a matter's cover run (node step 971-4) — text only, no drawing library: a door of the server and the agent's command
// hand the same task to the core.
/**
 * The cover run's task — what it reads, where it writes, the one command that keeps it, the one look and the one redraw.
 * @param {{ id: string, title: string, svg: string }} m  svg — the file the drawing goes to (the element's own data folder)
 */
export function coverTask({ id, title, svg }) {
  return [
    `Draw the cover of the matter «${title}» (${id}). Roma, the owner of Fractera, 2026-12-15 (Telegram 1322): «Генерировать картинку,`,
    'схематическую использовать для обложки и снипета, чтобы создавать узнаваемую карточку. Пусть это происходит в момент создания дела.»',
    'This run only draws: it says nothing to the person and writes nothing into the matter — no reply, no event, no artifact, no message.',
    `1. npm run projects -- brief ${id} — what the matter is about.`,
    '2. Read lib/covers/rule.md and the three examples it names (lib/covers/examples/).',
    `3. Write your drawing — the SVG code only — into ${svg}.`,
    `4. npm run projects -- cover ${id} --svg ${svg} — it keeps the cover, the matter's card in Telegram shows it, and it prints the card's picture.`,
    '5. Open that picture and look at it as a stranger who sees it once, small, in a feed. The topic is not clear at a glance, a shape is',
    '   stray or a word crept in — draw it again ONCE (steps 3 and 4). Then stop.',
  ].join('\n')
}
