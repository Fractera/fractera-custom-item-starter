// The Mini App's GitHub and «Развёртывание» ask one door of their branch (core step 929): `tg/api/build`, which asks the core with this
// element's own key. The state's shape and the two calls — no markup here.

export type BuildVersion = { hash: string; at: string; subject: string }
export type BuildState = {
  github: { repo: string | null; ahead: number | null; behind: number | null; dirty: number; lastPushedAt: string | null; canConnect: boolean; connecting: boolean }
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

export async function buildAct(lang: string, act: "push" | "pull" | "connect" | "deploy" | "rollback", commit?: string): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/build`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act, ...(commit ? { commit } : {}) }) })
    return (await r.json()) as Answer
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

/** A moment in the person's own words and zone: «7 дек., 21:04». */
export const when = (iso: string | null, lang: string) => {
  if (!iso) return ""
  try { return new Date(iso).toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) } catch { return iso }
}
