// @local — the genie of the first screen (915-7): the author's own picture, drawn for this widget alone
import Image from "next/image"
import genie from "./genie.webp"
import s from "./hello.module.css"

// Roma, Telegram 3907: «разверни это изображение с лево направо зеркально … поставь эту картинку … джин с моим настоящим лицом» — the
// brand is the author's own face. The picture (his original, made with Grok, mirrored left to right, 1000 px webp at quality 90, the
// pixels untouched — 3916) stands still (3921) at the bottom left of the stage on wide screens, on the stage's own night #020834 (3918).
// Decorative: no alt text, hidden from screen readers.
export function Genie() {
  return (
    <div data-block="hla20" aria-hidden className={s.genie}>
      <Image src={genie} alt="" sizes="22rem" className={s.genieImage} />
    </div>
  )
}
