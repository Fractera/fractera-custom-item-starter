// THE STARTER-PAGE LETTER (core step 923; the owner of the node, 2026-12-07, Telegram 4393, 4396, 4398, his «Да» in card 4204a90f).
// His words: «через 15 минут после установки элемента … я бы остановился просто в проактивности это заодно создаст новому агенту
// паттерн». 15 minutes after this element's first start its clock sends this letter, by code and with no model, then puts one interest
// into this element's proactivity (`data/interests.json`, `npm run interests`); after that only proactivity speaks of it — never a
// calendar repeat. Three thoughts, in his order: look through the examples of what the element can do → the page is a stub, build your
// own in its place → one page that joins every link of a personal brand, so search engines and AI search tie the profile together.
// The opening follows the season of the server's clock (his: «долгими зимними вечерами … не подходит для тех кто активировал сайт летом»).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** The home page is still the template's stub: its `meta.json` waits for a design (`awaitingDesign`). Unreadable → not a stub. */
export function stubStillThere(dir) {
  try {
    const meta = JSON.parse(readFileSync(join(dir, 'app', '[lang]', '(publicLayer)', '_data', 'meta.json'), 'utf8'))
    return meta?.awaitingDesign === true
  } catch {
    return false
  }
}

/** winter | spring | summer | autumn by the month of `now` (the northern half of the world — the node's people today). */
export function seasonOf(now = new Date()) {
  const m = now.getMonth()
  return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'
}

const EVENING = {
  ru: {
    winter: 'долгим зимним вечером за чашкой горячего какао',
    spring: 'каким-нибудь тёплым весенним вечером',
    summer: 'летним вечером на веранде, со стаканом холодного лимонада',
    autumn: 'осенним вечером под шум дождя, с чашкой чая',
  },
  en: {
    winter: 'on a long winter evening with a cup of hot cocoa',
    spring: 'on some warm spring evening',
    summer: 'on a summer evening on the porch with a glass of cold lemonade',
    autumn: 'on an autumn evening with the rain outside and a cup of tea',
  },
}

const LETTER = {
  ru: (evening, address) => [
    'Кстати, если позволите, пару слов о вашей стартовой странице 🙂',
    `${address ? `На ней (${address}) ` : 'На ней '}собраны десятки примеров того, что умеет ваш элемент. Может быть, ${evening} вы посмотрите их все и придумаете, как сделать свою жизнь по-настоящему интерактивной. Они помогут вдохновиться на ваш лучший продукт — или просто сделают лучше каждый ваш день.`,
    'Но важнее другое. На самом деле это заглушка: её стоит удалить и построить на её месте свой сайт. Портфолио, страничка с лучшими постами вашего Instagram, ссылки на ваши продукты или целое большое приложение — решать вам, пределов нет.',
    'И маленький лайфхак для тех, кто развивает личный бренд. Соберите ссылки на все свои проекты на одной странице, открытой для поисковиков. Тогда Google и поисковики с искусственным интеллектом свяжут ваш профиль в одно целое — и это хорошо скажется на выдаче.',
    'Если пока не придумали ничего лучше — давайте сделаем из этой страницы ваше портфолио? Просто напишите мне «давай портфолио».',
  ].join('\n\n'),
  en: (evening, address) => [
    'By the way, if I may — a word about your starter page 🙂',
    `${address ? `It (${address}) holds` : 'It holds'} dozens of examples of what your element can do. Maybe ${evening} you will look through them all and think of how to make your life truly interactive. They can inspire your best product — or simply make each of your days a little better.`,
    'But here is what matters more. This page is a placeholder: delete it and build your own site in its place. A portfolio, a page with your best Instagram posts, links to your products or a whole big app — it is up to you, there are no limits.',
    'And one small tip for anyone building a personal brand. Put the links to all your projects on one page that search engines can read. Then Google and AI search tie your profile together into one whole — and that helps how you are found.',
    'If nothing better has come to mind yet — shall we turn this page into your portfolio? Just write me «let us do the portfolio».',
  ].join('\n\n'),
}

/** The letter in `lang` (ru | en; anything else → en) for the season of `now`; `address` — the element's own address, or empty. */
export function starterLetter(lang, now = new Date(), address = '') {
  const l = lang === 'ru' ? 'ru' : 'en'
  return LETTER[l](EVENING[l][seasonOf(now)], String(address ?? '').trim())
}

/** The interest the letter leaves in this element's proactivity: `npm run interests -- add <key> --said <said> --also <also>`. */
export function starterInterest(lang) {
  return lang === 'ru'
    ? { key: 'своя страница', said: 'стартовая страница элемента — заглушка; предложено построить свою: портфолио, ссылки личного бренда', also: 'портфолио; личный бренд; ссылки на проекты' }
    : { key: 'own page', said: 'the element starter page is a placeholder; offered to build their own: a portfolio, the links of a personal brand', also: 'portfolio; personal brand; project links' }
}
