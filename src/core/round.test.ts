import { describe, expect, it } from 'vitest'
import en from '../data/en.json'
import zhData from '../data/zh.json'
import type { ZhContent } from './content'
import { drawEn, drawZh, otherPoem, sample } from './round'

const zh = zhData as unknown as ZhContent

/** 固定的随机数，每次测试结果一样 */
function seeded(seed = 1) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

const avoid = (letter: string) => letter < 'f'

describe('sample', () => {
  const letters = [...'abcdefghij']

  it('不重复，也不改动原来的数组', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const picked = sample(letters, 6, seeded(seed))
      expect(new Set(picked).size).toBe(6)
    }
    expect(letters.join('')).toBe('abcdefghij')
  })

  it('每一个被抽到的机会差不多', () => {
    const random = seeded()
    const counts = new Map(letters.map((letter) => [letter, 0]))
    for (let round = 0; round < 5000; round += 1) {
      for (const letter of sample(letters, 3, random)) counts.set(letter, counts.get(letter)! + 1)
    }
    for (const count of counts.values()) expect(Math.abs(count - 1500)).toBeLessThan(150)
  })

  it('够用时避开上一轮的，不够时才重复', () => {
    expect(sample(letters, 5, seeded(), avoid).toSorted()).toEqual([...'fghij'])
    expect(sample(letters, 6, seeded(), avoid)).toHaveLength(6)
    expect(sample(letters, 20, seeded())).toHaveLength(10)
  })
})

describe('中文', () => {
  const options = { kind: 'words', level: 'medium', poem: '静夜思' } as const

  it('词汇：10 个一组，一轮 30 个，拼音和字对得上', () => {
    const { text, pinyin, items } = drawZh(zh, options, seeded())
    expect(new Set(items).size).toBe(30)
    expect(text.groupEnds).toHaveLength(3)
    expect(text.wordEnds).toHaveLength(30)
    expect(text.chars.join('')).toBe(items.join(''))
    expect(text.wordEnds![9]).toBe(text.groupEnds[0])
    expect(pinyin).toHaveLength(text.chars.length)
  })

  it('连着两轮没有重复的词', () => {
    const random = seeded()
    const first = drawZh(zh, options, random)
    const second = drawZh(zh, options, random, first.items)
    expect(second.items.filter((word) => first.items.includes(word))).toEqual([])
  })

  it('句子：一轮 5 句，一句一组', () => {
    const { text, pinyin, items } = drawZh(zh, { ...options, kind: 'sentences' }, seeded())
    expect(text.groupEnds).toHaveLength(5)
    expect(items).toHaveLength(5)
    expect(pinyin).toHaveLength(text.chars.length)
  })

  it('诗词：一首，记下从哪一组开始是下阕', () => {
    const round = drawZh(zh, { ...options, kind: 'poems', poem: '定风波' }, seeded())
    expect(round).toMatchObject({ title: '定风波', byline: '宋 · 苏轼' })
    expect(round.text.groupEnds).toHaveLength(8)
    expect(round.text.paragraphStarts).toEqual([0, 4])
    expect(round.pinyin).toHaveLength(round.text.chars.length)
  })

  it('找不到这首诗时用第一首，换一首不会是同一首', () => {
    expect(drawZh(zh, { ...options, kind: 'poems', poem: '没有' }, seeded()).title).toBe('静夜思')
    for (let seed = 1; seed <= 50; seed += 1) expect(otherPoem(zh, '春晓', seeded(seed))).not.toBe('春晓')
  })
})

describe('英文', () => {
  it('单词：用空格隔开，组和组之间没有空格', () => {
    const { text, items } = drawEn(en, { kind: 'words', level: 'hard' }, seeded())
    expect(new Set(items).size).toBe(30)
    expect(text.chars.slice(0, text.groupEnds[0]).join('')).toBe(items.slice(0, 10).join(' '))
    expect(text.chars[text.groupEnds[0]!]).toBe(items[10]![0])
  })

  it('短文：5 句，一句一组', () => {
    const { text, title } = drawEn(en, { kind: 'sentences', level: 'easy' }, seeded())
    expect(text.groupEnds).toHaveLength(5)
    expect(title).toBeTruthy()
  })
})
