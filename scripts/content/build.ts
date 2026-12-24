import { pinyin } from 'pinyin-pro'
import { isHanzi, type Annotated, type EnContent, type Level, type Poem, type ZhContent } from '../../src/core/content'
import { splitChars } from '../../src/core/practiceText'
import { annotate } from '../../src/pinyin/dictionary'

/** data-src/ 里的原文，键是文件名 */
export type Sources = Record<'poems.txt' | 'words-zh.txt' | 'sentences-zh.txt' | 'words-en.txt' | 'passages-en.txt', string>

/** 把"朝(zhāo)辞"拆成文字和手动标的读音 */
export function parseMarked(marked: string): { chars: string[]; marks: Map<number, string> } {
  const chars: string[] = []
  const marks = new Map<number, string>()
  for (const [, text, mark] of marked.matchAll(/([^()]+)(?:\(([^()]+)\))?/g)) {
    chars.push(...splitChars(text!))
    if (mark) marks.set(chars.length - 1, mark)
  }
  return { chars, marks }
}

/** 标上拼音，手动标的读音优先 */
function readingsFor(marked: string): { chars: string[]; readings: string[]; marks: Map<number, string> } {
  const { chars, marks } = parseMarked(marked)
  const readings = annotate(chars).map((reading, index) => marks.get(index) ?? reading)
  chars.forEach((char, index) => {
    if (isHanzi(char) !== (readings[index] !== '')) throw new Error(`"${chars.join('')}"里的"${char}"没有拼音`)
  })
  return { chars, readings, marks }
}

function annotated(marked: string): Annotated {
  const { chars, readings } = readingsFor(marked)
  return [chars.join(''), readings.filter(Boolean).join(' ')]
}

const lines = (text: string) => text.split('\n').filter((line) => line.trim() !== '')

/** 按"# 标题"分成几节 */
function sections(text: string): { heading: string; body: string }[] {
  return text
    .split(/^# /m)
    .slice(1)
    .map((section) => {
      const end = section.indexOf('\n')
      return { heading: section.slice(0, end).trim(), body: section.slice(end + 1).trim() }
    })
}

const levelNames: Record<string, Level> = {
  简单: 'easy', 中等: 'medium', 困难: 'hard',
  simple: 'easy', medium: 'medium', hard: 'hard',
}

function byLevel<T>(text: string, convert: (word: string) => T): Record<Level, T[]> {
  const levels: Record<Level, T[]> = { easy: [], medium: [], hard: [] }
  const seen = new Set<string>()
  for (const { heading, body } of sections(text)) {
    for (const word of body.split(/\s+/)) {
      if (seen.has(word)) throw new Error(`"${word}"重复了`)
      seen.add(word)
      levels[levelNames[heading]!].push(convert(word))
    }
  }
  return levels
}

function poemSource({ heading, body }: { heading: string; body: string }) {
  const [byline, ...rest] = body.split('\n')
  const [dynasty, author] = byline!.split(' ')
  // 空行分开上下阕。诗没有空行，几行合成一段。
  const paragraphs = rest.join('\n').split(/\n\s*\n/).map((paragraph) => paragraph.replaceAll('\n', '').trim())
  return { title: heading, dynasty: dynasty!, author: author!, paragraphs }
}

export function buildZh(sources: Sources): ZhContent {
  return {
    words: byLevel(sources['words-zh.txt'], annotated),
    sentences: lines(sources['sentences-zh.txt']).map(annotated),
    poems: sections(sources['poems.txt']).map((section): Poem => {
      const { paragraphs, ...poem } = poemSource(section)
      return { ...poem, paragraphs: paragraphs.map(annotated) }
    }),
  }
}

export function buildEn(sources: Sources): EnContent {
  return {
    words: byLevel(sources['words-en.txt'], (word) => word),
    passages: sections(sources['passages-en.txt']).map(({ heading, body }) => ({ title: heading, sentences: lines(body) })),
  }
}

/** 列出所有多音字，给人核对。手动改过的读音加粗。 */
export function polyphoneReport(sources: Sources): string {
  let total = 0
  let corrected = 0
  const show = (marked: string) => {
    const { chars, readings, marks } = readingsFor(marked)
    return chars
      .map((char, index) => {
        if (marks.has(index)) {
          total += 1
          corrected += 1
          return `**${char}(${readings[index]})**`
        }
        if (!isHanzi(char) || pinyin(char, { type: 'array', multiple: true }).length < 2) return char
        total += 1
        return `${char}(${readings[index]})`
      })
      .join('')
  }
  const poems = sections(sources['poems.txt']).map((section) => {
    const { title, dynasty, author, paragraphs } = poemSource(section)
    return `### ${title}（${dynasty}·${author}）\n\n${paragraphs.map(show).join('\n\n')}`
  })
  const sentences = lines(sources['sentences-zh.txt']).map((line) => `- ${show(line)}`)
  const words = sections(sources['words-zh.txt']).map(({ heading, body }) => {
    const shown = body.split(/\s+/).map(show).filter((word) => word.includes('('))
    return `### ${heading}\n\n${shown.join('　')}`
  })
  return `# 多音字核对表

这个文件由 \`npm run content\` 生成，不要直接改。读音不对时，在 \`data-src/\` 的原文里写成"朝(zhāo)辞"，再重新生成。

只标出了多音字，一共 ${total} 处。**加粗**的 ${corrected} 处是 pinyin-pro 标错、已经手动改过的。

## 诗词

${poems.join('\n\n')}

## 句子

${sentences.join('\n')}

## 词汇

没有多音字的词没有列出来。

${words.join('\n\n')}
`
}
