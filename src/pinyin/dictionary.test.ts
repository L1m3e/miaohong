import { describe, expect, it } from 'vitest'
import { splitChars } from '../core/practiceText'
import { annotate, readingsOf } from './dictionary'

const read = (text: string) => annotate(splitChars(text)).join(' ')

describe('annotate', () => {
  it('普通的句子能标对，标点留空', () => {
    expect(read('银行里的行人很多')).toBe('yín háng lǐ de xíng rén hěn duō')
    expect(read('好，')).toBe('hǎo ')
  })

  it('"一"和"不"用字典里的读音，不变调', () => {
    expect(read('一不')).toBe('yī bù')
    expect(read('不是一样')).toBe('bù shì yī yàng')
  })

  it('夹着 emoji、生僻字、英文和空格时，也不会错位', () => {
    expect(annotate(['👨‍👩‍👧', '好', 'a', 'b', ' ', '1', '𠮷', '你', '🆕', '月'])).toEqual([
      '', 'hǎo', '', '', '', '', '', 'nǐ', '', 'yuè',
    ])
  })
})

describe('readingsOf', () => {
  it('列出所有读音，去掉声调和重复', () => {
    expect(readingsOf('行')).toEqual(['xing', 'hang', 'heng'])
    expect(readingsOf('略')).toEqual(['lve'])
    expect(readingsOf('嗯')).toContain('en')
  })

  it('不是汉字就没有读音', () => {
    for (const char of ['，', 'a', '1', ' ', '🆕', '']) expect(readingsOf(char)).toEqual([])
  })
})
