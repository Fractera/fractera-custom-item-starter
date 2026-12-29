// THE WORDS AND THE FLAGS OF `npm run projects` (node step 993-2). A flag of this set takes the next argument as its value, so that value
// never stays among the plain words of a command. ✗ 2026-12-20 13:57 (Roma, Telegram 3179): `--file` was missing here, and the ids of
// `ask --file <id> --file <id>` became words of the card's question — «Эти два дела ещё живы? mxrfznot60536553 mxpdvinxf903a71f».
// ✗ 2026-12-25 (kub97): `rename <id> --from … --to …` refused itself the same way — ask.test.mjs now compares this set with every flag the command reads.
export const VALUE_FLAGS = new Set(['--event', '--matter', '--minutes', '--what', '--wait', '--tz', '--of', '--file', '--faq', '--faq-file', '--keywords', '--in', '--with', '--summary', '--text', '--parent', '--happened', '--entry', '--lang', '--line', '--status', '--task', '--got', '--result', '--chat', '--open', '--at', '--say', '--repeat', '--until', '--tool', '--id', '--description', '--body', '--body-file', '--place', '--place-ask', '--media', '--radius', '--step', '--point', '--kind', '--svg', '--gist', '--choice', '--recommend', '--whole', '--msg', '--pass', '--shot', '--title', '--unit', '--from', '--to', '--way', '--artifact'])

/** The plain words of a command: neither a flag nor the value of a flag that takes one. */
export const plainOf = (rest, flags = VALUE_FLAGS) => rest.filter((a, i) => !a.startsWith('--') && !flags.has(rest[i - 1]))
