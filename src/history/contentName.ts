import type { PracticeResult } from '../core/history'
import { kindNames, levelNames } from '../practice/labels'

/** 练的是什么：有标题就用标题，词汇写难度 */
export function contentName({ language, kind, level, title }: PracticeResult): string {
  if (title) return title
  const name = kindNames[language][kind] ?? ''
  return level ? `${name}（${levelNames[level]}）` : name
}
