import type { Level } from '../core/content'
import type { Kind } from '../core/history'
import type { Language } from '../core/practiceText'

export const kindNames: Record<Language, Partial<Record<Kind, string>>> = {
  zh: { poems: '诗词', sentences: '句子', words: '词汇', texts: '我的文本' },
  en: { sentences: '短文', words: '单词', texts: '我的文本' },
}

export const levelNames: Record<Level, string> = { easy: '简单', medium: '中等', hard: '困难' }

/** 把 { 值: 名字 } 变成选项 */
export const toOptions = <T extends string>(names: Partial<Record<T, string>>) =>
  Object.entries(names).map(([value, label]) => ({ value: value as T, label: label as string }))
