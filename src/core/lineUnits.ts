const opening = /^[“‘「『（《〈【]$/
/** 中文里夹着的英文单词和数字 */
const latin = /^[a-z\d]$/i
const closing = /^[”’」』）》〉】，。、；：？！…—·]$/

export interface LineUnit {
  start: number
  /** 不包含 */
  end: number
}

/**
 * 把一组字分成换行时不能拆开的小块。
 * 逗号、句号、右引号跟着前一个字，左引号跟着后一个字，不会单独落到行首或行尾。
 * 英文单词和数字也不拆开。
 */
export function lineUnits(chars: readonly string[]): LineUnit[] {
  const units: LineUnit[] = []
  chars.forEach((char, index) => {
    const previous = chars[index - 1]
    const joins = previous !== undefined && (opening.test(previous) || closing.test(char) || (latin.test(previous) && latin.test(char)))
    if (joins) units.at(-1)!.end = index + 1
    else units.push({ start: index, end: index + 1 })
  })
  return units
}
