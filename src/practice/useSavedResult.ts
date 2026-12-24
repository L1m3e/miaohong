import { useEffect, useState } from 'react'
import type { Score } from '../core/score'
import type { Round } from '../core/round'
import { saveResult } from '../store/db'

/** 把打完的一轮存下来。返回 false 表示没有存成功。 */
export function useSavedResult({ text, kind, level, title }: Round, score: Score): boolean {
  // id 只生成一次，重复保存时还是同一条
  const [result] = useState(() => ({
    id: crypto.randomUUID(),
    at: Date.now(),
    language: text.language,
    kind,
    level: level ?? null,
    title: title ?? null,
    ...score,
  }))
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    saveResult(result).catch(() => setSaved(false))
  }, [result])
  return saved
}
