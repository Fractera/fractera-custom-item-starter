// ПЕРЕРИСОВАТЬ СТРАНИЦЫ СЕЙЧАС (node step 314-2). `npm run pages:refresh`
//
// Страницы элемента статические и обновляются раз в пять минут: первый заход после этого срока ещё показывает старую
// версию и запускает перерисовку, следующий — новую. Агент, закончивший правку текста, зовёт этот прибор, и правка видна
// сразу: он стучится в дверь элемента `POST /api/revalidate` на этой машине (`lib/pages-redraw.mjs`, ключ — в заголовке).
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { redrawPages } from '../lib/pages-redraw.mjs'
import { elementEnv } from '../lib/projects/store.mjs'

const { ok, url, said } = await redrawPages(elementEnv(join(fileURLToPath(new URL('.', import.meta.url)), '..')))
if (!ok) {
  console.error(`===PAGES_REFRESH_FAILED=== ${url} → ${said} — элемент запущен?`)
  process.exit(1)
}
console.log(`===PAGES_REFRESH_OK=== ${url} → ${said}: страницы перерисуются при следующем заходе`)
