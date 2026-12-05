// @local — the genie of the first screen (915-7): the author's own picture, drawn for this widget alone
import Image from "next/image"
import genie from "./genie.webp"
import s from "./hello.module.css"

// Roma, Telegram 3907: «разверни это изображение с лево направо зеркально … поставь эту картинку … джин с моим настоящим лицом» — the
// brand is the author's own face. The picture (his, made with Grok, mirrored, 720 px webp) stands at the bottom left of the stage on wide
// screens; at rest only its lamp shows, and when the person reaches for the action (hover or keyboard focus) the genie rises out of it.
// A screen with no hover shows it whole. Decorative: no alt text, hidden from screen readers.
export function Genie() {
  return (
    <div data-block="hla20" aria-hidden className={s.genie}>
      <Image src={genie} alt="" sizes="20rem" className={s.genieImage} />
    </div>
  )
}
