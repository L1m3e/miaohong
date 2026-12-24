import { describe, expect, it } from 'vitest'
import { readingsOf } from '../../pinyin/dictionary'
import { classify, compareReadings, diffSyllables } from './compare'
import { plainPinyin, splitSyllable } from './syllable'

describe('plainPinyin', () => {
  it.each([
    ['chuáng', 'chuang'],
    ['lǜ', 'lv'],
    ['nǚ', 'nv'],
    ['lüè', 'lve'],
    ['ǹg', 'ng'],
    ['yuè', 'yue'],
  ])('%s → %s', (pinyin, plain) => expect(plainPinyin(pinyin)).toBe(plain))
})

describe('splitSyllable', () => {
  it.each([
    ['zhuang', 'zh', 'uang'],
    ['zan', 'z', 'an'],
    ['yue', 'y', 'ue'],
    ['er', '', 'er'],
    ['ng', '', 'ng'],
  ])('%s', (syllable, initial, final) => expect(splitSyllable(syllable)).toEqual({ initial, final }))
})

/** 多出或打错的字母放在 <> 里，漏掉的放在 [] 里 */
const show = (expected: string, typed: string) =>
  diffSyllables(expected, typed)
    .map(({ letters, kind }) => ({ same: letters, wrong: `<${letters}>`, missing: `[${letters}]` })[kind])
    .join('')

describe('逐个字母比较', () => {
  it.each([
    ['xin', 'xing', 'xin<g>'],
    ['sheng', 'seng', 's[h]eng'],
    ['ming', 'min', 'min[g]'],
    ['zen', 'zheng', 'z<h>en<g>'],
    ['chuang', 'cuan', 'c[h]uan[g]'],
    ['nan', 'lan', '<l>an'],
    ['zhong', 'chong', '<c>hong'],
    ['shang', 'sheng', 'sh<e>ng'],
    ['duo', 'dou', 'd<ou>'],
    ['nv', 'nu', 'n<u>'],
    ['nu', 'nv', 'n<ü>'],
    // 完全不同的读音，不用一个一个对应
    ['chuang', 'hao', '<hao>'],
    ['an', 'dan', '<d>an'],
    ['wang', 'ang', '[w]ang'],
  ])('%s 打成 %s：%s', (expected, typed, shown) => expect(show(expected, typed)).toBe(shown))
})

const compare = (expected: string, typed: string, spelled?: string) =>
  compareReadings(expected, readingsOf(typed), spelled)

describe('比较两个字的读音', () => {
  it('不看声调，读音相同就是同音字', () => {
    expect(compare('qián', '钱')).toEqual({ kind: 'homophone' })
    expect(compare('yuán', '远')).toEqual({ kind: 'homophone' })
  })

  it('不知道用户打的是哪个读音时，多音字有一个读音相同就算同音字', () => {
    expect(compare('háng', '行')).toEqual({ kind: 'homophone' })
    expect(compare('xíng', '行')).toEqual({ kind: 'homophone' })
  })

  it('知道用户打的是哪个读音时，按那个读音判断', () => {
    // "亲家"的"亲"读 qìng
    expect(compare('qīng', '亲')).toEqual({ kind: 'homophone' })
    expect(compare('qīng', '亲', 'qing')).toEqual({ kind: 'homophone' })
    expect(compare('qīng', '亲', 'qin')).toMatchObject({ kind: 'different', typed: 'qin' })
    expect(classify('qīng', compare('qīng', '亲', 'qin'))).toEqual(['nasal'])
  })

  it('多音字的读音都不对时，显示用户实际打的那个', () => {
    expect(compare('hàn', '行', 'hang')).toMatchObject({ typed: 'hang' })
    expect(compare('hàn', '行')).toMatchObject({ typed: 'xing' })
    expect(compare('hàn', '行', 'zzz')).toMatchObject({ typed: 'xing' })
  })

  it('标点和 emoji 没有读音，不比较', () => {
    expect(compare('', '好')).toBeNull()
    expect(compare('hǎo', '，')).toBeNull()
    expect(compare('xīn', '🆕')).toBeNull()
  })
})

describe('错误分类', () => {
  it.each([
    ['xīn', '星', ['nasal']],
    ['shēn', '声', ['nasal']],
    ['ān', '昂', ['nasal']],
    ['xiān', '香', ['nasal']],
    ['shān', '三', ['retroflex']],
    ['zǎo', '找', ['retroflex']],
    ['cū', '出', ['retroflex']],
    ['nán', '蓝', ['n-l']],
    ['zěn', '整', ['retroflex', 'nasal']],
    ['nín', '零', ['n-l', 'nasal']],
    ['qián', '钱', ['homophone']],
    ['zán', '周', ['other']],
    ['zhāng', '商', ['other']],
    ['hǎo', '，', ['other']],
    ['', '好', ['other']],
  ])('%s 打成 %s：%j', (expected, typed, types) => {
    expect(classify(expected, compare(expected, typed))).toEqual(types)
  })
})
