import type { Language } from '../core/practiceText'
import { speed, type Score } from '../core/score'

export const speedUnit = (language: Language) => (language === 'zh' ? '字/分' : 'WPM')

export const formatSpeed = (score: Score, language: Language) =>
  `${Math.round(speed(score, language))} ${speedUnit(language)}`

/** 向下取整，只有全对才显示 100% */
export const formatAccuracy = ({ accuracy }: Score) => `${Math.floor(accuracy * 100)}%`

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
