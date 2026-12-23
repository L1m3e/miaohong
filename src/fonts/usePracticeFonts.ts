import { useEffect, useState } from 'react'
import { loadFonts } from './loadFonts'

/** 练习用的汉字和拼音字体加载好以后（或者超时以后）返回 true。 */
export function usePracticeFonts(hanzi: string, pinyin: string): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void loadFonts([
      { font: "400 40px 'Noto Serif SC Variable'", text: hanzi },
      { font: "400 16px 'Source Serif 4 Variable'", text: pinyin },
    ]).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [hanzi, pinyin])

  return ready
}
