export const SOON_MS: number
export const GIVE_UP_MS: number
type Press = { defaultPrevented?: boolean; button?: number; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }
export function leads(href: string, here: string, press?: Press): boolean
export function going(): void
export function onGoing(f: () => void): () => void
