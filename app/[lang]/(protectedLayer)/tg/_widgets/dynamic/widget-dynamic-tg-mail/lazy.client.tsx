"use client"

// @local — this screen's code loads with this screen only (core step 995-2, as its neighbours do). Bound to this widget.
import dynamic from "next/dynamic"

export const TgMailLazy = dynamic(() => import("./mail.client").then((m) => m.TgMail))
