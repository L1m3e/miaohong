/** 查一个字的所有读音，去掉声调，ü 写成 v。不是汉字时返回空数组。由外面传入，core 不依赖字典。 */
export type ReadingsOf = (char: string) => readonly string[]

/** 一段文字的读音资料 */
export interface Phonetics {
  /** 每个字在这段文字里的正确读音，带声调。标点是空字符串。 */
  pinyin: readonly string[]
  readingsOf: ReadingsOf
}

/** 去掉声调，ü 写成 v：lǜ → lv */
export function plainPinyin(pinyin: string): string {
  return pinyin.toLowerCase().normalize('NFD').replaceAll('u\u0308', 'v').replaceAll(/\p{M}/gu, '')
}

/** 拆成声母和韵母。y 和 w 也当作声母，因为打字时它们是单独的字母。 */
export function splitSyllable(syllable: string): { initial: string; final: string } {
  const initial = /^(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw])(?=[aeiouv])/.exec(syllable)?.[0] ?? ''
  return { initial, final: syllable.slice(initial.length) }
}

const finals = new Set(
  'a o e ai ei ao ou an en ang eng ong er i ia ie iao iu ian in iang ing iong u ua uo uai ui uan un uang ue v ve van vn'.split(' '),
)

const toneMarks = ['\u0304', '\u0301', '\u030C', '\u0300']

/** 把用户输入的拼音变成带声调的写法：zhao1 → zhāo，lv4 → lǜ，de → de。不是拼音就返回 null。 */
export function parsePinyin(input: string): string | null {
  const text = input.trim().toLowerCase()
  const plain = plainPinyin(text.replace(/[0-5]$/, ''))
  if (!finals.has(splitSyllable(plain).final)) return null
  if (!/[1-4]$/.test(text)) return /\p{M}/u.test(text.normalize('NFD')) ? text.normalize('NFC') : plain.replace('v', 'ü')

  // 声调标在 a 或 e 上；没有的话，ou 标在 o 上，其他标在最后一个韵母上
  const place = /[ae]/.exec(plain)?.index ?? (plain.includes('ou') ? plain.indexOf('o') : plain.search(/[iouv][^iouv]*$/))
  const marked = plain.slice(0, place + 1) + toneMarks[Number(text.at(-1)) - 1]! + plain.slice(place + 1)
  return marked.replace('v', 'u\u0308').normalize('NFC')
}
