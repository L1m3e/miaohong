import { isHanzi } from './content'
import { groupStart, splitChars, type Language, type PracticeText } from './practiceText'

export const textForms = ['zh-prose', 'zh-verse', 'en'] as const

/** 文章按整句分组，诗词按逗号分组 */
export type TextForm = (typeof textForms)[number]

/** 手动改的拼音。键是全文第几个汉字（从 0 开始），这样分组、空格和标点怎么变都不影响。 */
export type Readings = Readonly<Record<number, string>>

/** 用户自己的文本 */
export interface OwnText {
  id: string
  title: string
  form: TextForm
  /** 已经整理过的文字 */
  content: string
  readings: Readings
  createdAt: number
  updatedAt: number
}

export const languageOf = (form: TextForm): Language => (form === 'en' ? 'en' : 'zh')

export const hanziOf = (content: string) => splitChars(content).filter(isHanzi)

/** 猜一段粘贴进来的文字是哪一种。猜错了用户可以自己改。 */
export function guessForm(raw: string): TextForm {
  const hanzi = hanziOf(raw).length
  const words = raw.match(/[a-z]+/gi)?.length ?? 0
  if (hanzi === 0 || hanzi < words) return 'en'
  // 没有字母和引号，每个分句又都不超过 10 个字的，多半是诗词。"君不见黄河之水天上来"是 10 个字。
  const clauses = raw.split(/[，。？！；、：\s]+/)
  return words > 0 || /[“”]/.test(raw) || clauses.some((clause) => hanziOf(clause).length > 10) ? 'zh-prose' : 'zh-verse'
}

/** 整理粘贴进来的文字，去掉看不见的和键盘上打不出来的字符。 */
export function tidyText(raw: string, form: TextForm): string {
  const text = raw
    .replaceAll(/\r\n?|[\u2028\u2029]/g, '\n')
    // 零宽字符看不见，也打不出来
    .replaceAll(/[\u00AD\u200B\u200C\u200E\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
    // 不间断空格、全角空格、制表符都变成一个普通空格
    .replaceAll(/[^\S\n]+/g, ' ')
    .replaceAll(/ ?\n ?/g, '\n')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim()

  // 打中文时不会专门打空格，"在 2024 年"留着空格的话，漏打一个后面就全错位了。英文单词之间的空格保留。
  if (form !== 'en') return text.replaceAll(/(?<=[^\p{ASCII}]) | (?=[^\p{ASCII}])/gu, '')
  return (
    text
      // 全角标点变半角，省略号变三个点，PDF 里的连字 ﬁ 变成 fi
      .normalize('NFKC')
      .replaceAll(/[“”„‟]/g, '"')
      .replaceAll(/[‘’‚‛]/g, "'")
      .replaceAll(/[‐‑‒–—―−]/g, '-')
      // 从 PDF 或邮件里复制的文字，一句话中间会有换行。下一行是小写字母开头的，接回来。
      .replaceAll(/(?<![.!?:\n])\n(?=[a-z])/g, ' ')
  )
}

/** 没有写标题时，用第一个分句，太长就只要开头 */
export function defaultTitle(content: string): string {
  const [line = ''] = content.split('\n')
  const clause = /^.+?(?=[，。！？；]|[.!?,;](?:\s|$)|$)/u.exec(line)?.[0] ?? line
  const chars = splitChars(clause)
  return chars.length <= 24 ? clause : `${chars.slice(0, 24).join('').trimEnd()}…`
}

const CONTEXT = 4

/**
 * 修改文字以后，把手动改过的拼音挪到新的位置。
 * 靠前后的字来认：左边或右边至少有两个字和原来一样，才算是同一个字。认不出来的就去掉。
 */
export function moveReadings(before: string, after: string, readings: Readings): Readings {
  if (before === after) return readings
  const from = hanziOf(before)
  const to = hanziOf(after)
  let prefix = 0
  while (prefix < from.length && from[prefix] === to[prefix]) prefix += 1

  const moved: Record<number, string> = {}
  for (const [key, reading] of Object.entries(readings)) {
    const index = Number(key)
    const sameChars = (candidate: number, step: 1 | -1) => {
      let count = 0
      while (count < CONTEXT && from[index + step * (count + 1)] === to[candidate + step * (count + 1)]) count += 1
      return count
    }
    // 只改了一处的话，新位置就在这里。前后都一样的有好几个时，选离这里最近的。
    const expected = index < prefix ? index : index + to.length - from.length
    let best: { position: number; score: number } | null = null
    for (let position = 0; position < to.length; position += 1) {
      if (to[position] !== from[index]) continue
      const left = sameChars(position, -1)
      const right = sameChars(position, 1)
      if (Math.max(left, right) < 2) continue
      const score = left + right
      const closer = best && Math.abs(position - expected) < Math.abs(best.position - expected)
      if (!best || score > best.score || (score === best.score && closer)) best = { position, score }
    }
    if (best) moved[best.position] = reading
  }
  return moved
}

/** 把手动改的拼音盖在自动标的拼音上 */
export function applyReadings(chars: readonly string[], pinyin: readonly string[], readings: Readings): string[] {
  let hanzi = -1
  return chars.map((char, index) => {
    if (!isHanzi(char)) return ''
    hanzi += 1
    return readings[hanzi] ?? pinyin[index] ?? ''
  })
}

/** 给整段文本标拼音。每组分开标，这样前一行的末尾和后一行的开头不会被当成一个词。 */
export function annotateText(
  text: PracticeText,
  annotate: (chars: readonly string[]) => readonly string[],
  readings: Readings,
): string[] {
  const pinyin = text.groupEnds.flatMap((end, group) => annotate(text.chars.slice(groupStart(text, group), end)))
  return applyReadings(text.chars, pinyin, readings)
}
