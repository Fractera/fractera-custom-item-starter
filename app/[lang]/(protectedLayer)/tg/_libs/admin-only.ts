import type { NextRequest } from "next/server"
import { getSession, type AppSession } from "@/lib/auth/get-session"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"

/** The lock of the Mini App's doors (node step 821): the admin category — the architect and this element's own admin
 *  (`lib/roles.ts` → PROTECTED_GROUP_ROLES.admin), the same as the branch's pages; a guest 401, another role 403. */
export async function adminOfMiniApp(req: NextRequest): Promise<200 | 401 | 403> {
  return (await adminSessionOfMiniApp(req)).status
}

/** 968-A3: the same lock with the session it read — for a door that writes in the person's name (the author comes from here). */
export async function adminSessionOfMiniApp(req: NextRequest): Promise<{ status: 200 | 401 | 403; session: AppSession | null }> {
  const s = await getSession(req)
  if (!s) return { status: 401, session: null }
  const admin = (s.roles ?? []).some((r) => (PROTECTED_GROUP_ROLES.admin as readonly string[]).includes(r))
  return { status: admin ? 200 : 403, session: admin ? s : null }
}

/** 944-4 (core step 944, Roma 206): who looks — the node's architect, or this element's own admin (an invited person). An invited person on
 *  the node's subscription is never sent to the main agent: «the architect already knows». */
export async function viewerOfMiniApp(req: NextRequest): Promise<"architect" | "admin" | null> {
  const s = await getSession(req)
  if (!s) return null
  return (s.roles ?? []).includes("architect") ? "architect" : "admin"
}

/** 972-3: a press came from a page of this very site — its `Origin` names the address the page was asked at (an agent's command or
 *  another site never carries it). The same rule as the artifact's door (912-7). */
export function fromOwnPage(req: NextRequest): boolean {
  const origin = req.headers.get("origin")
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  if (!origin || !host) return false
  try { return new URL(origin).host === host } catch { return false }
}
