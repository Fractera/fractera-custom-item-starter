import type { PageItem, TocItem } from '@/lib/content/page-items'

// ОГЛАВЛЕНИЕ СТРАНИЦЫ (шаг узла 458-8). Владелец 2026-10-12: «каждой странице должна содержать элементы TOC, он у нас существует
// на соответствующих примерах на вкладке блок … извлеки и примени». Рисунок перенесён из прежнего общего каталога секций без изменений —
// вид `toc` прежнего общего каталога секций («page material»): в реестр
// установки он не выложен, поэтому лежит здесь файлом, как остальные `section-*`.
//
// 🔒 СПИСОК СТРОИТ ТОТ, КТО ДЕРЖИТ СТРАНИЦУ ЦЕЛИКОМ, А НЕ АВТОР (закон вида в прежнем каталоге): из `text-h2` (разделы) и `text-h3`
// (подразделы), с теми же `id`, что печатают сами заголовки, — якоря совпадают по построению и слова не устаревают.
// Отличие от образца одно: `aria-label` — подпись на языке страницы, а не английское «Contents» (долг, названный в образце).

export const slugOfHeading = (s: string) =>
  s.toLowerCase().replace(/[`*_[\]()]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

/** Заголовкам без `id` — `id` из их текста (уникальный на странице): оглавлению нужен адрес каждого. Разделу (`text-h2`) — ещё и его номер
 *  в оглавлении (01, 02…), когда оглавление рисуется — от двух разделов (Рома, 2026-12-17, Telegram 2066, 2077: «ровно такая же цифра должна
 *  быть у каждого подзаголовка … нумерация должна переноситься на весь проект»). */
export function withHeadingIds(body: PageItem[]): PageItem[] {
  const seen = new Map<string, number>()
  const numbered = body.filter((b) => b.kind === 'text-h2').length >= 2
  let section = 0
  return body.map((b) => {
    if (b.kind !== 'text-h2' && b.kind !== 'text-h3') return b
    const base = b.id || slugOfHeading(b.text) || 'section'
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    const id = n ? `${base}-${n + 1}` : base
    const number = b.kind === 'text-h2' && numbered ? numberOf(section++) : undefined
    return id === b.id && !number ? b : { ...b, id, ...(number ? { number } : {}) }
  })
}

/** Номер раздела так, как его пишет оглавление: 01, 02 … */
export const numberOf = (i: number) => String(i + 1).padStart(2, '0')

const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '')

/** Разделы (`text-h2`) и их подразделы (`text-h3`) — после `withHeadingIds`. */
export function tocOf(body: PageItem[]): TocItem[] {
  const items: TocItem[] = []
  for (const b of body) {
    if (b.kind === 'text-h2' && b.id) items.push({ id: b.id, text: plain(b.text), children: [] })
    else if (b.kind === 'text-h3' && b.id && items.length) items[items.length - 1].children!.push({ id: b.id, text: plain(b.text) })
  }
  return items
}

/** Оглавление — от двух разделов: один раздел оглавлять незачем. Воздух под ним свой (975: первый заголовок текста прилипал к рамке). */
export function Toc({ items, heading }: { items: TocItem[]; heading: string }) {
  if (items.length < 2) return null
  return (
    <nav data-block="tc458" aria-label={heading} className="mt-8 mb-10 rounded-2xl border border-border bg-muted/40 p-5">
      <p data-block="tc459" className="text-xs font-semibold uppercase tracking-widest text-primary">
        {heading} · {items.reduce((n, i) => n + 1 + (i.children?.length ?? 0), 0)}
      </p>
      {/* Больше пяти разделов — три колонки, строки идут сверху вниз и переносятся в следующую (Рома, 2026-12-17, Telegram 2077) */}
      <ol data-block="tc460" className={items.length > 5 ? "mt-3 flex flex-col gap-2 md:block md:columns-3 md:gap-8" : "mt-3 flex flex-col gap-2"}>
        {items.map((item, i) => (
          <li data-block="uyd63" key={item.id} className="flex break-inside-avoid flex-col gap-2 text-[15px] leading-snug md:mb-2">
            <span className="flex gap-3">
              <span aria-hidden className="select-none font-mono text-sm text-muted-foreground">
                {numberOf(i)}
              </span>
              <a href={`#${item.id}`} className="text-muted-foreground transition-colors hover:text-primary">
                {item.text}
              </a>
            </span>
            {/* Второй уровень: подразделы своего раздела. Номера им не даются — отступа и точки достаточно. */}
            {item.children && item.children.length > 0 && (
              <ul data-block="xb71v" className="ml-9 flex flex-col gap-1.5">
                {item.children.map((sub) => (
                  <li data-block="im8st" key={sub.id} className="flex gap-2 text-sm leading-snug">
                    <span aria-hidden className="select-none text-muted-foreground">·</span>
                    <a href={`#${sub.id}`} className="text-muted-foreground transition-colors hover:text-primary">
                      {sub.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
