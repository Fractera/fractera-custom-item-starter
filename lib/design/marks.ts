// A skill's readable name from its mark (core step 950-3): the catalog's `owner/repo@skill`, the node's base `skill:<source>:<skill>`,
// a person's own skill — its mark as it is.

export function nameOfMark(mark: string | null | undefined): string | null {
  if (!mark) return null
  if (mark.includes("@")) return mark.slice(mark.lastIndexOf("@") + 1)
  if (mark.startsWith("skill:")) return mark.slice(mark.lastIndexOf(":") + 1)
  return mark
}
