import { expect, it } from 'vitest'
import { annotate, readingsOf } from '../../pinyin/dictionary'
import { createText } from '../practiceText'
import { createSession, reduce, type Action } from '../session'
import { countMistakes } from './mistakes'

it('按每次输入统计，改对了的也算，一个错误可以算进两类', () => {
  const text = createText('zh', ['清晨的风很轻，'])
  const actions: Action[] = [
    { type: 'compose', letters: 'qin cen', at: 0 },
    { type: 'commit', text: '亲岑', direct: false, at: 1000 },
    { type: 'delete', unit: 'char', at: 1500 },
    { type: 'commit', text: '晨', direct: false, at: 2000 },
    { type: 'commit', text: '得封好轻。', direct: false, at: 3000 },
  ]
  const session = actions.reduce(reduce, createSession(text))
  expect(countMistakes(session, { pinyin: annotate(text.chars), readingsOf })).toEqual({
    nasal: 1, // 清 → 亲，打的是 qin
    retroflex: 1, // 晨 → 岑，后来改对了
    homophone: 2, // 的 → 得，风 → 封
    other: 2, // 很 → 好，， → 。
  })
})
