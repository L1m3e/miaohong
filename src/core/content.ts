import { splitChars } from './practiceText'

export type Level = 'easy' | 'medium' | 'hard'

/** 一段中文和它的拼音。拼音按汉字的顺序用空格隔开，标点没有拼音。 */
export type Annotated = readonly [text: string, pinyin: string]

export interface Poem {
  title: string
  dynasty: string
  author: string
  /** 诗只有一段，词分上下阕 */
  paragraphs: readonly Annotated[]
}

export interface ZhContent {
  words: Readonly<Record<Level, readonly Annotated[]>>
  sentences: readonly Annotated[]
  poems: readonly Poem[]
}

export interface EnContent {
  words: Readonly<Record<Level, readonly string[]>>
  passages: readonly { title: string; sentences: readonly string[] }[]
}

export const isHanzi = (char: string) => /^\p{Script=Han}/u.test(char)

/** 每个字的拼音，标点是空字符串 */
export function pinyinPerChar([text, pinyin]: Annotated): string[] {
  const readings = pinyin.split(' ')
  let next = 0
  return splitChars(text).map((char) => (isHanzi(char) ? (readings[next++] ?? '') : ''))
}
