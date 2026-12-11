// The Mini App's «Домен» asks one door of its branch (core step 951-4): `tg/api/domain`, which asks the core with this element's own key.
// The state's shape and the calls — no markup here.

export type DomainRow = { name: string; state: "ready" | "waiting" | "taken" | "current" }
export type DomainState = {
  /** where the site answers now; null — the node has no domain yet */
  host: string | null
  name: string
  zone: string | null
  /** why the name cannot change at this minute; null — it can */
  rename: string | null
  /** the last move's refusal in the node's own words */
  lastMove: string | null
  domain: string | null
  domainsAllowed: boolean
  domains: DomainRow[]
}
export type NameCheck = { free: boolean; reason?: string; suggestions?: string[] }
type Answer = { ok?: boolean; reason?: string; url?: string; add?: { type: string; name: string; value: string }[] }

export async function readDomain(lang: string): Promise<{ ok: true; state: DomainState } | { ok: false; reason: string }> {
  try {
    const r = await fetch(`/${lang}/tg/api/domain`, { cache: "no-store" })
    const d = (await r.json()) as Answer & Partial<DomainState>
    return d.ok && typeof d.name === "string" ? { ok: true, state: d as DomainState } : { ok: false, reason: d.reason ?? String(r.status) }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}

export async function checkName(lang: string, name: string): Promise<NameCheck | null> {
  try {
    const r = await fetch(`/${lang}/tg/api/domain?name=${encodeURIComponent(name)}`, { cache: "no-store" })
    const d = (await r.json()) as Answer & Partial<NameCheck>
    return d.ok && typeof d.free === "boolean" ? { free: d.free, reason: d.reason, suggestions: d.suggestions } : null
  } catch { return null }
}

export async function domainAct(lang: string, act: "rename" | "attach" | "detach", name = ""): Promise<Answer> {
  try {
    const r = await fetch(`/${lang}/tg/api/domain`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act, name }) })
    return (await r.json()) as Answer
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}
