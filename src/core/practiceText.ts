export type Language = 'zh' | 'en'

/** 一轮要打的文字。组和组之间没有字符，换行不需要用户打。 */
export interface PracticeText {
  language: Language
  chars: readonly string[]
  /** 每一组在 chars 里的结束位置（不包含） */
  groupEnds: readonly number[]
  /** 每个词的结束位置（不包含）。只有中文词汇有：词和词之间空开，换行时不拆开。 */
  wordEnds?: readonly number[]
  /** 从第几组开始是新的一段，例如词的下阕 */
  paragraphStarts?: readonly number[]
}

const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' })

/** 按用户看到的"一个字"拆开。emoji 和生僻字在 JS 里长度是 2，不能直接用下标。 */
export function splitChars(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

export function createText(language: Language, groups: readonly string[]): PracticeText {
  const chars: string[] = []
  const groupEnds: number[] = []
  for (const group of groups) {
    chars.push(...splitChars(group))
    groupEnds.push(chars.length)
  }
  return { language, chars, groupEnds }
}

/** 每组是一串词。中文的词直接相连，英文的词用空格隔开。 */
export function createWordText(language: Language, groups: readonly (readonly string[])[]): PracticeText {
  const text = createText(language, groups.map((words) => words.join(language === 'zh' ? '' : ' ')))
  if (language === 'en') return text
  let end = 0
  return { ...text, wordEnds: groups.flat().map((word) => (end += splitChars(word).length)) }
}

export function groupStart({ groupEnds }: PracticeText, group: number): number {
  return group === 0 ? 0 : groupEnds[group - 1]!
}

/** 第 index 个字属于哪一组 */
export function groupAt({ groupEnds }: PracticeText, index: number): number {
  const group = groupEnds.findIndex((end) => index < end)
  return group === -1 ? groupEnds.length - 1 : group
}
