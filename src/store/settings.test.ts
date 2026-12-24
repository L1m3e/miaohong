import { expect, it } from 'vitest'
import { parseSettings } from './settings'

const defaults = { pinyin: 'always', language: 'zh', zhKind: 'poems', enKind: 'sentences', level: 'easy', poem: '静夜思', zhText: '', enText: '' }

it('读出存下来的设置，没有的用默认值', () => {
  expect(parseSettings('{"pinyin":"never","poem":"春望"}')).toEqual({ ...defaults, pinyin: 'never', poem: '春望' })
})

it.each([null, '', '{', 'null', '3', '{}', '{"pinyin":"sometimes","level":3,"poem":null,"extra":1}'])(
  '内容是 %j 时用默认设置',
  (stored) => expect(parseSettings(stored)).toEqual(defaults),
)
