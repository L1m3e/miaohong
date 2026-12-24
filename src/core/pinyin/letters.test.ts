import { describe, expect, it } from 'vitest'
import { annotate, readingsOf } from '../../pinyin/dictionary'
import { splitChars } from '../practiceText'
import type { Commit } from '../session'
import { firstMismatch, readCommit, spelledAt, usesFullPinyin } from './letters'

const commit = (letters: string, text: string, start = 0): Commit => ({ letters, start, chars: splitChars(text) })

describe('readCommit', () => {
  it.each([
    ['chuang qian', '床前', ['chuang', 'qian']],
    ['ni hao', '你好，', ['ni', 'hao', '']],
    ["xi'an", '西安', ['xi', 'an']],
    ['xian', '西安', ['xi', 'an']],
    ['yin hang', '银行', ['yin', 'hang']],
    ['lv se', '绿色', ['lv', 'se']],
    ['lü se', '绿色', ['lv', 'se']],
    ['ce lue', '策略', ['ce', 'lve']],
    ['huar', '花儿', ['hua', 'er']],
  ])('%s → %s', (letters, text, readings) => {
    expect(readCommit(commit(letters, text), readingsOf)).toEqual(readings)
  })

  it.each([
    ['nh', '你好'],
    ['ni h', '你好'],
    ['ihqm', '床前'],
    ['', '，'],
  ])('%s 不是"%s"的全拼', (letters, text) => expect(readCommit(commit(letters, text), readingsOf)).toBeNull())
})

describe('spelledAt', () => {
  it('同一个位置打过几次时，看最后一次', () => {
    const commits = [commit('yin xing', '银行', 0), commit('hang', '行', 1)]
    expect(spelledAt(commits, 1, readingsOf)).toBe('hang')
    expect(spelledAt(commits.slice(0, 1), 1, readingsOf)).toBe('xing')
    expect(spelledAt(commits, 5, readingsOf)).toBeUndefined()
    expect(spelledAt([commit('', '，')], 0, readingsOf)).toBeUndefined()
  })
})

const isFull = (commits: Commit[]) => usesFullPinyin(commits, readingsOf)

describe('是不是在用全拼', () => {
  const full = [commit('chuang qian', '床前'), commit('ming yue', '明月'), commit('guang', '光')]

  it('3 次都是全拼才算，选错字也没关系', () => {
    expect(isFull(full)).toBe(true)
    expect(isFull([commit('chuang', '窗'), commit('ming', '名'), commit('guang', '广')])).toBe(true)
    expect(isFull(full.slice(1))).toBe(false)
  })

  it('标点和太短的音节不算证据，也不推翻', () => {
    const mixed = [full[0]!, commit('', '，'), full[1]!, commit('de', '的'), full[2]!, commit('yi', '一')]
    expect(isFull(mixed)).toBe(true)
    expect(isFull([commit('de', '的'), commit('yi', '一'), commit('bu', '不'), commit('ta', '他')])).toBe(false)
  })

  it('中间有一次简拼，就重新数', () => {
    expect(isFull([...full, commit('nh', '你好')])).toBe(false)
    expect(isFull([commit('nh', '你好'), ...full])).toBe(true)
  })

  it('双拼和五笔永远不算', () => {
    // 小鹤双拼：床 il，前 qm，明 mk，月 yt，光 gl
    expect(isFull([commit('ilqm', '床前'), commit('mkyt', '明月'), commit('gl', '光'), commit('yiui', '疑是')])).toBe(false)
    expect(isFull([commit('ysi', '床'), commit('uejj', '前'), commit('je', '明'), commit('eeee', '月')])).toBe(false)
  })
})

/** 用 | 标出从哪里开始提醒，没有提醒就原样返回 */
function check(text: string, letters: string, position = 0): string {
  const chars = splitChars(text)
  const from = firstMismatch(letters, position, { pinyin: annotate(chars), readingsOf }, chars)
  return from === null ? letters : `${letters.slice(0, from)}|${letters.slice(from)}`
}

describe('选字之前的提醒', () => {
  it.each([
    ['心，', 'xing', 'xin|g'],
    ['轻舟', 'qin zhou', 'qin |zhou'],
    ['伤', 'sang', 's|ang'],
    ['蓝天', 'nan', '|nan'],
    ['床前明月光，', 'chuang qian min yue', 'chuang qian min |yue'],
    // 已经选好了前面的字
    ['床前明月光，', '床qian min yue', '床qian min |yue'],
    ['床前明月光，', '床前ming yue guan', '床前ming yue guan'],
  ])('%s 打 %s → %s', (text, letters, shown) => expect(check(text, letters)).toBe(shown))

  it.each([
    ['你好', 'n'],
    ['你好', 'nh'],
    ['你好', 'nhao'],
    ['你好', 'ni h'],
    ['轻舟', 'qz'],
    ['轻舟', 'qzh'],
    ['轻舟', 'qing zh'],
    ['重庆', 'chong qing'],
    ['银行', 'yin hang'],
    ['绿色', 'lv se'],
    ['绿色', 'lü se'],
    ['策略', 'ce lue'],
    ['花儿', 'huar'],
    ['西安', "xi'an"],
    ['嗯，好', 'en'],
  ])('%s 打 %s 不提醒', (text, letters) => expect(check(text, letters)).toBe(letters))

  it('会漏掉一些：g 可能是下一个字的简拼', () => {
    expect(check('心高', 'xing')).toBe('xing')
  })

  it('字典按上下文选错了读音也不会误报', () => {
    // pinyin-pro 把"朝辞白帝"的"朝"标成 cháo，应该是 zhāo
    expect(check('朝辞白帝彩云间', 'zhao ci')).toBe('zhao ci')
    expect(check('朝辞白帝彩云间', 'chao ci')).toBe('chao ci')
  })

  it('当前位置是标点，或者打的不是字母时，不判断', () => {
    expect(check('好，你', 'ni', 1)).toBe('ni')
    expect(check('你好', 'ㄋㄧ')).toBe('ㄋㄧ')
    expect(check('你好', '你好')).toBe('你好')
  })
})
