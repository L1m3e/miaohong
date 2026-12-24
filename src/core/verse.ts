import { isHanzi } from './content'

const MIN_LENGTH = 4

const hanziCount = (text: string) => Array.from(text).filter(isHanzi).length

/**
 * 把一段诗词分组：逗号、分号、句号、问号、感叹号处分开，顿号不分。
 *
 * 不足 4 个字的分句太短，速度没有意义，要和同一句里相邻的分句合并，优先和后面的合并：
 * "微冷，山头斜照却相迎。"是一组。后面没有了，就和前面的合并："转朱阁，低绮户，照无眠。"
 *
 * 短的问句和感叹句自成一句，和后一句合并："谁怕？一蓑烟雨任平生。"
 */
export function verseGroups(text: string): string[] {
  const groups: string[] = []
  let pending = ''
  let sentenceHasGroup = false
  for (const clause of text.match(/[^，；。？！]+[，；。？！]*/g) ?? []) {
    pending += clause
    if (hanziCount(pending) >= MIN_LENGTH) {
      groups.push(pending)
      pending = ''
      sentenceHasGroup = true
    }
    if (clause.endsWith('。') && pending !== '' && sentenceHasGroup) {
      groups[groups.length - 1] += pending
      pending = ''
    }
    if (/[。？！]$/.test(clause)) sentenceHasGroup = false
  }
  if (pending === '') return groups
  return groups.length === 0 ? [pending] : [...groups.slice(0, -1), groups.at(-1)! + pending]
}
