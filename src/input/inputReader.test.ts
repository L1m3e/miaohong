import { expect, it } from 'vitest'
import { InputReader } from './inputReader'
import { SENTINEL } from './textarea'

const input = (inputType: string, value: string) => ({ type: 'input', inputType, value: SENTINEL + value })

it('清空之前又开始拼下一个词，前一个词不会算两次', () => {
  const reader = new InputReader()
  reader.read({ type: 'compositionstart', value: SENTINEL }, 0)
  expect(reader.read({ type: 'compositionend', value: `${SENTINEL}你` }, 1)).toMatchObject([{ text: '你' }])
  // 还没来得及 reset
  reader.read({ type: 'compositionstart', value: `${SENTINEL}你` }, 2)
  expect(reader.read(input('insertCompositionText', '你h'), 3)).toMatchObject([{ type: 'compose', letters: 'h' }])
  expect(reader.read({ type: 'compositionend', value: `${SENTINEL}你好` }, 4)).toMatchObject([{ text: '好' }])
})

it('有些浏览器在 compositionend 之后还会触发 input，不会重复计算', () => {
  const reader = new InputReader()
  reader.read({ type: 'compositionstart', value: SENTINEL }, 0)
  expect(reader.read({ type: 'compositionend', value: `${SENTINEL}你好` }, 1)).toHaveLength(1)
  expect(reader.read(input('insertText', '你好'), 2)).toEqual([])
})

it('Option + 退格和 Command + 退格', () => {
  const reader = new InputReader()
  const removed = { type: 'input', value: '' }
  expect(reader.read({ ...removed, inputType: 'deleteWordBackward' }, 0)).toMatchObject([{ unit: 'word' }])
  expect(reader.read({ ...removed, inputType: 'deleteSoftLineBackward' }, 0)).toMatchObject([{ unit: 'group' }])
  expect(reader.read({ ...removed, inputType: 'deleteContentForward' }, 0)).toEqual([])
})
