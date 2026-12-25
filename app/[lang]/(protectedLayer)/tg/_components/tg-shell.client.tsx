"use client"
// @local — the frame of this element's Telegram Mini App (node step 789): the top bar with ☰ and the left drawer — the menu's two
// modes and its categories opening downward. Bound to the /tg branch; the menu comes from `_data/menu.json` through `_libs/tg-menu.ts`.
// 910-7 (Roma, Telegram 3488: «вынес кнопку с названием Ваш сайт • Приложение в отдельную раскрывающуюся группу, выше чем группы которая
// начинается с вкладки проекта»): a group with `collapsible` folds under its own row — the site and «Строительство»; the drawer's foot
// button «Открыть сайт» moved into it.

import { TgGoing } from "@/components/tg/tg-going.client"
import Link from "@/components/tg/tg-link.client"
import { usePathname } from "next/navigation"
import { createContext, type ReactNode, useContext, useState } from "react"
import { AppWindow, Boxes, CalendarClock, CalendarDays, ChevronDown, ChevronRight, Circle, CircleHelp, CreditCard, Folder, Globe, Hammer, House, Inbox, LayoutGrid, type LucideIcon, MapPin, Menu, Network, PenLine, Plus, Send, Settings, Star, Store, Users, Wallet } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { TILE, toneOf } from "@/components/tg/tg-tone"
import type { TgGroup, TgItem, TgMode, TgUi } from "../_libs/tg-menu"

// The owner, 2026-11-18 (Telegram 741–743): «мне нужен интерфейс в котором … шаги могут открываться вниз … папка проекты … папка
// авторы» · «верхнее меню … рабочее пространство для собственных проектов … А2А web4 взаимодействия» · «подписки с выпадающим
// списком. И крон автоматизация». Design (interface-design): one hand on a phone, Telegram's own settings lists as the native feel; the
// current page is the focal point (muted fill + a primary bar); rows 56 px, children 44 px; depth by borders only; tokens only.
const ICONS: Record<string, LucideIcon> = { home: House, card: CreditCard, calendar: CalendarDays, clock: CalendarClock, grid: LayoutGrid, element: Boxes, settings: Settings, help: CircleHelp, store: Store, inbox: Inbox, star: Star, wallet: Wallet, folder: Folder, pen: PenLine, network: Network, globe: Globe, hammer: Hammer, "app-window": AppWindow, "map-pin": MapPin, send: Send, users: Users }

// 821: a screen draws its own head (the large title with ☰ beside it, `tg-head.client.tsx`); the head opens the drawer through this.
const MenuCtx = createContext<{ open: () => void; label: string }>({ open: () => {}, label: "" })
export const useTgMenu = () => useContext(MenuCtx)
const ROW = "relative flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 text-foreground transition-colors hover:bg-muted/60"
const CURRENT = "bg-muted before:absolute before:inset-y-3.5 before:left-0 before:w-[3px] before:rounded-full before:bg-primary"
/** The rows that open under a category or a folding group, and the line they hang from. */
const CHILD = "flex min-h-11 items-center gap-2.5 rounded-[10px] px-2.5 text-[15px] text-foreground hover:bg-muted/60"
const BRANCH = "mb-1.5 ml-[29px] flex flex-col border-l border-border pl-[19px]"

type Props = { lang: string; siteName: string; modes: TgMode[]; common: TgItem[]; ui: TgUi; children: ReactNode }

export function TgShell({ lang, siteName, modes, common, ui, children }: Props) {
  const path = usePathname() ?? ""
  const base = `/${lang}/tg`
  const slug = path.startsWith(base) ? path.slice(base.length).replace(/^\/+|\/+$/g, "") : ""
  // 757: the common items are outside every mode — opening one keeps the mode the person chose
  const owner = (m: TgMode) => m.groups.some((g) => g.items.some((it) => it.slug === slug || it.children?.some((c) => c.slug === slug)))
  const [mode, setMode] = useState(() => (modes.find(owner) ?? modes[0])?.id ?? "")
  const [open, setOpen] = useState(false)
  const all = [...modes.flatMap((m) => m.groups.flatMap((g) => g.items)), ...common]
  const current = all.flatMap((it) => [it, ...(it.children ?? [])]).find((it) => it.slug === slug)
  const active = modes.find((m) => m.id === mode) ?? modes[0]
  const href = (s: string) => (s ? `${base}/${s}` : base)
  /** 848: a `nav` item's real page of this element (`/` — its site's home); a screen of /tg otherwise. */
  const to = (it: TgItem) => (it.href ? (it.href === "/" ? `/${lang}` : `/${lang}${it.href}`) : href(it.slug))
  // 848: a `nav` item opens this element's real page (`/<lang><href>`) — the person acts there, by role; a screen of /tg otherwise.
  const row = (it: TgItem) => it.children ? <Category href={href} item={it} key={it.slug} onGo={() => setOpen(false)} slug={slug} /> : (
    <Link className={cn(ROW, it.slug === slug && CURRENT)} href={to(it)} key={it.slug} onClick={() => setOpen(false)}>
      <Tile icon={it.icon} on={it.slug === slug} />
      <span className="flex min-w-0 flex-col">
        <span className="font-medium text-[15px] leading-tight">{it.title}</span>
        {it.hint ? <span className="truncate text-[13px] text-muted-foreground leading-snug">{it.hint}</span> : null}
      </span>
    </Link>
  )

  return (
    <MenuCtx.Provider value={{ open: () => setOpen(true), label: ui.open }}>
    <div className="group/shell flex min-h-dvh flex-col" data-block="tg-shell">
      <div className="flex-1" data-block="tg-screen"><TgGoing>{children}</TgGoing></div>
      <Sheet onOpenChange={setOpen} open={open}>
        {/* 821: the bar stays only for a screen without its own head (a page the agent made as plain content). 1013-4: it comes after the screen and
            stands before it (`order-first`): coming first, it was painted for a moment above a screen whose head had not arrived yet */}
        <div className="order-first sticky top-0 z-10 flex h-14 items-center gap-1 border-b border-border bg-[var(--tg-page)] px-2 group-has-[[data-tg-head]]/shell:hidden" data-block="tg-bar">
          <SheetTrigger aria-label={ui.open} className="grid size-11 place-items-center rounded-xl text-foreground hover:bg-muted">
            <Menu className="size-5" />
          </SheetTrigger>
          <span className="truncate font-semibold text-[17px] tracking-tight">{current?.title ?? siteName}</span>
        </div>
        <SheetContent className="flex w-[316px] max-w-[85vw] flex-col gap-0 p-0" side="left">
          <SheetHeader className="flex-row items-center gap-3 border-b border-border px-4 py-3 text-left" data-block="tg-drawer-head">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-semibold text-primary-foreground">{siteName.slice(0, 1).toUpperCase()}</span>
            <span className="flex min-w-0 flex-col">
              <SheetTitle className="truncate text-base">{siteName}</SheetTitle>
              <SheetDescription className="text-[13px]">{ui.role}</SheetDescription>
            </span>
          </SheetHeader>
          {modes.length > 1 ? (
            <Tabs data-block="hzcdx" className="px-3 pt-3" onValueChange={setMode} value={active?.id}>
              <TabsList aria-label={ui.modes} className="h-11 w-full">
                {modes.map((m) => <TabsTrigger className="h-9 whitespace-nowrap" key={m.id} value={m.id}>{m.title}</TabsTrigger>)}
              </TabsList>
            </Tabs>
          ) : null}
          <nav className="flex-1 overflow-y-auto px-2 pb-2" data-block="tg-drawer-nav">
            {active?.groups.map((g, gi) => g.collapsible ? (
              <Fold group={g} key={`${active.id}-${gi}`} onGo={() => setOpen(false)} slug={slug} to={to} />
            ) : (
              <div className="pt-2" data-block="tg-drawer-group" key={`${active.id}-${gi}`}>
                {g.title ? <p data-block="vjboq" className="px-3 pt-2 pb-1.5 font-semibold text-[11px] text-muted-foreground uppercase tracking-wider">{g.title}</p> : null}
                {g.items.map(row)}
              </div>
            ))}
            {/* 757 (the owner: «Подписки, крон автоматизации, настройки элемента должны существовать снаружи вкладки мои проекты и
                находиться на одном уровне с мои проекты и a2a web4»): the common items, under a line, in every mode */}
            {common.length ? <div className="mt-2 border-t border-border pt-2" data-block="tg-drawer-common">{common.map(row)}</div> : null}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
    </MenuCtx.Provider>
  )
}

function Tile({ icon, on }: { icon: string; on: boolean }) {
  const I = ICONS[icon] ?? Circle
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-[10px] text-(--tg-tile-fg)", TILE[toneOf(icon)], on && "shadow-[0_0_0_2px_var(--tg-card),0_0_0_4px_var(--ring)]")}><I className="size-5" /></span>
}

/** A category opens downward: its own things (projects, authors, services) and the line that adds one. */
function Category({ item, slug, href, onGo }: { item: TgItem; slug: string; href: (s: string) => string; onGo: () => void }) {
  const kids = item.children ?? []
  const inside = item.slug === slug || kids.some((c) => c.slug === slug)
  const [open, setOpen] = useState(inside)
  return (
    <Collapsible data-block="tg-drawer-category" onOpenChange={setOpen} open={open}>
      <CollapsibleTrigger className={cn(ROW, "w-full text-left", item.slug === slug && CURRENT)}>
        <Tile icon={item.icon} on={open} />
        <span className="min-w-0 flex-1 font-medium text-[15px] leading-tight">{item.title}</span>
        {/* 918 (Roma, Telegram 4113): no count here — the number of sections told nothing, a live count would cost a request on every opening */}
        {open ? <ChevronDown className="size-[18px] text-muted-foreground" /> : <ChevronRight className="size-[18px] text-muted-foreground" />}
      </CollapsibleTrigger>
      <CollapsibleContent data-block="dx0li" className={BRANCH}>
        {kids.map((c) => (
          <Link className={cn(CHILD, c.slug === slug && "bg-muted font-medium")} href={href(c.slug)} key={c.slug} onClick={onGo}>
            <span className={cn("size-1.5 shrink-0 rounded-full bg-muted-foreground", c.slug === slug && "bg-primary")} />
            <span className="min-w-0 flex-1 truncate">{c.title}</span>
            {c.note ? <span className="text-[13px] text-muted-foreground">{c.note}</span> : null}
          </Link>
        ))}
        <Link className="flex min-h-11 items-center gap-2.5 rounded-[10px] px-2.5 text-[15px] text-muted-foreground hover:bg-muted/60" href={href(item.slug)} onClick={onGo}>
          <Plus className="size-4" />
          <span className="truncate">{item.add ?? item.title}</span>
        </Link>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** 910-7: a group that folds under its own row — «Ваш сайт • Приложение»: open while the person is on one of its screens. */
function Fold({ group, slug, to, onGo }: { group: TgGroup; slug: string; to: (it: TgItem) => string; onGo: () => void }) {
  const [open, setOpen] = useState(() => group.items.some((it) => it.slug === slug))
  return (
    <Collapsible className="pt-2" data-block="tg-drawer-fold" onOpenChange={setOpen} open={open}>
      <CollapsibleTrigger className={cn(ROW, "w-full text-left")}>
        <Tile icon={group.icon ?? "circle"} on={open} />
        <span className="min-w-0 flex-1 font-medium text-[15px] leading-tight">{group.title}</span>
        {open ? <ChevronDown className="size-[18px] text-muted-foreground" /> : <ChevronRight className="size-[18px] text-muted-foreground" />}
      </CollapsibleTrigger>
      <CollapsibleContent className={BRANCH} data-block="tg-drawer-fold-items">
        {group.items.map((it) => {
          const I = ICONS[it.icon] ?? Circle
          return (
            <Link className={cn(CHILD, it.slug === slug && "bg-muted font-medium")} href={to(it)} key={it.slug} onClick={onGo}>
              <I aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{it.title}</span>
            </Link>
          )
        })}
      </CollapsibleContent>
    </Collapsible>
  )
}
