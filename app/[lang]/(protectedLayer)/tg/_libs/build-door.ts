// The Mini App's GitHub and «Развёртывание» ask one door of their branch (core step 929): `tg/api/build`, which asks the core with this
// element's own key. The state's shape and the two calls — no markup here.

import { theClock } from "@/lib/clock-window.mjs"
export type BuildVersion = { hash: string; at: string; subject: string }
/** Core step 938-5: the element's OWN GitHub key as GitHub described it when it was saved; `node` — the node's shared key stands in. */
export type BuildKey = { own: boolean; login: string | null; expires: string | null; expired: boolean; node: boolean }
export type BuildState = {
  github: { repo: string | null; ahead: number | null; behind: number | null; dirty: number; lastPushedAt: string | null; canConnect: boolean; connecting: boolean; key?: BuildKey }
  deploy: { onSite: (BuildVersion & { deployedAt: string | null }) | null; waiting: BuildVersion[]; uncommitted: number; previous: BuildVersion[]; running: boolean }
}
type Answer = { ok?: boolean; reason?: string; [k: string]: unknown }

export async function readBuild(lang: string): Promise<{ ok: true; state: BuildState } | { ok: false; reason: string }> {
  try {
    const r = await fetch(`/${lang}/tg/api/build`, { cache: "no-store" })
    const d = (await r.json()) as Answer & Partial<BuildState>
    return d.ok && d.github && d.deploy ? { ok: true, state: { github: d.github, deploy: d.deploy } } : { ok: false, reason: d.reason ?? String(r.status) }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

export async function buildAct(lang: string, act: "push" | "pull" | "connect" | "deploy" | "rollback" | "key", commit?: string): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/build`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act, lang, ...(commit ? { commit } : {}) }) })
    return (await r.json()) as Answer
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

/** A moment in words, on the wall of this element's person: «7 дек., 21:04». */
export const when = (iso: string | null, lang: string) => {
  const at = Date.parse(iso ?? "")
  return Number.isNaN(at) ? iso ?? "" : theClock().say(at, lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}
