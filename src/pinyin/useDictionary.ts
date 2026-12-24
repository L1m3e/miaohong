import { useEffect, useState } from 'react'

export type Dictionary = typeof import('./dictionary')

interface DictionaryState {
  /** 可以开始了：不需要字典、已经加载好，或者等不到了 */
  settled: boolean
  dictionary: Dictionary | null
}

/**
 * 只在需要时下载拼音字典。
 * 网络太慢或下载失败时不会一直等：先没有拼音地开始，下载好了再显示。
 */
export function useDictionary(needed: boolean, timeoutMs = 3000): DictionaryState {
  const [state, setState] = useState<DictionaryState>({ settled: !needed, dictionary: null })

  useEffect(() => {
    if (!needed) return
    let cancelled = false
    const settle = (dictionary: Dictionary | null) => {
      if (!cancelled) setState({ settled: true, dictionary })
    }
    const timer = setTimeout(() => settle(null), timeoutMs)
    import('./dictionary')
      .then(settle, () => settle(null))
      .finally(() => clearTimeout(timer))
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [needed, timeoutMs])

  return state
}
