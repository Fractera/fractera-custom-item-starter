// @local — the shapes of the tool `tool-person-clock`: what its door says and the words its screens are drawn with (core step 1036-4). The counting — `face.mjs`.
import type { Plural } from "@/lib/words"

/** A clock of the world: its zone, its city in the reader's language, how far its wall stands from Greenwich now, minutes to the east. */
export type Wall = { tz: string; city: string; off: number }
/** What the door says of the clock the element goes by: `at` — the server's moment, ms; `ask` — this very viewer is asked whether the hour is theirs; `today` — they confirmed it this day. */
export type Clock = Wall & { at: number; confirmed: boolean; ask: boolean; today: boolean }
export type ZoneRow = { tz: string; label: string; off: number; mine?: true }
/** Every clock of the planet, west to east, and apart from them the one this phone lives by. */
export type World = { here: Wall | null; rows: ZoneRow[] }
/** Two clocks have parted: whose is wrong (null — nobody to ask) and how far it runs ahead, ms. */
export type Wrong = { whose: "server" | "phone" | null; by: number }

/** The thing in their hand, named as it is: «на этом телефоне», «На этом телефоне», «этого телефона». */
export type DeviceUi = { on: string; On: string; of: string }
export type PersonClockUi = {
  server: string; same: string; nowSame: string; yes: string; change: string
  /** the phone shows another hour than the one they confirmed: `{On}`, `{there}`, `{said}` */
  differs: string; really: string
  /** the list: its name for a screen reader, the mark of the row the element goes by */
  world: string; mine: string
  /** the thin line of this day: `{city}`, `{time}` */
  kept: string
  failed: string
  /** two clocks have parted: `{by}`, `{of}` */
  serverAhead: string; serverBehind: string; deviceAhead: string; deviceBehind: string; apart: string
  minutes: Plural; hours: Plural
  phone: DeviceUi; tablet: DeviceUi; computer: DeviceUi
}
