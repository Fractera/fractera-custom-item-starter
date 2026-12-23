"use client"

// @local — the code of these two windows loads with them only (core step 995-2, the reason — the same file of «Ключи»); the map's library comes
// later still, when a map is on the screen (components/maps/street-map.client.tsx). Bound to this widget.
import dynamic from "next/dynamic"

export const TgPlaceNewLazy = dynamic(() => import("./place.client").then((m) => m.TgPlaceNew))
export const TgPlaceAddLazy = dynamic(() => import("./new.client").then((m) => m.TgPlaceAdd))
