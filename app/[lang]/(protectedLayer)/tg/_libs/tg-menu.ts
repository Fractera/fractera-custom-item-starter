// The menu of this element's Telegram Mini App in ONE language (node step 789): `_data/menu.json` keeps every language; the layout
// (server) picks the person's here, so the drawer island never ships the other languages (check:lang-delivery). The same file is read
// by the door GET /api/tg-menu for the core's «Working process» (node step 790) — one menu, two windows.
import menu from "../_data/menu.json"

type Words = { en: string; [lang: string]: string }
type RawChild = { slug: string; title: Words; note?: Words }
type RawItem = { slug: string; kind?: string; href?: string; icon?: string; title: Words; hint?: Words; children?: RawChild[]; add?: Words; rows?: string[] }
type RawGroup = { id?: string; title?: Words; icon?: string; collapsible?: boolean; items: RawItem[] }
type RawMenu = { ui: Record<string, Words>; modes: Array<{ id: string; title: Words; groups: RawGroup[] }>; common?: RawItem[] }

export type TgChild = { slug: string; title: string; note: string | null }
/** 848: `kind` — what the item is for (`check:tg-menu`); `href` — a `nav` item's real page of this element, opened as it is. */
export type TgItem = { slug: string; kind: string | null; href: string | null; icon: string; title: string; hint: string | null; children: TgChild[] | null; add: string | null }
/** 910-7: a group may fold under its own row (`collapsible`, its `icon` and `title`) — «Ваш сайт • Приложение», `id: site`. */
export type TgGroup = { id: string | null; title: string | null; icon: string | null; collapsible: boolean; items: TgItem[] }
export type TgMode = { id: string; title: string; groups: TgGroup[] }
export type TgUi = { open: string; close: string; role: string; modes: string }

const pick = (w: Words | undefined, lang: string): string | null => (w ? w[lang] || w.en : null)

/** The menu and the shell's words for one language; a missing translation falls back to English. `common` — the items outside the
 *  modes, on the same level as them (the owner, Telegram 757): subscriptions, cron, the element's settings, help. */
export function tgMenu(lang: string): { modes: TgMode[]; common: TgItem[]; ui: TgUi } {
  const raw = menu as unknown as RawMenu
  const ui = Object.fromEntries(Object.entries(raw.ui).map(([k, w]) => [k, pick(w, lang) ?? ""])) as TgUi
  const item = (it: RawItem): TgItem => ({
    slug: it.slug,
    kind: typeof it.kind === "string" ? it.kind : null,
    href: typeof it.href === "string" && it.href.startsWith("/") ? it.href : null,
    icon: it.icon ?? "circle",
    title: pick(it.title, lang) ?? it.slug,
    hint: pick(it.hint, lang),
    children: it.children ? it.children.map((c) => ({ slug: c.slug, title: pick(c.title, lang) ?? c.slug, note: pick(c.note, lang) })) : null,
    add: pick(it.add, lang),
  })
  const modes = raw.modes.map((m) => ({
    id: m.id,
    title: pick(m.title, lang) ?? m.id,
    groups: m.groups.map((g) => ({
      id: typeof g.id === "string" ? g.id : null,
      title: pick(g.title, lang),
      icon: typeof g.icon === "string" ? g.icon : null,
      collapsible: g.collapsible === true,
      items: g.items.map(item),
    })),
  }))
  return { modes, common: (raw.common ?? []).map(item), ui }
}

/** 950-4: `{ <screen>: <the item it opens from> }` — an item's `rows` are the screens its own screen opens (the rows of «Строительство»,
 *  «Ключи» of «Настройки»); Telegram's Back on such a screen leads to that item, not home (`lib/tg-back.mjs`). `check:tg-menu` holds the
 *  shape; a malformed entry is skipped here. */
export function tgUnder(): Record<string, string> {
  const raw = menu as unknown as RawMenu
  const items = [...raw.modes.flatMap((m) => m.groups.flatMap((g) => g.items)), ...(raw.common ?? [])]
  const under: Record<string, string> = {}
  for (const it of items) for (const row of Array.isArray(it.rows) ? it.rows : []) {
    if (typeof row === "string" && /^[a-z0-9][a-z0-9-]*$/.test(row) && it.slug) under[row] = it.slug
  }
  return under
}
