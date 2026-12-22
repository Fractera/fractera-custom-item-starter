// The work of the door POST /api/maps-ready (core step 996, the cabin's part 1): the node's maps engine says that an area it loads for this
// element ended — `{ area, state: 'ready' | 'failed', why }`. The person who pressed «Загрузить» hears it in the chat, once.
// 🔒 Nothing in the call is believed: `tell` asks the engine itself what ended (lib/maps/areas.mjs, heardReady), so a neighbour that calls with
// somebody's area changes nothing. Pure: no request, no key — route.ts gives `tell`.
const ID = /^[A-Za-z0-9._@-]{1,64}$/

/** @param {any} input @param {unknown} caller @param {{ tell?: () => Promise<string[]> }} [io] */
export async function handle(input, caller, { tell = async () => [] } = {}) {
  if (!caller) return { status: 401, body: { error: 'bad_key', reason: 'no key of this node' } }
  if (!ID.test(String(input?.area ?? '')) || !['ready', 'failed'].includes(input?.state)) {
    return { status: 422, body: { error: 'bad_input', reason: '{ area: "<its id>", state: "ready" | "failed", why? }' } }
  }
  return { status: 200, body: { ok: true, told: await tell() } }
}
