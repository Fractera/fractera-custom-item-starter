// THE WORDS AND THE FLAGS OF `npm run projects` (node step 993-2). A flag of this set takes the next argument as its value, so that value
// never stays among the plain words of a command. ✗ 2026-12-20 13:57 (Roma, Telegram 3179): `--file` was missing here, and the ids of
// `ask --file <id> --file <id>` became words of the card's question — «Эти два дела ещё живы? mxrfznot60536553 mxpdvinxf903a71f».
export const VALUE_FLAGS = new Set(['--event', '--matter', '--minutes', '--what', '--wait', '--file', '--faq', '--faq-file', '--keywords', '--in', '--with', '--summary', '--text', '--parent', '--happened', '--entry', '--lang', '--line', '--status', '--task', '--got', '--result', '--chat', '--open', '--at', '--say', '--repeat', '--until', '--tool', '--id', '--description', '--body', '--body-file', '--place', '--place-ask', '--media', '--radius', '--step', '--point', '--kind', '--svg', '--gist', '--choice', '--recommend', '--whole', '--msg', '--pass', '--shot', '--title', '--unit'])

/** The plain words of a command: neither a flag nor the value of a flag that takes one. */
export const plainOf = (rest, flags = VALUE_FLAGS) => rest.filter((a, i) => !a.startsWith('--') && !flags.has(rest[i - 1]))
