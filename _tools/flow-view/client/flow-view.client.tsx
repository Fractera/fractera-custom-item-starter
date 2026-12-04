"use client"
// @part tool-flow-view — a tree of items drawn as a diagram: boxes and the lines between them, moved and zoomed by the fingers (node
// step 912-3; Roma, Telegram 3570: «в случае если задача больше чем один уровень запустить … React Flow»). It knows nothing of where
// it stands: the items and their words come in, an icon per item may come in; nothing goes out. React Flow (`@xyflow/react`, already a
// dependency of the core and the templates) is heavy — a caller loads this file lazily, only when there is a tree to draw.

import "@xyflow/react/dist/base.css"
import { Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react"
import { useMemo, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { layoutTree, type FlowItem, type FlowTone } from "../types/flow-view"

type CardData = { title: string; meta: string | null; tone: FlowTone; icon: ReactNode }
type CardNode = Node<CardData, "card">

const TONE: Record<FlowTone, string> = { accent: "text-primary", muted: "text-muted-foreground", plain: "text-foreground" }

/** One box (NODE_W × NODE_H of the layout — w-37 h-18): the icon in the item's tone, two lines of its title, its short line. Lines
 *  arrive at its left side and leave from its right (the tree is laid left to right); the handles are invisible. */
function FlowCard({ data }: NodeProps<CardNode>) {
  return (
    <div className="flex h-18 w-37 flex-col justify-center gap-1 rounded-lg border bg-card px-2.5 text-card-foreground" data-block="flow-view-card">
      <Handle className="opacity-0" isConnectable={false} position={Position.Left} type="target" />
      <div className="flex items-start gap-2" data-block="flow-view-card-head">
        {data.icon ? <span className={cn("mt-0.5 shrink-0 [&_svg]:size-4", TONE[data.tone])} data-block="flow-view-card-icon">{data.icon}</span> : null}
        <span className="line-clamp-2 text-[length:var(--fs-small)] font-medium leading-snug" data-block="flow-view-card-title">{data.title}</span>
      </div>
      {data.meta ? <span className={cn("truncate text-xs text-muted-foreground", data.icon ? "pl-6" : null)} data-block="flow-view-card-meta">{data.meta}</span> : null}
      <Handle className="opacity-0" isConnectable={false} position={Position.Right} type="source" />
    </div>
  )
}

const NODE_TYPES = { card: FlowCard }

export function FlowView({ items, label, iconOf, className, fit = 0.8 }: {
  items: FlowItem[]
  /** What the diagram shows, for a screen reader. */
  label: string
  /** An icon per item (a status mark), drawn in the item's tone. */
  iconOf?: (item: FlowItem) => ReactNode
  /** The frame's size; a height is required by the diagram (default h-80). */
  className?: string
  /** The least zoom of the first view: a wider tree opens cut at its sides and centred — the fingers move it (default 0.8, readable). */
  fit?: number
}) {
  const { nodes, edges } = useMemo(() => {
    const byId = new Map(items.map((i) => [i.id, i]))
    const nodes: CardNode[] = layoutTree(items).map((p) => {
      const it = byId.get(p.id)!
      return { id: p.id, type: "card", position: { x: p.x, y: p.y }, data: { title: it.title, meta: it.meta ?? null, tone: it.tone ?? "plain", icon: iconOf?.(it) ?? null } }
    })
    const edges: Edge[] = items.filter((i) => i.parent && byId.has(i.parent) && i.parent !== i.id).map((i) => ({
      id: `${i.parent}>${i.id}`, source: i.parent!, target: i.id, type: "smoothstep",
      className: i.tone === "accent" ? "[--xy-edge-stroke:var(--primary)]" : undefined,
    }))
    return { nodes, edges }
  }, [items, iconOf])

  return (
    <div aria-label={label} className={cn("h-80 w-full [--xy-edge-stroke:color-mix(in_oklab,var(--muted-foreground)_55%,transparent)]", className)} data-block="flow-view" role="figure">
      <ReactFlow
        edges={edges}
        elementsSelectable={false}
        fitView
        fitViewOptions={{ padding: 0.1, minZoom: fit, maxZoom: 1 }}
        maxZoom={1.5}
        minZoom={0.3}
        nodeTypes={NODE_TYPES}
        nodes={nodes}
        nodesConnectable={false}
        nodesDraggable={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
        zoomOnDoubleClick={false}
        zoomOnScroll={false}
      />
    </div>
  )
}
