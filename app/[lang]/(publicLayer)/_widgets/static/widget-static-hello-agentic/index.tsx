// @local — the home's first screen of a new element (915-7), one route's widget; its parts are shadcn primitives
import "@fontsource-variable/nunito/wght.css"
import "@fontsource-variable/jetbrains-mono/wght.css"
import { Check } from "lucide-react"
import { H1, Lead, P } from "@/components/ui/typography"
import { Genie } from "./genie"
import { Phone } from "./phone.client"
import { HelloCta } from "./hello-cta.client"
import { HelloTypewriter } from "./hello-typewriter.client"
import { helloWords } from "./words"
import s from "./hello.module.css"

// The first screen of every element born from the custom template (core step 915-7; Roma, Telegram 3862: «на старте у любого шаблона в
// центре экрана круглыми буквами … hello agentic world … и внизу чеклист … Войдите в подписку Claude Code чтобы начать»). It stands
// until the element's own home is designed (the page keeps `awaitingDesign`: out of search). Look — top-design: rounded Nunito as the
// one dramatic voice, the rings of dots are the «dozens of directors, a thousand people each» around the person in the centre.
const RINGS = [
  { r: 470, dash: "0 18", width: 3, cls: s.ringSlow },
  { r: 360, dash: "0 54", width: 7, cls: s.ringMid },
  { r: 250, dash: "0 12", width: 4, cls: s.ringFast },
]

/** The wordmark with its one accented word (`hello.accent` of the page data), the rest in the foreground colour. */
function Wordmark({ text, accent }: { text: string; accent: string }) {
  const at = accent ? text.indexOf(accent) : -1
  if (at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<span data-block="hla14" className={s.accent}>{accent}</span>{text.slice(at + accent.length)}</>
}

export function HelloAgentic({ lang }: { lang: string }) {
  const w = helloWords(lang)
  return (
    <section data-block="hla01" className={`dark ${s.stage} flex min-h-[calc(100svh-4rem)] w-full flex-col items-center justify-center px-6 py-16`}>
      <div data-block="hla02" aria-hidden className={s.glow} />
      <svg data-block="hla03" aria-hidden viewBox="0 0 1000 1000" className={s.orbits}>
        {RINGS.map((ring) => (
          <circle key={ring.r} cx="500" cy="500" r={ring.r} fill="none" stroke="currentColor" strokeWidth={ring.width} strokeLinecap="round" strokeDasharray={ring.dash} className={`${s.ring} ${ring.cls}`} />
        ))}
      </svg>

      <div data-block="hla13" data-app-column className="relative flex w-full flex-col items-center">
        <H1 data-block="hla04" scale="hero" className={`${s.wordmark} ${s.rise} max-w-5xl text-center lowercase`}><Wordmark text={w.wordmark} accent={w.accent} /></H1>

        {/* 915-8 (Roma 4112, 4123): the lead is printed by an agent in a code face, typed where motion is allowed (the static line stays for search, readers and reduced motion) */}
        <Lead data-block="hla05" className={`${s.rise} ${s.d1} ${s.lead} mt-8 max-w-2xl text-center text-pretty`}>{w.lead}</Lead>
        {w.typewriter.intro.length ? <div data-block="hla19" className={`${s.rise} ${s.d1} mt-8 flex w-full justify-center`}><HelloTypewriter intro={w.typewriter.intro} phrases={w.typewriter.phrases} labels={{ pause: w.typewriter.pause, play: w.typewriter.play, back: w.typewriter.back, forward: w.typewriter.forward }} /></div> : null}
        {/* without JavaScript nothing is typed: the static lead is the lead, the empty box goes (the page reads without JavaScript) */}
        {w.typewriter.intro.length ? <noscript><style>{`.${s.typeBox},.${s.typeControls}{display:none}.${s.lead}{position:static;width:auto;height:auto;margin:0;overflow:visible;clip-path:none;white-space:normal}`}</style></noscript> : null}

        <ul data-block="hla06" className={`${s.rise} ${s.d2} mt-12 grid w-full max-w-3xl gap-x-10 gap-y-4 sm:grid-cols-2`}>
          {w.points.map((point) => (
            <li data-block="hla07" key={point} className="flex items-start gap-3">
              <span data-block="hla08" aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <P data-block="hla09" className="m-0 text-pretty">{point}</P>
            </li>
          ))}
        </ul>

        <div data-block="hla10" className={`${s.rise} ${s.d3} mt-14 flex flex-col items-center gap-3`}>
          <HelloCta lang={lang} words={w.cta} />
        </div>
      </div>
      {/* 915-11 (Roma 4343): the genie and the phone hang on the middle of the first screen, not on the column's bottom */}
      <Genie />
      <Phone words={w.phone} />
    </section>
  )
}
