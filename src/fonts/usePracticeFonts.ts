import { useEffect, useState } from 'react'
import type { PracticeText } from '../core/practiceText'
import { loadFonts, type FontRequest } from './loadFonts'

const latin = "400 32px 'Source Serif 4 Variable'"
const hanzi = "400 40px 'Noto Serif SC Variable'"

/** 这一轮要用的字体加载好以后（或者超时以后）返回 true。 */
export function usePracticeFonts({ language, chars }: PracticeText): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const text = chars.join('')
    // 中文模式还要显示拼音和正在拼写的字母
    const requests: FontRequest[] =
      language === 'zh'
        ? [
            { font: hanzi, text },
            { font: latin, text: 'abcdefghijklmnopqrstuvwxyzāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ' },
          ]
        : [{ font: latin, text }]
    void loadFonts(requests).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [language, chars])

  return ready
}
