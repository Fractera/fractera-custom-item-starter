// Core step 1003. Run: node lib/cron/late.test.mjs
import assert from 'node:assert/strict'
import { firstMinute, lateWords, markLate, MINUTE } from './late.mjs'

const at = (hm) => Date.parse(`2026-12-23T${hm}Z`)
let passed = 0
const t = (name, f) => { f(); passed += 1; console.log(`  ✓ ${name}`) }
const long = at('10:05:44') - 6 * 3600_000 // the computer was switched on in the night

t('a build of the core stopped the server from 09:58 to 10:05: the first minute gone through is 09:58, so 10:00 is not lost', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: at('09:58:01'), boot: long }), at('09:58:00'))
})
t('NEGATIVE: the computer was off in between — only this minute, what fell into that is skipped (the owner, 2026-10-12)', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: at('09:58:01'), boot: at('10:04:00') }), at('10:05:00'))
})
t('NEGATIVE: the first start of a new element, no beat yet — only this minute', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: null, boot: long }), at('10:05:00'))
})
t('NEGATIVE: the clock was set back, the beat stands in the future — only this minute', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: at('11:00:00'), boot: long }), at('10:05:00'))
})
t('a stop of three hours: an hour back at most', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: at('07:00:00'), boot: long }), at('09:06:00'))
})
t('a restart inside one minute: this minute once more — the run log keeps an entry from running twice', () => {
  assert.equal(firstMinute({ now: at('10:05:44'), beat: at('10:05:01'), boot: long }), at('10:05:00'))
})
t('an entry five minutes late carries its hour, its words say why; one on time stays as it is', () => {
  const s = { id: 'a', time: '10:00', message: 'Измерить проём шкафа' }
  const late = markLate(s, at('10:00:00'), at('10:05:44'))
  assert.equal(late.lateFrom, '10:00')
  assert.equal(lateWords(late, s.message, 'ru'), 'Опоздало из-за перезапуска, было на 10:00.\nИзмерить проём шкафа')
  assert.equal(lateWords(late, s.message, 'de').split('\n')[0], 'Late after a restart, it was for 10:00.')
  const now = markLate(s, at('10:00:00'), at('10:00:02'))
  assert.equal(now, s)
  assert.equal(lateWords(now, s.message, 'ru'), s.message)
  assert.equal(lateWords(late, '', 'ru'), '')
})
assert.equal(MINUTE, 60_000)
console.log(`${passed} passed`)
