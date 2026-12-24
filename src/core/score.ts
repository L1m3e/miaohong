import { judge } from './judge'
import { groupStart, type Language } from './practiceText'
import type { Session } from './session'

export interface Score {
  ms: number
  /** 现在留在纸面上的正确字数。改对的算，删掉的不算。 */
  correct: number
  /** 0 到 1。每次输入都算，打错后改对了，也算错过一次。 */
  accuracy: number
}

/** 已经打完几组 */
export function completedGroups({ text, typed }: Session): number {
  return text.groupEnds.filter((end) => end <= typed.length).length
}

/** 从 first 组到 last 组（包含）合起来的成绩 */
export function scoreGroups({ text, typed, groups }: Session, first: number, last: number): Score {
  const records = groups.slice(first, last + 1)
  const inputs = records.reduce((sum, record) => sum + record.inputs, 0)
  const wrongs = records.reduce((sum, record) => sum + record.wrongs, 0)
  const start = groupStart(text, first)
  const correct = typed
    .slice(start, text.groupEnds[last])
    .filter((char, offset) => judge(text.chars[start + offset]!, char, false) === 'correct').length
  return {
    ms: records.reduce((sum, record) => sum + record.ms, 0),
    correct,
    accuracy: inputs === 0 ? 1 : (inputs - wrongs) / inputs,
  }
}

export function charsPerMinute({ ms, correct }: Score): number {
  return ms === 0 ? 0 : correct / (ms / 60_000)
}

/** 中文看字/分钟，英文看 WPM（5 个字符算一个词） */
export function speed(score: Score, language: Language): number {
  return language === 'zh' ? charsPerMinute(score) : charsPerMinute(score) / 5
}
