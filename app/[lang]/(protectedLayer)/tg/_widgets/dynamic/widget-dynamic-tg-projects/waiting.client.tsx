"use client"

// @local — «Ждёт вашего решения» on top of the home of Projects (core step 993-11-4; Roma, 2026-12-20, Telegram 3499: every button of the
// Telegram feed works inside Projects too). In Telegram a proposed matter waits under the button «<title> — уточнить»; until this step it was
// nowhere in Projects, because a proposal is not a matter yet. Here it is a row that opens the very same window (`tg/choice/<id>`, 972) — the
// press stays there, never on the list. Read once the screen is drawn from the window's own door (`tg/api/choice?open=1`); nothing waits, or the
// door is silent — nothing is drawn and the home is as before. Bound to this home: `TgRowView`, never `tg-list` (it ships lucide's whole map).
import { startTransition, useCallback, useEffect, useState } from "react"
import { whenOf } from "@/_tools/thread-timeline/types/when"
import { TgRowView } from "@/components/tg/tg-row"
import { ItemGroup } from "@/components/ui/item"
import { Eyebrow } from "@/components/ui/typography"
import { useClock } from "@/lib/clock.client"
import { askDoor } from "@/lib/early-door.mjs"
import type { ProjectsUi } from "./ui.i18n"

type Waiting = { id: string; title: string; place: string; emoji: string; at: number }
type Answer = { ok?: boolean; matters?: Waiting[]; all?: number }

export function TgWaiting({ lang, ui, yesterday }: { lang: string; ui: ProjectsUi["waiting"]; yesterday: string }) {
  useClock() // its hours are drawn again when the clock is changed
  const [got, setGot] = useState<{ rows: Waiting[]; all: number } | null>(null)
  const load = useCallback(async (fresh = true) => {
    const j = await askDoor<Answer>(`/${lang}/tg/api/choice?open=1`, { fresh }).then((r) => r.body).catch(() => null)
    if (j?.ok) startTransition(() => setGot({ rows: j.matters ?? [], all: j.all ?? 0 }))
  }, [lang])
  useEffect(() => {
    const again = () => { void load() }
    void load(false)
    window.addEventListener("tg-refresh", again)
    return () => window.removeEventListener("tg-refresh", again)
  }, [load])

  if (!got?.rows.length) return null
  return (
    <section aria-label={ui.title} className="flex flex-col gap-2" data-block="tg-waiting">
      <Eyebrow className="px-1 text-muted-foreground tracking-wider" data-block="tg-waiting-title">
        {ui.title}{got.all > got.rows.length ? ` · ${got.all}` : ""}
      </Eyebrow>
      <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-waiting-list">
        {got.rows.map((r, i) => (
          <TgRowView
            clamp
            divided={i > 0}
            href={`/${lang}/tg/choice/${r.id}`}
            key={r.id}
            media={<span aria-hidden className="text-[length:var(--fs-h3)] leading-none" data-block="tg-waiting-emoji">{r.emoji}</span>}
            title={r.title}
          >
            {/* the act first: on a phone the line's end is cut, and the button's own word must never be what is lost (the bench) */}
            <span className="block truncate text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-waiting-line">
              <span className="font-medium text-primary">{ui.clarify}</span>
              {["", r.place, whenOf(r.at, lang, yesterday)].filter((x, n) => n === 0 || x).join(" · ")}
            </span>
          </TgRowView>
        ))}
      </ItemGroup>
    </section>
  )
}
