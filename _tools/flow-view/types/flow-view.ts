// The flow view's material and its layout (node step 912-3). Pure: no React, no Flow — the shape a caller hands in and the places a
// tidy top-down tree gives each item. Roma, Telegram 3570: «в случае если задача больше чем один уровень запустить … React Flow».

/** How an item is drawn: `accent` — the one that moves now, `muted` — not yet, `plain` — the rest. */
export type FlowTone = "plain" | "accent" | "muted"

/** One box of the flow: its words and the item above it. */
export type FlowItem = {
  id: string
  /** The item above it; null (or an id that is not among the items) — a root. */
  parent: string | null
  title: string
  /** A short line under the title — a date, a state. */
  meta?: string | null
  tone?: FlowTone
}

export type FlowPlace = { id: string; x: number; y: number; depth: number }

export const NODE_W = 148
export const NODE_H = 72
/** Across: from a box to the boxes of the next level (room for the elbows of the lines). */
const GAP_X = 36
/** Down: between two boxes of one level. */
const GAP_Y = 12
/** Deeper than this is a loop in the data, not a tree: the walk stops there. */
const DEPTH = 32

/** A tidy tree laid LEFT TO RIGHT — a phone is tall, not wide (912-3: a fork of six branches laid top-down did not fit a phone even at
 *  0.6): depth goes across, branches stack down; a parent centred beside its first and last child, siblings in the order given (the
 *  oldest on top), roots one under another. An item whose parent is unknown is a root; a loop is cut where it closes — every item gets
 *  exactly one place. */
export function layoutTree(items: FlowItem[]): FlowPlace[] {
  const ids = new Set(items.map((i) => i.id))
  const kids = new Map<string, FlowItem[]>()
  const roots: FlowItem[] = []
  for (const it of items) {
    if (it.parent && ids.has(it.parent) && it.parent !== it.id) kids.set(it.parent, [...(kids.get(it.parent) ?? []), it])
    else roots.push(it)
  }
  const seen = new Set<string>()
  const span = new Map<string, number>()
  const measure = (id: string, depth: number): number => {
    if (seen.has(id) || depth > DEPTH) return 0
    seen.add(id)
    const below = (kids.get(id) ?? []).map((k) => measure(k.id, depth + 1)).filter((h) => h > 0)
    const h = Math.max(NODE_H, below.reduce((a, b) => a + b, 0) + GAP_Y * Math.max(0, below.length - 1))
    span.set(id, h)
    return h
  }
  const places: FlowPlace[] = []
  const placed = new Map<string, FlowPlace>()
  /** Children first, then the parent centred beside its first and last child — it never leaves its own band, so no overlap. */
  const place = (id: string, top: number, depth: number) => {
    const h = span.get(id)
    if (h === undefined || placed.has(id)) return
    const at: FlowPlace = { id, x: depth * (NODE_W + GAP_X), y: top + (h - NODE_H) / 2, depth }
    placed.set(id, at)
    places.push(at)
    const below = (kids.get(id) ?? []).filter((k) => span.has(k.id) && !placed.has(k.id))
    const total = below.reduce((a, k) => a + (span.get(k.id) ?? 0), 0) + GAP_Y * Math.max(0, below.length - 1)
    let y = top + (h - total) / 2
    for (const k of below) {
      place(k.id, y, depth + 1)
      y += (span.get(k.id) ?? 0) + GAP_Y
    }
    const first = below.length ? placed.get(below[0].id) : undefined
    const last = below.length ? placed.get(below[below.length - 1].id) : undefined
    if (first && last) at.y = (first.y + last.y) / 2
  }
  let top = 0
  for (const r of roots) {
    const h = measure(r.id, 0)
    if (!h) continue
    place(r.id, top, 0)
    top += h + GAP_Y * 3
  }
  // an item left out by a loop (its parent chain closes on itself) still gets a place — never silently dropped
  for (const it of items) {
    if (placed.has(it.id)) continue
    const at: FlowPlace = { id: it.id, x: 0, y: top, depth: 0 }
    placed.set(it.id, at)
    places.push(at)
    top += NODE_H + GAP_Y * 3
  }
  return places
}
