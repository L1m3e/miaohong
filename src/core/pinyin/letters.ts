import { splitChars } from '../practiceText'
import type { Commit } from '../session'
import { plainPinyin, splitSyllable, type Phonetics, type ReadingsOf } from './syllable'

/** 只有拼音字母和分隔符。输入法会在音节之间加空格或撇号。 */
export const isLetters = (text: string) => /^[a-zü\s'’]+$/i.test(text)

const stripped = (letters: string) => letters.toLowerCase().replaceAll('ü', 'v').replaceAll(/[\s'’]/g, '')

/** 一个读音在输入法里可以怎么打 */
function spellings(reading: string): string[] {
  if (reading === 'lve' || reading === 'nve') return [reading, reading.replace('v', 'u')]
  return reading === 'er' ? ['er', 'r'] : [reading] // "花儿"可以打成 huar
}

function matchFull(letters: string, chars: readonly (readonly string[])[]): string[] | null {
  const [readings, ...others] = chars
  if (readings === undefined) return letters === '' ? [] : null
  if (readings.length === 0) {
    const rest = matchFull(letters, others)
    return rest && ['', ...rest]
  }
  for (const reading of readings) {
    for (const spelling of spellings(reading)) {
      const rest = letters.startsWith(spelling) ? matchFull(letters.slice(spelling.length), others) : null
      if (rest) return [reading, ...rest]
    }
  }
  return null
}

/** 用全拼打出来的字，每个字用的是哪个读音（标点是空字符串）。不是全拼就返回 null。 */
export function readCommit({ letters, chars }: Commit, readingsOf: ReadingsOf): string[] | null {
  return letters === '' ? null : matchFull(stripped(letters), chars.map(readingsOf))
}

/** 某个位置现在的字，用户打的是哪个读音。不知道就返回 undefined。 */
export function spelledAt(commits: readonly Commit[], index: number, readingsOf: ReadingsOf): string | undefined {
  const commit = commits.findLast(({ start, chars }) => index >= start && index < start + chars.length)
  return (commit && readCommit(commit, readingsOf)?.[index - commit.start]) || undefined
}

const PROOFS_NEEDED = 3

/**
 * 从最近几次选字看，用户是不是在用全拼。
 *
 * 要有 3 次选字，字母和选出的字的完整拼音一致，而且里面有 3 个字母以上的音节。
 * 双拼每个字只按两个键，五笔的字母和拼音无关，都凑不出来。
 * 中间只要有一次对不上（简拼、手误、模糊音）就重新数：宁可漏掉，也不要误报。
 */
export function usesFullPinyin(commits: readonly Commit[], readingsOf: ReadingsOf): boolean {
  let proofs = 0
  for (const commit of commits.toReversed()) {
    if (commit.letters === '' || commit.chars.every((char) => readingsOf(char).length === 0)) continue
    const syllables = readCommit(commit, readingsOf)
    if (!syllables) return false
    if (syllables.some(({ length }) => length >= 3)) proofs += 1
    if (proofs === PROOFS_NEEDED) return true
  }
  return false
}

/**
 * 从头开始，最多有多少个字母能解释成 chars 的全拼或简拼。
 * 每个字可以打完整的拼音，也可以只打声母或第一个字母，最后一个字可以还没打完。
 */
function explainedLength(letters: string, chars: readonly (readonly string[])[]): number {
  let starts = new Set([0])
  let longest = 0
  for (const readings of chars) {
    const next = new Set<number>()
    for (const start of starts) {
      for (const spelling of readings.flatMap(spellings)) {
        let shared = 0
        while (shared < spelling.length && letters[start + shared] === spelling[shared]) shared += 1
        longest = Math.max(longest, start + shared)
        for (const length of [spelling.length, splitSyllable(spelling).initial.length, 1]) {
          if (length > 0 && shared >= length) next.add(start + length)
        }
      }
    }
    starts = next
  }
  return longest
}

/**
 * 选字之前的提醒：正在拼写的字母，从第几个开始和要打的字对不上。都对得上，或者没法判断，返回 null。
 * 位置按 letters 原来的内容算，包括空格。调用之前要先用 usesFullPinyin 确认用户在用全拼。
 */
export function firstMismatch(
  letters: string,
  position: number,
  { pinyin, readingsOf }: Phonetics,
  textChars: readonly string[],
): number | null {
  // 分几次选字时，前面已经选好的字和后面的字母混在一起："床qian ming"
  const picked = /^\p{Script=Han}*/u.exec(letters)![0]
  const rest = letters.slice(picked.length)
  if (!isLetters(rest)) return null

  // 只看到下一个标点为止
  const upcoming: string[][] = []
  for (let index = position + splitChars(picked).length; pinyin[index]; index += 1) {
    upcoming.push([plainPinyin(pinyin[index]!), ...readingsOf(textChars[index]!)])
  }
  if (upcoming.length === 0) return null

  const typed = stripped(rest)
  const explained = explainedLength(typed, upcoming)
  if (explained === typed.length) return null
  let index = picked.length
  for (let left = explained; ; index += 1) {
    if (stripped(letters[index]!) === '') continue
    if (left === 0) return index
    left -= 1
  }
}
