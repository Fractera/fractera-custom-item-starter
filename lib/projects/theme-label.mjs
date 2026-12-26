// The name of a theme on its key in the strip of «Проекты» (core step 1017; Roma, 4823: at most ten characters and «…»). A stub of one or two letters a cut would leave goes too: «Знания и…», never «Знания и и…».
export const THEME_MAX = 10
/** @param {string} title */
export function themeLabel(title) {
  const t = String(title ?? '').replace(/\s+/g, ' ').trim(), all = [...t]
  if (all.length <= THEME_MAX) return t
  const cut = all.slice(0, THEME_MAX).join(''), at = cut.lastIndexOf(' '), stub = cut.length - at - 1
  return `${(all[THEME_MAX] !== ' ' && at > 0 && stub <= 2 ? cut.slice(0, at) : cut).trimEnd()}…`
}
