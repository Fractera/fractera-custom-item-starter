"use client"

// @local — this screen's code loads with this screen only (core step 995-2, the reason — the same file of «Ключи»). Bound to this widget.
import dynamic from "next/dynamic"

export const TgRoadLazy = dynamic(() => import("./road.client").then((m) => m.TgRoad))
