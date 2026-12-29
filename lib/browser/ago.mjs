// When the browser was last really asked, in words a person reads at a glance (core step 1015; Roma, 2026-12-26, Telegram 4868, 4873: a white card is worth its hour). Pure.
import { hourOf } from '../chat/small-card.mjs'
import { theClock } from '../clock-window.mjs'

const NOW = { ru: 'только что', en: 'just now' }
/** «только что» · «3 минуты назад» · after an hour — the day and the hour themselves. @param {number} sec unix seconds @param {{ lang?: string, now?: number, zone?: string }} [how] */
export function agoOf(sec, { lang = 'ru', now = theClock().now(), zone } = {}) {
  const min = Math.floor((now - sec * 1000) / 60_000), l = lang === 'ru' ? 'ru' : 'en'
  if (min < 1) return NOW[l]
  return min < 60 ? new Intl.RelativeTimeFormat(l).format(-min, 'minute') : hourOf(sec * 1000, { lang: l, now, zone })
}
