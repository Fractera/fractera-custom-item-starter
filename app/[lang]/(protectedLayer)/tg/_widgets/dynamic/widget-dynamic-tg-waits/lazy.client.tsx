"use client"

// @local — this screen's code loads with this screen only (core step 995-2, as its neighbours do). Bound to this widget.
import dynamic from "next/dynamic"

export const WaitsFeedLazy = dynamic(() => import("./feed.client").then((m) => m.WaitsFeed))
