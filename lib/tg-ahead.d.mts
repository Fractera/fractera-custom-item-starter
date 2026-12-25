export const FEW: number
export const QUIET_MS: number
export function choose<T extends { href: string; top: number; bottom: number }>(links: T[], at: { height: number; here: string }): T[]
export function ahead(el: Element, href: string, load: () => void): () => void
