import { pinyinPerChar, type Annotated, type EnContent, type Level, type Poem, type ZhContent } from './content'
import { createText, createWordText, type PracticeText } from './practiceText'
import { verseGroups } from './verse'

export type ZhKind = 'poems' | 'sentences' | 'words'
export type EnKind = 'sentences' | 'words'

/** 一轮练习 */
export interface Round {
  text: PracticeText
  /** 每个字的拼音，英文是空的 */
  pinyin: readonly string[]
  title?: string
  byline?: string
  /** 这一轮抽到的内容，下一轮尽量避开 */
  items: readonly string[]
}

/** 返回 0 到 1 之间的随机数，和 Math.random 一样。由外面传入，方便测试。 */
export type Random = () => number

const WORDS_PER_GROUP = 10
const WORDS_PER_ROUND = 30
const SENTENCES_PER_ROUND = 5

/** 随机抽 count 个，不重复。剩下的够用时，避开 avoid 里的。 */
export function sample<T>(items: readonly T[], count: number, random: Random, avoid: (item: T) => boolean = () => false): T[] {
  const fresh = items.filter((item) => !avoid(item))
  const pool = fresh.length >= count ? fresh : [...items]
  const picked: T[] = []
  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(random() * pool.length)
    picked.push(pool[index]!)
    // 用最后一个填补空位，不用移动整个数组
    pool[index] = pool.at(-1)!
    pool.pop()
  }
  return picked
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))
}

function poemRound({ title, dynasty, author, paragraphs }: Poem): Round {
  const groups = paragraphs.map(([text]) => verseGroups(text))
  let start = 0
  const paragraphStarts = groups.map(({ length }) => (start += length) - length)
  return {
    text: { ...createText('zh', groups.flat()), paragraphStarts },
    pinyin: paragraphs.flatMap(pinyinPerChar),
    title,
    byline: `${dynasty} · ${author}`,
    items: [title],
  }
}

export function drawZh(
  content: ZhContent,
  { kind, level, poem }: { kind: ZhKind; level: Level; poem: string },
  random: Random,
  previous: readonly string[] = [],
): Round {
  if (kind === 'poems') return poemRound(content.poems.find(({ title }) => title === poem) ?? content.poems[0]!)

  const avoid = ([text]: Annotated) => previous.includes(text)
  const picked =
    kind === 'words'
      ? sample(content.words[level], WORDS_PER_ROUND, random, avoid)
      : sample(content.sentences, SENTENCES_PER_ROUND, random, avoid)
  const items = picked.map(([text]) => text)
  return {
    text: kind === 'words' ? createWordText('zh', chunk(items, WORDS_PER_GROUP)) : createText('zh', items),
    pinyin: picked.flatMap(pinyinPerChar),
    items,
  }
}

export function drawEn(
  content: EnContent,
  { kind, level }: { kind: EnKind; level: Level },
  random: Random,
  previous: readonly string[] = [],
): Round {
  if (kind === 'words') {
    const items = sample(content.words[level], WORDS_PER_ROUND, random, (word) => previous.includes(word))
    return { text: createWordText('en', chunk(items, WORDS_PER_GROUP)), pinyin: [], items }
  }
  const [passage] = sample(content.passages, 1, random, ({ title }) => previous.includes(title))
  const { title, sentences } = passage!
  return { text: createText('en', sentences), pinyin: [], title, items: [title] }
}

/** 换一首：随机选一首别的 */
export function otherPoem({ poems }: ZhContent, current: string, random: Random): string {
  return sample(poems, 1, random, ({ title }) => title === current)[0]!.title
}
