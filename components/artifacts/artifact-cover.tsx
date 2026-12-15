// @part artifact-cover — the drawn cover of an artifact's article, two to one (node step 975): the same frame on the public page, on the
// private one and in the Mini App. Its size is named, so the text under it never jumps; it is the first picture of the page, so it is asked
// for at once. No hook and no state — it stands in a server page and in a client screen alike.
import { cn } from "@/lib/utils"

export function ArtifactCover({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <figure className={cn("overflow-hidden rounded-2xl border border-border", className)} data-block="artifact-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the element's own storage made by its own route, not a file of /public */}
      <img alt={alt} className="block h-auto w-full" fetchPriority="high" height={630} src={src} width={1260} />
    </figure>
  )
}
