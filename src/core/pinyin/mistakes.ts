import { judge } from '../judge'
import type { Session } from '../session'
import { classify, compareReadings, type MistakeType } from './compare'
import { readCommit } from './letters'
import type { Phonetics } from './syllable'

/**
 * 这一轮打错的地方，每一类有几次。和正确率一样按每次输入算，改对了的也算。
 * 一个错误可能同时算进两类，所以加起来可能比错误的总数多。
 */
export function countMistakes(
  { text, commits }: Pick<Session, 'text' | 'commits'>,
  { pinyin, readingsOf }: Phonetics,
): Partial<Record<MistakeType, number>> {
  const counts: Partial<Record<MistakeType, number>> = {}
  for (const commit of commits) {
    const spelled = readCommit(commit, readingsOf)
    commit.chars.forEach((char, offset) => {
      const index = commit.start + offset
      if (judge(text.chars[index]!, char, false) === 'correct') return
      const expected = pinyin[index]!
      const comparison = compareReadings(expected, readingsOf(char), spelled?.[offset])
      for (const type of classify(expected, comparison)) counts[type] = (counts[type] ?? 0) + 1
    })
  }
  return counts
}
