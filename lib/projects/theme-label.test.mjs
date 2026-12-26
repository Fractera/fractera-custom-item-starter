// 1017 — the name of a theme on its key.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { themeLabel } from './theme-label.mjs'

test('ten characters stay whole, longer names are cut with «…» and no stub of a word is left', () => {
  for (const [title, want] of [['Дело', 'Дело'], ['Жизнь', 'Жизнь'], ['Десять бук', 'Десять бук'], ['Голос и аудитория', 'Голос и…'], ['Знания и инструменты', 'Знания и…'], ['Разработка элементов', 'Разработка…'], ['Voice and audience', 'Voice and…'], ['Knowledge and tools', 'Knowledge…'], ['  ', '']]) assert.equal(themeLabel(title), want)
  for (const t of ['Самосовершенствование', 'Очень длинное имя темы']) assert.ok([...themeLabel(t)].length <= 11)
})
