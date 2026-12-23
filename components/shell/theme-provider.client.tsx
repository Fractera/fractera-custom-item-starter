'use client';

import { useEffect } from 'react';

// THE DAY THEME ONLY (core step 1004; Roma, the owner of Fractera, 2026-12-23: «Не нужно использовать ночную тему … переключение на ночную
// тему текущий версии давай уберём вообще»). One place decides for every page that wears this shell — the site, the Mini App, the sign-in,
// the architect's pages: the server never writes `.dark` on <html>, and whatever puts it there in the browser (an older shell still on the
// page, somebody else's script) loses it before the next paint. No cookie, no media query and no env names a theme. The dark half of the
// design's tokens stays written and unused. Guard: `check:day-theme` of each template.

function dayOnly() {
  const root = document.documentElement;
  const strip = () => { if (root.classList.contains('dark')) root.classList.remove('dark'); };
  strip();
  const watch = new MutationObserver(strip);
  watch.observe(root, { attributes: true, attributeFilter: ['class'] });
  return () => watch.disconnect();
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(dayOnly, []);
  return children;
}
