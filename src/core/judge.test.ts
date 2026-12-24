import { describe, expect, it } from 'vitest'
import { judge } from './judge'

describe('judge', () => {
  it.each([
    ['明', '明', 'correct'],
    ['明', '名', 'wrong'],
    ['，', '。', 'wrong'],
    ['a', 'a', 'correct'],
    ['a', 'b', 'wrong'],
    ['T', 't', 'wrong'],
    [' ', 'x', 'wrong'],
    ['x', ' ', 'wrong'],
  ] as const)('应该是 %s，打成 %s：%s', (expected, typed, verdict) => {
    expect(judge(expected, typed, false)).toBe(verdict)
  })

  it('中文引号不区分方向，但单双引号要分开', () => {
    expect(judge('“', '”', false)).toBe('correct')
    expect(judge('’', '‘', false)).toBe('correct')
    expect(judge('“', '‘', false)).toBe('wrong')
  })

  it('打英文时，系统自动换成的弯引号也算对', () => {
    expect(judge("'", '’', false)).toBe('correct')
    expect(judge('"', '“', false)).toBe('correct')
  })

  it('输入法不对时不算错', () => {
    expect(judge('明', 'm', false)).toBe('wrong-ime')
    expect(judge('，', ',', false)).toBe('wrong-ime')
    expect(judge('“', '"', false)).toBe('wrong-ime')
    expect(judge('m', '明', false)).toBe('wrong-ime')
    expect(judge(',', '，', false)).toBe('wrong-ime')
  })

  it('自己的文本里有两种输入法都不好打的字符时，打什么都能往前走，不会卡住', () => {
    expect(judge('é', 'e', false)).toBe('wrong')
    expect(judge('é', 'é', false)).toBe('correct')
    expect(judge('e', 'é', false)).toBe('wrong')
    expect(judge('★', '星', false)).toBe('wrong')
    expect(judge('★', 'x', false)).toBe('wrong')
  })

  it('选字后多按的数字键、空格和回车不算', () => {
    expect(judge('明', '1', false)).toBe('ignored')
    expect(judge('明', ' ', false)).toBe('ignored')
    expect(judge('明', '\n', false)).toBe('ignored')
    expect(judge('a', '\n', false)).toBe('ignored')
  })

  it('英文每组开头多打的空格不算', () => {
    expect(judge('T', ' ', true)).toBe('ignored')
    expect(judge('T', ' ', false)).toBe('wrong')
  })
})
