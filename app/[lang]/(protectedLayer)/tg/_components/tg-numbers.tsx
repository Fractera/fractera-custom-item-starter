// @local — the three numbers on top of a screen of this element's Mini App (node step 912-2; Roma, Telegram 3614: «вместо цифр вращаются
// индикаторы загрузки до сих пор данные не будут получены»; 918: «Geo» counts its own the same way) — a card of cells, a spinner in a cell
// until its value came (null or undefined), the labels already in place. Bound to the /tg branch.

import { Spinner } from "@/components/ui/spinner"

export type TgNumberCell = { value: number | string | null | undefined; label: string }

export function TgNumberCells({ cells, loading }: { cells: TgNumberCell[]; loading: string }) {
  const known = (v: TgNumberCell["value"]) => v !== null && v !== undefined
  return (
    <div className="grid grid-cols-3 divide-x divide-border rounded-xl bg-[var(--tg-card)]" data-block="tg-numbers" data-tg-numbers={cells.every((c) => known(c.value)) ? "ready" : "loading"}>
      {cells.map((c) => (
        <div className="flex flex-col gap-1 px-3.5 py-3" data-block="tg-number" key={c.label}>
          <span className="flex h-[var(--fs-h2)] items-center font-sans font-semibold text-[length:var(--fs-h2)] leading-none tabular-nums" data-block="tg-number-value">
            {known(c.value) ? c.value : <Spinner aria-label={loading} className="size-5 text-muted-foreground" />}
          </span>
          <span className="text-[length:var(--fs-small)] text-muted-foreground leading-tight">{c.label}</span>
        </div>
      ))}
    </div>
  )
}
