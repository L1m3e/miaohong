import type { Level } from './content'
import type { Language } from './practiceText'
import type { Score } from './score'

export const kinds = ['poems', 'sentences', 'words', 'texts'] as const

/** 练的是哪一类内容。英文短文算 sentences。 */
export type Kind = (typeof kinds)[number]

/** 一轮的成绩。只存原始数字，速度和正确率用的时候再算。 */
export interface PracticeResult extends Score {
  id: string
  /** 打完的时间 */
  at: number
  language: Language
  kind: Kind
  /** 只有词汇和单词分难度 */
  level: Level | null
  title: string | null
}

/** 几轮合起来的成绩。打得多的一轮占的比重大。 */
export function totalScore(scores: readonly Score[]): Score {
  const sum = (key: keyof Score) => scores.reduce((total, score) => total + score[key], 0)
  return { ms: sum('ms'), correct: sum('correct'), inputs: sum('inputs'), wrongs: sum('wrongs') }
}

/** 每一轮和它前面几轮合起来的成绩，用来画变化曲线。开头不够 size 轮时，有几轮算几轮。 */
export function rollingScores(scores: readonly Score[], size: number): Score[] {
  return scores.map((_, index) => totalScore(scores.slice(Math.max(0, index - size + 1), index + 1)))
}

/** 坐标轴的刻度：3 到 6 个整齐的数，刚好包住 min 到 max */
export function axisTicks(min: number, max: number): number[] {
  const rough = Math.max(max - min, 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, [1, 2, 5, 10].find((multiple) => multiple * power >= rough)! * power)
  const first = Math.floor(min / step)
  const last = Math.max(Math.ceil(max / step), first + 1)
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}
