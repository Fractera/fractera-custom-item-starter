// @local — the lamp and the genie of the first screen (915-7), drawn for this widget alone; an original figure, no one's character
import s from "./hello.module.css"

// Roma, Telegram 3875, 3887, 3889, 3892: «ты только что выпустил джина … при наведении курсора на кнопку … из лампы появляется джин …
// его теневой образ но целиком созданный из 0|1». The genie is a shadow cut out of a field of bits: its silhouette (a wisp from the
// spout, a broad torso, a topknot, one hand raised in greeting and one on the hip — the genie of the tales, nobody's character) clips two layers of 0 and 1 that flicker in turn; from its hands dots fly into the rings
// of the swarm. It waits in the lamp until the person reaches for the action (hover or keyboard focus), or shows at once on a screen
// with no hover. Wide screens only (from 1400 px, where the column leaves room on the left). The lamp is ink (`foreground`), the genie and every dot the one accent (`primary`).
const WISP_DOTS = "M262 458 C 292 424, 196 416, 200 372 C 204 336, 160 330, 170 300"
const SPARKS = "M86 106 C 98 70, 150 44, 220 30 C 260 22, 292 18, 318 14"
const SPARKS_2 = "M70 112 C 60 86, 74 60, 104 42"

// The silhouette — filled shapes only (a clip path ignores strokes).
const SHAPES = [
  // the smoke tail from the spout up to the waist
  "M165 322 C 192 352, 150 374, 178 402 C 200 424, 246 430, 256 452 C 232 442, 186 440, 162 412 C 136 380, 168 352, 148 330 Z",
  // the broad torso
  "M140 334 C 134 302, 120 272, 108 248 C 100 232, 98 218, 104 210 C 120 200, 145 196, 165 196 C 185 196, 210 200, 226 210 C 232 218, 230 232, 222 248 C 210 272, 196 302, 190 334 Z",
  // the neck
  "M154 198 L176 198 L174 180 L156 180 Z",
  // the topknot, swept to the right
  "M158 140 C 154 124, 166 110, 180 108 C 194 106, 202 114, 210 104 C 206 124, 190 122, 180 126 C 172 130, 172 136, 172 140 Z",
  // the raised arm: upper arm, forearm, open hand and thumb
  "M112 208 C 92 206, 70 212, 56 230 L 76 246 C 86 234, 100 230, 118 234 Z",
  "M56 232 C 52 204, 58 178, 66 156 L 88 160 C 80 182, 76 206, 78 238 Z",
  "M64 158 C 58 136, 64 118, 78 112 C 92 108, 100 124, 96 152 Z",
  "M64 150 C 54 144, 50 132, 54 124 C 62 128, 68 138, 72 144 Z",
  // the arm on the hip: upper arm, forearm
  "M218 208 C 240 214, 258 238, 268 264 L 248 272 C 240 250, 228 238, 212 234 Z",
  "M268 262 C 260 286, 232 302, 202 312 L 196 294 C 222 286, 240 274, 248 262 Z",
]
const ROUND = [
  { cx: 165, cy: 160, r: 24 },
  { cx: 200, cy: 304, r: 11 },
]

// A field of bits, the same on every render (a fixed seed): the page stays static.
function bits(seed: number, rows: number, cols: number): string[] {
  let x = seed
  const out: string[] = []
  for (let r = 0; r < rows; r++) {
    let line = ""
    for (let c = 0; c < cols; c++) {
      x = (x * 1103515245 + 12345) % 2147483648
      line += x % 7 < 3 ? "1" : "0"
    }
    out.push(line)
  }
  return out
}
const TOP = 102
const STEP = 8.5
const ROWS = 44
const FIELD_A = bits(7, ROWS, 44)
const FIELD_B = bits(31, ROWS, 44)

function Field({ rows, className }: { rows: string[]; className: string }) {
  return (
    <g className={className}>
      {rows.map((line, i) => (
        <text key={i} x="56" y={TOP + i * STEP} className={s.bitsText}>{line}</text>
      ))}
    </g>
  )
}

export function Genie() {
  return (
    <svg data-block="hla20" aria-hidden viewBox="0 0 320 560" className={s.genie}>
      <defs>
        <clipPath id="hla-genie-shape">
          {SHAPES.map((d) => <path key={d} d={d} />)}
          {ROUND.map((c) => <circle key={`${c.cx}-${c.cy}`} {...c} />)}
        </clipPath>
      </defs>
      <g className={s.genieBody}>
        <g className={s.genieFloat}>
          <g className={s.genieShadow}>
            {SHAPES.map((d) => <path key={d} d={d} fill="currentColor" />)}
            {ROUND.map((c) => <circle key={`${c.cx}-${c.cy}`} {...c} fill="currentColor" />)}
          </g>
          <g clipPath="url(#hla-genie-shape)" className={s.bits}>
            <Field rows={FIELD_A} className={s.bitsA} />
            <Field rows={FIELD_B} className={s.bitsB} />
          </g>
        </g>
        <g className={s.sparks}>
          <path d={SPARKS} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 15" className={s.flow} />
          <path d={SPARKS_2} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 12" className={`${s.flow} ${s.flowSlow}`} />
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
