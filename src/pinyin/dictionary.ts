import { pinyin } from 'pinyin-pro'
import { isHanzi } from '../core/content'
import { plainPinyin } from '../core/pinyin/syllable'

// 这个文件会带上整个字典，只能用 import() 加载，见 useDictionary。

/** 给一段文字标上带声调的拼音。会根据前后的字判断多音字，但不一定对。标点是空字符串。 */
export function annotate(chars: readonly string[]): string[] {
  // pinyin-pro 按码位返回，一个 emoji 可能占好几个
  const readings = pinyin(chars.join(''), { type: 'array', toneSandhi: false })
  let offset = 0
  return chars.map((char) => {
    const reading = readings[offset]
    offset += Array.from(char).length
    return isHanzi(char) && reading !== undefined && reading !== char ? reading : ''
  })
}

/** 一个字的所有读音，带声调 */
export const tonedReadings = (char: string): string[] => pinyin(char, { type: 'array', multiple: true })

/** 字典里没有，但输入法里可以这样打的读音 */
const extraReadings: Record<string, string[]> = { 嗯: ['en'] }

const cache = new Map<string, readonly string[]>()

export function readingsOf(char: string): readonly string[] {
  if (!isHanzi(char)) return []
  const cached = cache.get(char)
  if (cached) return cached
  const found = pinyin(char, { type: 'array', multiple: true }).filter((reading) => reading !== char)
  const readings = [...new Set([...found.map(plainPinyin), ...(extraReadings[char] ?? [])])]
  cache.set(char, readings)
  return readings
}
