// @part tg-screen-wait — a screen of the Mini App or of the studio before it is here (core step 1013-4; Roma, 25 Dec 2026, Telegram 4630: «на уровне маршрута какой-нибудь
// Loader или скелетрон ещё лучше»): the way back, ☰ with the title, then groups of rows — the places and heights of `TgHead`, `TgGroup` and `TgRowView`,
// so the screen comes into its own outline. Drawn by `tg-going.client` from the press on a link; the pulse is CSS and stops for who asked for less motion.
import { Skeleton } from "@/components/ui/skeleton"

const GROUPS = [3, 4, 2]
/** Seen on the page and on a card alike: the primitive's own fill is the page's colour here. */
const BONE = "bg-foreground/10"

export function TgScreenWait() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5 pb-10 [&_*]:motion-reduce:animate-none" data-block="tg-screen-wait">
      <div className="flex flex-col gap-1 px-4 pt-3 pb-1" data-block="tg-screen-wait-head">
        <div className="flex h-9 items-center" data-block="tg-screen-wait-back"><Skeleton className={`h-4 w-24 ${BONE}`} /></div>
        <div className="flex items-center gap-3" data-block="tg-screen-wait-title">
          <Skeleton className={`size-10 shrink-0 rounded-xl ${BONE}`} />
          <Skeleton className={`h-8 w-44 ${BONE}`} />
        </div>
      </div>
      <div className="flex flex-col gap-6 px-3" data-block="tg-screen-wait-body">
        {GROUPS.map((rows, g) => (
          <div className="flex flex-col gap-1.5" data-block="tg-screen-wait-group" key={rows}>
            {g ? <Skeleton className={`ml-4 h-[1.1rem] w-28 ${BONE}`} /> : null}
            <div className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-screen-wait-card">
              {Array.from({ length: rows }, (_, i) => (
                <div className="flex h-15 items-center gap-3 px-4" data-block="tg-screen-wait-row" key={i}>
                  <Skeleton className={`size-9 shrink-0 rounded-[10px] ${BONE}`} />
                  <div className="flex flex-1 flex-col gap-1.5" data-block="tg-screen-wait-words"><Skeleton className={`h-3.5 w-2/5 ${BONE}`} /><Skeleton className={`h-3 w-3/5 ${BONE}`} /></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
