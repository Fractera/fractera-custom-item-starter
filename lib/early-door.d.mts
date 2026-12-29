export const YOUNG_MS: number
export function earlyStart(doors: { url: string; day?: boolean; iso?: boolean }[]): string
export function askDoor<T = unknown>(url: string, options?: { fresh?: boolean }): Promise<{ ok: boolean; status: number; body: T; came: number }>
