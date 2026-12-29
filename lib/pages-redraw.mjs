// THE DRAWN PAGES ARE THROWN AWAY FROM OUTSIDE THE SERVER (node step 314-2; core step 1036-5). A command is another process than the server that keeps the pages: it knocks on the element's own door
// `POST /api/revalidate` on this machine, and the next visit draws every page anew. `npm run pages:refresh` — after a change of the texts; `npm run clock -- set` — the pages carry their person's clock.
// 🔒 The key goes in the header, never in the address: there it would stay in histories, journals and `Referer`. `AUTH_SECRET` is no key here ever: the sessions are signed with it.
/** @param {Record<string, string | undefined>} env `PORT`, `REVALIDATE_SECRET` @param {typeof fetch} [fetchImpl] @returns {Promise<{ ok: boolean, url: string, said: string }>} `said` — the door's answer, or why there is none */
export async function redrawPages(env, fetchImpl = fetch) {
  const url = `http://127.0.0.1:${env.PORT?.trim() || '3000'}/api/revalidate`, key = env.REVALIDATE_SECRET?.trim()
  try {
    const r = await fetchImpl(url, { method: 'POST', headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(8000) })
    return { ok: r.ok, url, said: r.ok ? String(r.status) : `${r.status} ${(await r.text()).slice(0, 200)}` }
  } catch (e) {
    return { ok: false, url, said: `${e instanceof Error ? e.message : e}` }
  }
}
