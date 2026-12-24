import { useEffect, useState } from 'react'
import type { Language } from '../core/practiceText'
import { charsPerMinute, completedGroups, scoreGroups, speed, type Score } from '../core/score'
import { elapsedMs, isFinished, type Session } from '../core/session'

function formatSpeed(score: Score, language: Language): string {
  const value = Math.round(speed(score, language))
  return language === 'zh' ? `${value} 字/分` : `${value} WPM`
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** 单独一个组件，这样每次跳秒不用重画文字区。 */
function Elapsed({ session }: { session: Session }) {
  const [now, setNow] = useState(() => performance.now())
  const running = session.lastAt !== null

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(timer)
  }, [running])

  return formatTime(elapsedMs(session, Math.max(now, session.lastAt ?? 0)))
}

interface StatusBarProps {
  session: Session
  onRestart: () => void
}

export function StatusBar({ session, onRestart }: StatusBarProps) {
  const { language } = session.text
  const completed = completedGroups(session)
  const last = completed > 0 ? scoreGroups(session, completed - 1, completed - 1) : null
  const average = completed > 0 ? scoreGroups(session, 0, completed - 1) : null
  const finished = isFinished(session)

  return (
    <div className="status-bar">
      <p>
        <span className="status-label">平均</span>
        <strong>{average ? formatSpeed(average, language) : '—'}</strong>
        {average && language === 'en' && (
          <span className="status-label ml-2">{Math.round(charsPerMinute(average))} 字符/分</span>
        )}
      </p>
      <p>
        <span className="status-label">上一组</span>
        {last ? formatSpeed(last, language) : '—'}
      </p>
      <p>
        <span className="status-label">正确率</span>
        {average ? `${Math.floor(average.accuracy * 100)}%` : '—'}
      </p>
      <p>
        <span className="status-label">用时</span>
        <Elapsed session={session} />
      </p>
      <button type="button" onClick={onRestart} className="ml-auto border-b border-rule py-1 hover:border-ink">
        {finished ? '再来一遍（Enter）' : '重来'}
      </button>
    </div>
  )
}
