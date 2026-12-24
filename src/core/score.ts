import { judge } from './judge'
import { groupStart, type Language } from './practiceText'
import type { Commit, Session } from './session'

export interface Score {
  ms: number
  /** 现在留在纸面上的正确字数。改对的算，删掉的不算。 */
  correct: number
  /** 输入了几次，改掉的也算 */
  inputs: number
  /** 其中打错的次数 */
  wrongs: number
}

/** 0 到 1。每次输入都算，打错后改对了，也算错过一次。 */
export const accuracy = ({ inputs, wrongs }: Score) => (inputs === 0 ? 1 : (inputs - wrongs) / inputs)

/** 已经打完几组 */
export function completedGroups({ text, typed }: Session): number {
  return text.groupEnds.filter((end) => end <= typed.length).length
}

/** 从 first 组到 last 组（包含）合起来的成绩 */
export function scoreGroups({ text, typed, groups }: Session, first: number, last: number): Score {
  const records = groups.slice(first, last + 1)
  const start = groupStart(text, first)
  const correct = typed
    .slice(start, text.groupEnds[last])
    .filter((char, offset) => judge(text.chars[start + offset]!, char, false) === 'correct').length
  return {
    ms: records.reduce((sum, record) => sum + record.ms, 0),
    correct,
    inputs: records.reduce((sum, record) => sum + record.inputs, 0),
    wrongs: records.reduce((sum, record) => sum + record.wrongs, 0),
  }
}

export function charsPerMinute({ ms, correct }: Score): number {
  return ms === 0 ? 0 : correct / (ms / 60_000)
}

/** 中文看字/分钟，英文看 WPM（5 个字符算一个词） */
export function speed(score: Score, language: Language): number {
  return language === 'zh' ? charsPerMinute(score) : charsPerMinute(score) / 5
}

export interface CommonMistake {
  expected: string
  /** 打错了几次，改对了的也算 */
  count: number
  /** 打成了什么，不重复 */
  typed: readonly string[]
}

/** 最常打错的字，次数多的在前，次数相同时先出现的在前 */
export function commonMistakes(text: Session['text'], commits: readonly Commit[], limit = 8): CommonMistake[] {
  const found = new Map<string, { count: number; typed: Set<string> }>()
  for (const { start, chars } of commits) {
    chars.forEach((char, offset) => {
      const expected = text.chars[start + offset]!
      if (judge(expected, char, false) === 'correct') return
      const entry = found.get(expected) ?? { count: 0, typed: new Set() }
      entry.count += 1
      entry.typed.add(char)
      found.set(expected, entry)
    })
  }
  return Array.from(found, ([expected, { count, typed }]) => ({ expected, count, typed: [...typed] }))
    .toSorted((a, b) => b.count - a.count)
    .slice(0, limit)
}
