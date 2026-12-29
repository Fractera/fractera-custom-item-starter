// The maps' words that code says outside the screen (core step 996, part 1): the size of an area, the message «Карта … загружена» in the
// element's own chat, and the button that opens the screen with the place filled in. `en` base, `ru`; the screen's own words —
// `tg/_widgets/dynamic/widget-dynamic-tg-maps/ui.i18n.ts`. Pure: the browser reads it too.
const WORDS = {
  ru: {
    locale: 'ru-RU', mb: '{n} МБ', less: 'меньше 1 МБ', open: '🗺 Открыть карты', load: '🗺 Загрузить карту',
    ready: '🗺 Карта «{name}» загружена, {size}. Её рисует твой узел: чужой сервис не видит, что ты ищешь.',
    readyBare: '🗺 Карта «{name}» загружена. Её рисует твой узел: чужой сервис не видит, что ты ищешь.',
    failed: '🗺 Карта «{name}» не загрузилась: {why}. Загрузить снова можно на том же экране.',
    why: { 'too-big': 'на компьютере не хватает места или памяти', network: 'пропал интернет', other: 'что-то пошло не так' },
  },
  en: {
    locale: 'en-GB', mb: '{n} MB', less: 'under 1 MB', open: '🗺 Open the maps', load: '🗺 Load the map',
    ready: '🗺 The map «{name}» is loaded, {size}. Your own node draws it: no outside service sees what you look for.',
    readyBare: '🗺 The map «{name}» is loaded. Your own node draws it: no outside service sees what you look for.',
    failed: '🗺 The map «{name}» did not load: {why}. The same screen loads it again.',
    why: { 'too-big': 'the computer has too little disk or memory', network: 'the internet went away', other: 'something went wrong' },
  },
}
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))

/** «26 МБ» — whole megabytes of a million bytes, as every phone counts them; null — the size is not known. Pure. */
export function sizeWords(bytes, lang) {
  if (!Number.isFinite(bytes) || bytes <= 0) return null
  const w = of(lang)
  const mb = Math.round(bytes / 1_000_000)
  return mb < 1 ? w.less : fill(w.mb, { n: new Intl.NumberFormat(w.locale).format(mb) })
}

/** The engine's reason in the person's words; a word nobody taught us — «что-то пошло не так», never the code itself. Pure. */
export function whyWords(why, lang) {
  const w = of(lang).why
  if (/big|room|space|memory/.test(String(why))) return w['too-big']
  if (/net|offline|timeout|source|download|http/.test(String(why))) return w.network
  return w.other
}

/** @param {string} lang @param {string | null} [find] */
export const mapsHref = (lang, find = null) => `/${lang}/tg/maps${find ? `?find=${encodeURIComponent(find)}` : ''}`

/** An area ended — the message for whoever pressed «Загрузить», with the button into the screen. Pure. */
export function mapsMessage(a, lang) {
  const w = of(lang)
  const size = sizeWords(a.bytes, lang)
  const text = a.state === 'ready' ? fill(size ? w.ready : w.readyBare, { name: a.name, size }) : fill(w.failed, { name: a.name, why: whyWords(a.why, lang) })
  return { text, buttons: [{ label: w.open, href: mapsHref(lang) }] }
}

/** The button under an answer that needs a map nobody loaded: the screen opens with the place filled in; the person sees the weight and presses. */
export const loadButton = (lang, find = null) => ({ label: of(lang).load, href: mapsHref(lang, find) })
