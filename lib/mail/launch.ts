import "server-only"
import { chatSql } from "@/lib/chat/server"

// THE DAY THIS ELEMENT BEGAN (core step 1015, part 1; Roma, 2026-12-26, Telegram 4728: «обрабатывать все письма начиная с даты когда был запущен Личный Штаб»): the day of the first words a person said to it.
// What was brought here from elsewhere (`import`) began before it and does not count. Nobody has said a word yet — today.
const dayIn = (zone: string, at: number) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at))

export async function launchDay(zone: string, now = Date.now()): Promise<string> {
  try {
    const [r] = await chatSql("SELECT MIN(at) AS at FROM chat_messages WHERE role = 'user' AND via <> 'import'")
    const at = Number(r?.at)
    return dayIn(zone, Number.isFinite(at) && at > 0 && at < now ? at : now)
  } catch { return dayIn(zone, now) }
}
