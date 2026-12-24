import { plainPinyin, splitSyllable } from './syllable'

export interface LetterPart {
  letters: string
  /** wrong：多出来的或打错的字母。missing：漏掉的字母，用户没有打。 */
  kind: 'same' | 'wrong' | 'missing'
}

export type Comparison =
  | { kind: 'homophone' }
  /** typed 是打成的读音，不带声调 */
  | { kind: 'different'; typed: string; parts: LetterPart[] }

export type MistakeType = 'nasal' | 'retroflex' | 'n-l' | 'homophone' | 'other'

/** 找出把 expected 变成 typed 改动最少的办法，逐个字母列出来。 */
function align(expected: string, typed: string): LetterPart[] {
  if (expected === '') return Array.from(typed, (letters) => ({ letters, kind: 'wrong' }))
  if (typed === '') return Array.from(expected, (letters) => ({ letters, kind: 'missing' }))
  const [e, t] = [expected[0]!, typed[0]!]
  if (e === t) return [{ letters: t, kind: 'same' }, ...align(expected.slice(1), typed.slice(1))]

  const candidates: LetterPart[][] = [
    [{ letters: t, kind: 'wrong' }, ...align(expected.slice(1), typed.slice(1))],
    [{ letters: e, kind: 'missing' }, ...align(expected.slice(1), typed)],
    [{ letters: t, kind: 'wrong' }, ...align(expected, typed.slice(1))],
  ]
  const cost = (parts: LetterPart[]) => parts.filter(({ kind }) => kind !== 'same').length
  return candidates.reduce((best, parts) => (cost(parts) < cost(best) ? parts : best))
}

/** 比较声母或者韵母。差得太多时，逐个字母对应没有意义，整个标成打错。 */
function diff(expected: string, typed: string, comparable: boolean): LetterPart[] {
  if (expected === typed) return [{ letters: typed, kind: 'same' }]
  if (typed === '') return [{ letters: expected, kind: 'missing' }]
  const parts = align(expected, typed)
  const same = parts.filter(({ kind }) => kind === 'same').length
  return comparable && same * 2 >= expected.length ? parts : [{ letters: typed, kind: 'wrong' }]
}

const isSibilant = (initial: string) => /^[zcs]h?$/.test(initial)

/** 逐个字母比较两个读音。声母和韵母分开比，避免把 h 和 ch 这样无关的声母对在一起。 */
export function diffSyllables(expected: string, typed: string): LetterPart[] {
  const from = splitSyllable(expected)
  const to = splitSyllable(typed)
  const merged: LetterPart[] = []
  for (const { letters, kind } of [
    ...diff(from.initial, to.initial, isSibilant(from.initial) && isSibilant(to.initial)),
    ...diff(from.final, to.final, true),
  ]) {
    if (letters === '') continue
    const shown = letters.replaceAll('v', 'ü')
    const last = merged.at(-1)
    if (last?.kind === kind) last.letters += shown
    else merged.push({ letters: shown, kind })
  }
  return merged
}

/**
 * 比较正确读音和打出的字的读音，不看声调。
 * readings 是打出的字的所有读音，spelled 是用户实际打的那个读音，不一定知道。
 * 知道时只看它："清"打成"亲"，打的是 qin，就是前后鼻音错误，虽然"亲家"的"亲"读 qìng。
 * 不知道时，有一个读音相同就算同音字。
 * 有一边不是汉字时没法比较，返回 null。
 */
export function compareReadings(expected: string, readings: readonly string[], spelled?: string): Comparison | null {
  if (expected === '' || readings.length === 0) return null
  const target = plainPinyin(expected)
  const known = spelled !== undefined && readings.includes(spelled) ? spelled : null
  if (known === null ? readings.includes(target) : known === target) return { kind: 'homophone' }
  const typed = known ?? readings[0]!
  return { kind: 'different', typed, parts: diffSyllables(target, typed) }
}

const isPair = (a: string, b: string, suffix: string) => a === b + suffix || b === a + suffix

/**
 * 给一个错误分类。声母和韵母的差别都要能解释，才算前后鼻音、平翘舌或 n 和 l：
 * zen 打成 zheng 同时算两类，但 zan 打成 zhou 只算"其他"。
 */
export function classify(expected: string, comparison: Comparison | null): MistakeType[] {
  if (comparison === null) return ['other']
  if (comparison.kind === 'homophone') return ['homophone']
  const from = splitSyllable(plainPinyin(expected))
  const to = splitSyllable(comparison.typed)
  const types: MistakeType[] = []

  if (from.initial !== to.initial) {
    if (isSibilant(from.initial) && isPair(from.initial, to.initial, 'h')) types.push('retroflex')
    else if (/^[nl]$/.test(from.initial) && /^[nl]$/.test(to.initial)) types.push('n-l')
    else return ['other']
  }
  if (from.final !== to.final) {
    // in/ing、en/eng、an/ang，也包括 ian/iang、uan/uang
    if (!isPair(from.final, to.final, 'g')) return ['other']
    types.push('nasal')
  }
  return types
}
