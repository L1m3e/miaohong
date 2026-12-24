/**
 * - correct / wrong：计入成绩，位置前进一格
 * - ignored：不计入成绩，位置不动
 * - wrong-ime：同 ignored，另外提示用户切换输入法
 */
export type Verdict = 'correct' | 'wrong' | 'ignored' | 'wrong-ime'

const isAscii = (char: string) => char.codePointAt(0)! < 128

/** 要用中文输入法打的字：汉字、中文标点、全角字符。é、★ 这样的不算，它们和输入法没有关系。 */
const isChinese = (char: string) => /^[\p{Script=Han}\u3000-\u303F\uFF00-\uFFEF“”‘’…—·]/u.test(char)

/** 引号不区分方向：中文输入法里左右引号按的是同一个键。 */
function normalizeQuotes(char: string): string {
  if (/[“”„‟＂]/.test(char)) return '"'
  if (/[‘’‚‛＇]/.test(char)) return "'"
  return char
}

export function judge(expected: string, typed: string, atGroupStart: boolean): Verdict {
  if (typed === expected) return 'correct'
  if (/^\s$/.test(typed) && typed !== ' ') return 'ignored' // 换行、制表符

  // 要打中文引号时，英文输入法打出的直引号不算对，所以先看两边是不是同一类字符
  const expectsAscii = isAscii(expected)
  if (expectsAscii && normalizeQuotes(typed) === expected) return 'correct'
  if (expectsAscii ? isChinese(typed) : isChinese(expected) && isAscii(typed)) {
    // 选字后多按了一次空格或数字键，不用提示
    return /^[\d ]$/.test(typed) ? 'ignored' : 'wrong-ime'
  }

  if (normalizeQuotes(typed) === normalizeQuotes(expected)) return 'correct'
  // 上一组结尾习惯性多打的空格
  if (typed === ' ' && atGroupStart) return 'ignored'
  return 'wrong'
}
