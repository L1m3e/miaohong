import { useEffect, useState } from 'react'
import type { Round } from '../core/round'
import { loadFonts, type FontRequest } from './loadFonts'

const latin = "400 32px 'Source Serif 4 Variable'"
const hanzi = "400 40px 'Noto Serif SC Variable'"

/** 这一轮要用的字体加载好以后（或者超时以后）返回 true。换一轮时重新加载。 */
export function usePracticeFonts(round: Round): boolean {
  const [readyRound, setReadyRound] = useState<Round | null>(null)

  useEffect(() => {
    let cancelled = false
    const { text, title = '', byline = '' } = round
    const shown = text.chars.join('') + title + byline
    // 中文模式还要显示拼音和正在拼写的字母
    const requests: FontRequest[] =
      text.language === 'zh'
        ? [
            { font: hanzi, text: shown },
            { font: latin, text: 'abcdefghijklmnopqrstuvwxyzāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ' },
          ]
        : [{ font: latin, text: shown }]
    void loadFonts(requests).then(() => {
      if (!cancelled) setReadyRound(round)
    })
    return () => {
      cancelled = true
    }
  }, [round])

  return readyRound === round
}
