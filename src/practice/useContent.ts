import { useEffect, useState } from 'react'
import type { EnContent, ZhContent } from '../core/content'

/** 自带的内容。JSON 里的数组没有长度信息，类型要自己写；格式由 scripts/content/ 的测试保证。 */
export const loadContent = {
  zh: async () => (await import('../data/zh.json')).default as unknown as ZhContent,
  en: async () => (await import('../data/en.json')).default as EnContent,
}

/** 加载好之前是 null，加载失败是 'failed' */
export function useContent<T>(load: () => Promise<T>): T | null | 'failed' {
  const [content, setContent] = useState<T | null | 'failed'>(null)
  useEffect(() => {
    let cancelled = false
    load().then(
      (loaded) => !cancelled && setContent(() => loaded),
      () => !cancelled && setContent('failed'),
    )
    return () => {
      cancelled = true
    }
  }, [load])
  return content
}
