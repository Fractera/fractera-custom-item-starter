import path from "node:path"
import type { NextConfig } from "next"

// The node starts this site with the standalone server: it reads PORT and HOSTNAME
// from the environment, which is exactly how the node assigns a port. `next start`
// refuses to run with `output: standalone`, so the passport names the server file.
//
// The ROOT IS THIS FOLDER, named explicitly. Inside a node the site lives in
// WEB4-ITEMS/core/root, and Next, seeing the node's lockfile above, took the node for
// the project root and tried to compile the node's own proxy.ts.
const root = path.resolve(__dirname)

const nextConfig: NextConfig = {
  output: "standalone",
  // 280-9: the node builds this site into a NEIGHBOUR folder (.next-a / .next-b) while the running
  // build keeps serving — no downtime. Unset, it is the usual .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  outputFileTracingRoot: root,
  // 314-2: данные страниц (JSON дерева) едут в standalone-сборку — запасной источник, когда `ELEMENT_DIR` не задан.
  outputFileTracingIncludes: {
    '/**': ['./app/**/_data/*.json', './app/**/_pages/**/*.json', './app/**/_projects/**/*.json'],
    // 458-3: шрифт сниппетов читается с диска (lib/snippet/render.mjs), сборщик сам его не находит.
    '/[lang]/**': ['./node_modules/@fontsource/inter/files/inter-*-normal.woff'],
  },
  turbopack: { root },
  serverExternalPackages: ["better-sqlite3"],

  // Old addresses live in other people's bookmarks: they answer with a permanent
  // redirect, not a 404.
  async redirects() {
    return [
      { source: "/:lang/architecture", destination: "/:lang/m2m", permanent: true },
      { source: "/:lang/architecture/index.md", destination: "/:lang/m2m/index.md", permanent: true },
      // The architect pages live in the node's core (280), on its own address. The installer
      // writes that address into ARCHITECT_URL; without it the link has nowhere to go and
      // no rule is made, so the page answers 404 instead of pointing at a wrong host.
      ...(process.env.ARCHITECT_URL
        ? [{ source: "/:lang/architect/:path*", destination: process.env.ARCHITECT_URL.replace(/\/+$/, "") + "/:lang/architect/:path*", permanent: false }]
        : []),
    ]
  },

  // A page is never shown from a browser's old copy without asking the server (Roma, 2026-12-15 01:42, a screenshot of a naked
  // matter page: «А у меня такой ужас»). Next sends a page its CDN header — `s-maxage=…, stale-while-revalidate=<a year>` — and the
  // browser obeys it too: his phone showed its own copy from before a deploy, whose CSS and JS that deploy had deleted. So every HTML
  // document goes out `private, no-cache`: the browser asks first (an unchanged page answers 304, cheap), no shared cache keeps it (a
  // Mini App page names a person's matter). Only documents — a request that accepts text/html; the build's files keep Next's own
  // `immutable`. Next writes its header only when none is set (next/dist/server/send-payload.js), so this one stands.
  async headers() {
    return [
      { source: "/:path*", has: [{ type: "header", key: "accept", value: ".*text/html.*" }], headers: [{ key: "Cache-Control", value: "private, no-cache" }] },
    ]
  },

  // The build moment is computed once, here: `/api/health` reports when the site
  // was BUILT, not when the process started.
  env: {
    NEXT_PUBLIC_BUILT_AT: new Date().toISOString(),
  },
}

export default nextConfig
