// @local — the iPhone of the first screen (915-11), one route's widget: a drawn device around a real screenshot of the element's Mini App
import Image from "next/image"
import { BatteryFull, Ellipsis, Signal, Wifi, X } from "lucide-react"
import screen from "./phone-screen.webp"
import type { HelloPhoneWords } from "./words"
import s from "./hello.module.css"

// Roma, Telegram 4318, 4320: «справа на широкой версии экрана был нарисован iPhone немножко повёрнутый таким образом чтобы правый край
// был ближе … чуть-чуть отбрасывал тень вниз при наведении мышки чтобы он немножко наклонялся … открыта вкладка» of the Mini App;
// «возьми новый и пусть все будет на английском … чтобы у него ещё даже стекло чуть-чуть бликовало чтоб было фото реалистично». The
// screen is a screenshot of the custom template's own Mini App (4328: «Projects» open with the red, orange and green counts, English,
// dark) taken from the template itself, so a release that changes the menu takes a new picture; Telegram's bar above it and the status bar are drawn. Only
// CSS moves it (no script): the turn, the tilt on hover, the floor shadow and the glare. From 1280 px, beside the column, mirroring the
// genie on the left; none on tablets and phones — a phone inside a phone. Decorative: hidden from screen readers.
export function Phone({ words }: { words: HelloPhoneWords }) {
  return (
    <div data-block="hla23" aria-hidden className={s.phoneStage}>
      <div data-block="hla24" className={s.phoneFloor} />
      <div data-block="hla25" className={s.phone}>
        <div data-block="hla27" className={s.phoneBezel}>
          <div data-block="hla28" className={s.phoneScreen}>
            <div data-block="hla29" className={s.phoneStatus}>
              <span data-block="hla30">{words.time}</span>
              <span data-block="hla31" className={s.phoneIsland} />
              <span data-block="hla32" className={s.phoneIcons}><Signal /><Wifi /><BatteryFull /></span>
            </div>
            <div data-block="hla33" className={s.phoneBar}>
              <span data-block="hla34" className={s.phoneRound}><X /></span>
              <span data-block="hla35" className={s.phoneTitle}><b>{words.title}</b><small>{words.subtitle}</small></span>
              <span data-block="hla36" className={s.phoneRound}><Ellipsis /></span>
            </div>
            <Image src={screen} alt="" sizes="(min-width: 1280px) 20vw, 0px" className={s.phoneShot} />
            <div data-block="hla37" className={s.phoneGlare} />
          </div>
        </div>
      </div>
    </div>
  )
}
