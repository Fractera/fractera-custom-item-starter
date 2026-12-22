"use client"

// @local — this screen's code loads with this screen only (core step 995-2; Roma, Telegram 3467: «мини приложение открывается все
// дольше и дольше … ленивую загрузку?»): Turbopack puts what a server file imports into the entry of EVERY screen of the Mini App's one
// route; a dynamic import on the client side is a chunk of its own, and the server still renders the screen. Bound to this widget.
import dynamic from "next/dynamic"

export const TgDeployLazy = dynamic(() => import("./deploy.client").then((m) => m.TgDeploy))
