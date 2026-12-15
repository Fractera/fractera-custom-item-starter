// The contract every ARTIFACT tool of this element keeps (node step 912-7): the artifact's screen hands these props to the tool the
// artifact's row names, through the generated registry `kinds.generated.ts` (scripts/artifact-kinds.mjs). The kit's tools declare the
// same shape in their own types (the core's `artifact-markdown`); a kind this element bears (`npm run tool:new -- <name> --artifact`)
// exports by default a component taking exactly these props.
import type { ComponentType } from "react"

/** One artifact as its screen hands it to the tool: the row of `tg_artifacts` (lib/projects/artifacts.mjs), its body in the tool's own
 *  format (Markdown for the kit's kind, anything a tool of this element reads — JSON, code, CSV — for its own). */
export type ArtifactView = { id: string; tool: string; version: string; title: string; body: string; updatedAt: number }

/** `mediaUrl(id)` — the Mini App's locked door for a picture of this element's storage (`media:<id>` in the body). `article` (975) — the
 *  artifact is the text of a page of its own: the kit's Markdown then draws its sections as the page's h2 with their addresses. */
export type ArtifactProps = { artifact: ArtifactView; lang: string; mediaUrl?: (id: string) => string; className?: string; article?: boolean }

/** 975: what an article has beside its text — the questions that close it and its cover: for the owner's screens the storage id of the
 *  matter's drawing, null — not drawn yet. */
export type ArtifactQuestion = { q: string; a: string }
export type ArtifactArticleView = ArtifactView & { faq: ArtifactQuestion[]; cover: string | null }

/** A kind of the registry: its tool's version and title, and the view loaded only when an artifact of it is opened. */
export type ArtifactKind = { version: string; title: { en: string; ru: string }; View: ComponentType<ArtifactProps> }
