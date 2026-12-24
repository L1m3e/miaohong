import type { Language } from '../core/practiceText'
import { accuracy, speed, type Score } from '../core/score'

export const speedUnit = (language: Language) => (language === 'zh' ? '字/分' : 'WPM')

export const formatSpeed = (score: Score, language: Language) =>
  `${Math.round(speed(score, language))} ${speedUnit(language)}`

/** 向下取整，只有全对才显示 100% */
export const formatAccuracy = (score: Score) => `${Math.floor(accuracy(score) * 100)}%`

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** 今年的不写年份：12月24日，2025年12月24日 */
export function formatDate(at: number, now = Date.now()): string {
  const date = new Date(at)
  const year = date.getFullYear() === new Date(now).getFullYear() ? '' : `${date.getFullYear()}年`
  return `${year}${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatDateTime(at: number): string {
  const date = new Date(at)
  return `${formatDate(at)} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 总时长：不到 1 分钟、25 分钟、3 小时 5 分钟 */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return '不到 1 分钟'
  const hours = Math.floor(minutes / 60)
  return hours === 0 ? `${minutes} 分钟` : `${hours} 小时 ${minutes % 60} 分钟`
}
