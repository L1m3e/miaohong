import { useEffect, useState } from 'react'
import { charsPerMinute, completedGroups, scoreGroups } from '../core/score'
import { elapsedMs, isFinished, type Session } from '../core/session'
import { formatAccuracy, formatSpeed, formatTime } from './format'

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

function LiveScore({ session }: { session: Session }) {
  const { language } = session.text
  const completed = completedGroups(session)
  const last = completed > 0 ? scoreGroups(session, completed - 1, completed - 1) : null
  const average = completed > 0 ? scoreGroups(session, 0, completed - 1) : null
  return (
    <>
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
        {average ? formatAccuracy(average) : '—'}
      </p>
      <p>
        <span className="status-label">用时</span>
        <Elapsed session={session} />
      </p>
    </>
  )
}

interface StatusBarProps {
  session: Session
  /** null 时只有重来按钮 */
  nextLabel: string | null
  onRepeat: () => void
  onNext: () => void
}

/** 打字时显示每组的成绩。打完以后总成绩在上面，这里只留按钮。 */
export function StatusBar({ session, nextLabel, onRepeat, onNext }: StatusBarProps) {
  const finished = isFinished(session)
  const button = 'border-b border-rule py-1 hover:border-ink'
  return (
    <div className="status-bar">
      {!finished && <LiveScore session={session} />}
      <div className="ml-auto flex gap-6">
        <button type="button" onClick={onRepeat} className={button}>
          {finished ? `再打一遍${nextLabel === null ? '（Enter）' : ''}` : '重来'}
        </button>
        {nextLabel !== null && (
          <button type="button" onClick={onNext} className={button}>
            {finished ? `${nextLabel}（Enter）` : nextLabel}
          </button>
        )}
      </div>
    </div>
  )
}
