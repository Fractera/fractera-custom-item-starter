// 995-1 (Roma, 2026-12-21, Telegram 3467: «мини приложение открывается все дольше и дольше … Может быть он будет иметь какое-то ленивую
// загрузку?»): the Mini App hides the site's header and footer (`data-tg-app`, styles/globals.css), yet every one of its screens fetched
// the shell kit's script — 342 KB with a React of its own, measured on kub97 on 22 Dec (core step 995). Its addresses no longer fetch it;
// every other page loads it as before. The rule is the address, read before anything is drawn — no DOM, no timing.

// 1013-5: the design studio (`/design…`) wears the same frame (`data-tg-app`) and fetched the same hidden 342 KB.
/** An address of the Mini App or of the studio: `/tg…` (a site of one language has no prefix) or `/<lang>/tg…` (`ru`, `pt-BR`, `zh-Hans`). */
export const MINI_APP = /^(?:\/[a-z]{2}(?:-[A-Z][A-Za-z]{1,3})?)?\/(?:tg|design)(?:\/|$)/

/** The inline loader in place of `<script src async>`: the kit's script is appended unless the address is the Mini App's. Pure. */
export function shellLoader(src) {
  return `(function(){if(${MINI_APP}.test(location.pathname))return;var s=document.createElement("script");s.src=${JSON.stringify(src)};s.async=true;document.body.appendChild(s)})()`
}
