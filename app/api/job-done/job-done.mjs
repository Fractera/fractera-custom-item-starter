// The work of the door POST /api/job-done (core step 1011-4): an instrument of this node — the mail, the browser — says that a job it carries for this element ended: `{ key }`.
// 🔒 Nothing in the call is believed, no result is taken from it: the engine only asks that instrument about this job sooner. A call that is lost costs minutes, the next look finds the same.
// Pure: no request, no key — route.ts gives `look`.
const KEY = /^[A-Za-z0-9-]{1,80}$/

/** @param {any} input @param {unknown} caller @param {{ look?: (key: string) => Promise<boolean> }} [io] */
export async function handle(input, caller, { look = async () => false } = {}) {
  if (!caller) return { status: 401, body: { error: 'bad_key', reason: 'no key of this node' } }
  if (!KEY.test(String(input?.key ?? ''))) return { status: 422, body: { error: 'bad_input', reason: '{ key: "<the job\'s own key>" }' } }
  return { status: 200, body: { ok: true, known: await look(input.key) } }
}
