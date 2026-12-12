// The design studio's calls and shapes (core step 950-3; here since 950-4 — the Mini App's row «Дизайн» reads the same door): every
// screen asks one door, `design/api/studio`, which asks the core with this element's own key (`/api/node/my-design`). No markup here,
// no data kept: the sets live in this element's space of the node's database.
// 950-8: two targets, one tool — the site's look (`site`) and a project file (`file:<id>`): the same set screen and prototype screen
// at their own addresses (`setHref`, `prototypeHref`); a file's member carries the page of the artifact its prototype became.

export const LIMIT = 5

export type Skill = {
  mark: string; name: string; origin: "own" | "base" | "catalog"; source: string | null; summary: string | null; licence: string | null
  stars: number | null; installs: number | null; scripts: number; site: string | null; starred?: boolean
  tried?: { set: number; won: boolean } | null
  /** core step 958: the skill's living page on the showcase (design.fractera.ai), or null — the core gives it, a path on the showcase only */
  preview?: { url: string; made: string | null } | null
}
export type Member = {
  mark: string; name: string; origin: string; summary: string | null; site: string | null; champion: boolean
  prototype: string | null; status: "ready" | "draft" | "building" | "missing" | "waiting" | string
  /** 950-8: a file's member — the artifact its prototype became and that artifact's page in the Mini App's Projects */
  artifact?: string | null; page?: string | null
}
export type Closed = { id: number; winner: string | null; why: string | null; skills: string[]; createdAt: string; closedAt: string | null }
export type Studio = {
  ok: true; target: string; limit: number; members: Member[]; history: Closed[]; busy: boolean; supported: boolean
  set: { id: number; champion: string | null; skills: string[]; count: number; left: number; createdAt: string } | null
  /** 950-8: a file target — the file by this element's own tree (null title: the tree does not hold it) */
  file?: { id: string; title: string | null; page: string | null } | null
}
export type Page = { ok: true; total: number; items: Skill[]; next: number | null; count: number; left: number; limit: number }
export type Target = { target: string; title: string | null; count: number; open: boolean; winner: string | null; page?: string | null }
export type Answer = { ok: boolean; reason?: string; error?: string; count?: number; left?: number; [k: string]: unknown }

const door = (lang: string) => `/${lang}/design/api/studio`

async function get<T>(lang: string, query: string): Promise<T | { ok: false; reason: string }> {
  try {
    const r = await fetch(`${door(lang)}?${query}`, { cache: "no-store" })
    const d = (await r.json().catch(() => null)) as (T & { ok?: boolean; reason?: string }) | null
    return d && d.ok ? d : { ok: false, reason: d?.reason ?? String(r.status) }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

export const readStudio = (lang: string, target: string) => get<Studio>(lang, `target=${encodeURIComponent(target)}`)
export const readTargets = (lang: string) => get<{ ok: true; targets: Target[] }>(lang, "targets=1")
export const readLibrary = (lang: string, target: string, cursor: number) =>
  get<Page>(lang, `library=1&target=${encodeURIComponent(target)}&cursor=${cursor}&limit=10`)

export async function studioAct(lang: string, body: Record<string, unknown>): Promise<Answer> {
  try {
    const r = await fetch(door(lang), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return ((await r.json().catch(() => null)) as Answer | null) ?? { ok: false, reason: String(r.status) }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

/** 950-8: the screen of a target's open set — the site's look, or one project file's designs. */
export const setHref = (lang: string, target: string) =>
  target.startsWith("file:") ? `/${lang}/design/projects/${encodeURIComponent(target.slice(5))}` : `/${lang}/design/site`
/** One prototype of a target — its two pictures and «Утвердить». */
export const prototypeHref = (lang: string, target: string, id: string) => `${setHref(lang, target)}/${encodeURIComponent(id)}`
/** The skills to compare for a target — the site's by default. */
export const skillsHref = (lang: string, target: string) => `/${lang}/design/skills${target === "site" ? "" : `?target=${encodeURIComponent(target)}`}`

/** The target in this screen's address (`?target=file:<id>`), the site's look otherwise. */
export function targetOfAddress(): string {
  if (typeof window === "undefined") return "site"
  const t = new URLSearchParams(window.location.search).get("target") ?? "site"
  return /^(site|file:[A-Za-z0-9_-]{1,64})$/.test(t) ? t : "site"
}
