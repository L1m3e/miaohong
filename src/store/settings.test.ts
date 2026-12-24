import { expect, it } from 'vitest'
import { parseSettings } from './settings'

it('读出存下来的设置', () => {
  expect(parseSettings('{"pinyin":"never"}')).toEqual({ pinyin: 'never' })
})

it.each([null, '', '{', 'null', '3', '{}', '{"pinyin":"sometimes"}'])('内容是 %j 时用默认设置', (stored) => {
  expect(parseSettings(stored)).toEqual({ pinyin: 'always' })
})
