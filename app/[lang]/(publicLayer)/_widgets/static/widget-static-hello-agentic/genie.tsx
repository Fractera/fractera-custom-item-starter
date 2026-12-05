// @local — the lamp and the genie of the first screen (915-7), drawn for this widget alone; an original figure, no one's character
import s from "./hello.module.css"

// Roma, Telegram 3875, 3887: «ты только что выпустил джина из кувшина … не вижу ничего больше». A genie of our own rises from the lamp:
// a wisp from the spout, a body in a turban, one hand waving «hello», from the other hand dots fly up into the rings of the swarm.
// It stays in the lamp until the person reaches for the button (Roma 3889: «при наведении курсора на кнопку … из лампы появляется
// джин»): hover or keyboard focus on the action, or a screen with no hover at all.
// Wide screens only (xl). The lamp is ink (`foreground`), the genie and every dot the one accent (`primary`).
const WISP_DOTS = "M262 458 C 292 424, 196 416, 200 372 C 204 336, 160 330, 170 300"
const SPARKS = "M262 160 C 286 120, 250 74, 280 40 C 292 26, 300 18, 312 6"
const SPARKS_2 = "M76 146 C 64 110, 92 70, 140 52"

export function Genie() {
  return (
    <svg data-block="hla20" aria-hidden viewBox="0 0 320 560" className={s.genie}>
      <g className={s.genieBody}>
        <g className={s.genieFloat}>
        <path d="M170 296 C 182 330, 150 350, 176 384 C 196 412, 250 420, 262 456 C 238 434, 184 426, 162 392 C 142 360, 164 330, 170 296 Z" fill="currentColor" opacity="0.55" />
        <path d="M170 302 C 150 282, 126 252, 126 222 C 126 205, 146 194, 170 194 C 194 194, 214 205, 214 222 C 214 252, 190 282, 170 302 Z" fill="currentColor" />
        <path d="M136 212 C 112 206, 90 186, 78 158" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
        <path d="M204 212 C 232 204, 252 188, 262 166" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
        <circle cx="76" cy="152" r="9" fill="currentColor" />
        <circle cx="264" cy="160" r="9" fill="currentColor" />
        <circle cx="170" cy="166" r="25" fill="currentColor" />
        <path d="M143 160 C 143 128, 197 128, 197 160 Z" fill="currentColor" />
        <circle cx="170" cy="128" r="6" fill="currentColor" />
        <circle cx="161" cy="168" r="2.6" fill="var(--background)" />
        <circle cx="179" cy="168" r="2.6" fill="var(--background)" />
        <path d="M161 178 Q 170 185, 179 178" fill="none" stroke="var(--background)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M140 230 C 156 238, 184 238, 200 230" fill="none" stroke="var(--background)" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <g className={s.sparks}>
          <path d={SPARKS} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 15" className={s.flow} />
          <path d={SPARKS_2} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 12" className={`${s.flow} ${s.flowSlow}`} />
        </g>
        </g>
      </g>
      <g className={s.smoke}>
        <path d={WISP_DOTS} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 13" className={s.flow} />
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
