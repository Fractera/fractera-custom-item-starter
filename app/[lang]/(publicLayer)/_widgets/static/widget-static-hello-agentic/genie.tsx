// @local — the lamp of the first screen (915-7), drawn for this widget alone; an original lamp, no character of anyone's
import s from "./hello.module.css"

// Roma, Telegram 3875: «ты только что выпустил джина из кувшина». The genie here is the swarm itself: dotted smoke rises from the
// spout of a lamp and climbs into the rings of dots around the wordmark. Wide screens only (xl), where the column leaves room on the left.
// The lamp is ink (`foreground`), the smoke is the one accent (`primary`) — the same dots the rings are made of.
const SMOKE = "M248 462 C 300 404, 168 372, 206 296 C 240 228, 118 196, 168 118 C 196 74, 150 36, 128 8"
const WISP = "M244 458 C 268 420, 214 404, 226 350 C 236 306, 190 286, 198 236"

export function Genie() {
  return (
    <svg data-block="hla20" aria-hidden viewBox="0 0 300 560" className={s.genie}>
      <g className={s.smoke}>
        <path d={SMOKE} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray="0 17" className={s.flow} />
        <path d={WISP} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 11" className={`${s.flow} ${s.flowSlow}`} />
      </g>
      <g className={s.lamp} transform="translate(20 412)">
        <ellipse cx="110" cy="132" rx="36" ry="7" fill="currentColor" />
        <path d="M94 126 L126 126 L120 110 L100 110 Z" fill="currentColor" />
        <path d="M40 100 C40 78, 70 70, 110 70 C140 70, 160 74, 175 66 C190 58, 205 46, 228 44 C233 44, 234 50, 229 52 C210 58, 200 74, 190 90 C182 104, 150 112, 110 112 C70 112, 40 108, 40 100 Z" fill="currentColor" />
        <path d="M42 92 C16 92, 12 68, 34 66 C42 66, 47 72, 47 78" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
        <path d="M84 70 C86 55, 134 55, 136 70 Z" fill="currentColor" />
        <circle cx="110" cy="51" r="5" fill="currentColor" />
        <path d="M64 90 C84 98, 136 98, 160 88" fill="none" stroke="var(--background)" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  )
}
