"use client"

// @local — this screen's code loads with this screen only (core step 995-2, the reason — the same file of «Ключи»); the map's library comes
// later still, when a map is on the screen (components/maps/street-map.client.tsx). Bound to this widget.
import dynamic from "next/dynamic"

export const TgMapsLazy = dynamic(() => import("./maps.client").then((m) => m.TgMaps))
