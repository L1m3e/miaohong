import type { TextForm } from './ownText'
import { verseGroups } from './verse'

/** 后面有句点，但不是一句话的结尾：Mr. Smith，J. K. Rowling。单独的 I 除外。 */
const abbreviation = /\b(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|e\.g|i\.e|Fig|[A-HJ-Z])\.$/

function englishSentences(line: string): string[] {
  const sentences: string[] = []
  let start = 0
  for (const match of line.matchAll(/[.!?]+["')\]]* (?=["'([]*[\p{Lu}\d])/gu)) {
    const end = match.index + match[0].length
    const sentence = line.slice(start, end).trimEnd()
    if (abbreviation.test(sentence)) continue
    sentences.push(sentence)
    start = end
  }
  return [...sentences, line.slice(start)]
}

/** 句号、问号、感叹号后面分开，后引号跟着前一句 */
const chineseSentences = (line: string) => line.match(/.+?(?:[。！？!?]+[”’"'」』）)]*|$)/gu) ?? []

export interface TextGroups {
  groups: string[]
  /** 从第几组开始是新的一段 */
  paragraphStarts: number[]
}

/** 把整理过的文本分组。每行单独分，一组不会跨过换行。 */
export function groupText(content: string, form: TextForm): TextGroups {
  const split = { 'zh-prose': chineseSentences, 'zh-verse': verseGroups, en: englishSentences }[form]
  const groups: string[] = []
  const paragraphStarts: number[] = []
  let previousBlank = true
  for (const line of content.split('\n')) {
    if (line === '') {
      previousBlank = true
      continue
    }
    // 文章的每一行是一段。诗词每句一行，空行才表示下阕。
    if (previousBlank || form !== 'zh-verse') paragraphStarts.push(groups.length)
    groups.push(...split(line).map((group) => group.trim()).filter(Boolean))
    previousBlank = false
  }
  return { groups, paragraphStarts }
}
