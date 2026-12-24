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
