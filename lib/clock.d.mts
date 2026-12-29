export type Zone = { tz: string; from: "person" | "node" | "machine" }
export function zoneHere(env?: Record<string, string | undefined>): Zone
export function zoneNow(): string
export function dataDirOf(env?: Record<string, string | undefined>): string | null
export function setClock(env?: Record<string, string | undefined>): Zone
export function dayOf(d?: Date): string
export function wallOf(d?: Date): string
