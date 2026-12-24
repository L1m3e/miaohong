import { useEffect, useRef, useState } from 'react'
import type { RecordedEvent, Recording } from '../../input/recording'
import { plainTextareaProps, SENTINEL } from '../../input/textarea'
import { EventTable } from './EventTable'
import { recordEvents } from './recordEvents'
import type { Scenario } from './scenarios'

interface RecorderFieldProps {
  scenario: Scenario
  onSave: (recording: Recording) => Promise<void>
  onRestart: () => void
}

const buttonClass = 'border px-4 py-2 text-[15px] transition-colors'

export function RecorderField({ scenario, onSave, onRestart }: RecorderFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [events, setEvents] = useState<RecordedEvent[]>([])
  const [text, setText] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | { error: string }>('idle')
  const { sentinel = false, resetAfterCommit = false } = scenario

  useEffect(() => {
    const textarea = textareaRef.current!
    const startedAt = performance.now()
    let composing = false
    let committed = ''
    let timer: ReturnType<typeof setTimeout> | undefined

    const append = (event: RecordedEvent) => {
      setEvents((previous) => [...previous, event])
      setText(committed + textarea.value.replaceAll(SENTINEL, ''))
    }

    // 不在事件里直接清空，而是等这一轮事件结束。如果用户已经开始拼下一个词，就先不清空。
    const reset = () => {
      if (composing || textarea.value === SENTINEL) return
      committed += textarea.value.replaceAll(SENTINEL, '')
      textarea.value = SENTINEL
      append({
        t: Math.round(performance.now() - startedAt),
        type: 'reset',
        value: textarea.value,
        caret: textarea.selectionEnd,
      })
    }

    const stopRecording = recordEvents(textarea, startedAt, (event) => {
      if (event.type === 'compositionstart') composing = true
      if (event.type === 'compositionend') composing = false
      append(event)
      if (resetAfterCommit && (event.type === 'compositionend' || event.type === 'input')) {
        clearTimeout(timer)
        timer = setTimeout(reset, 0)
      }
    })

    textarea.value = sentinel ? SENTINEL : ''
    textarea.focus()
    return () => {
      clearTimeout(timer)
      stopRecording()
    }
  }, [sentinel, resetAfterCommit])

  const save = async () => {
    setStatus('saving')
    try {
      await onSave({ text, events })
    } catch (error) {
      setStatus({ error: error instanceof Error ? error.message : String(error) })
    }
  }

  const typed = events.some(({ type }) => type === 'input')
  const unexpected = typed && scenario.expected !== undefined && text !== scenario.expected

  return (
    <>
      <textarea
        ref={textareaRef}
        {...plainTextareaProps}
        aria-label="在这里打字"
        rows={2}
        className="mt-6 block w-full resize-none border border-rule bg-wash px-4 py-3 font-hanzi text-3xl leading-normal focus:border-ink focus:outline-none"
      />
      <p className="mt-3 min-h-6 text-[15px] text-muted" aria-live="polite">
        {scenario.expected && <>预期结果：{scenario.expected}　</>}
        {unexpected && '现在的结果和预期不一样。如果是打错了，请重录。'}
        {typeof status === 'object' && <span className="text-cinnabar">没有保存成功：{status.error}</span>}
      </p>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!events.some(({ type }) => type === 'keydown') || status === 'saving'}
          className={`${buttonClass} border-ink bg-ink text-paper disabled:opacity-40`}
        >
          保存，下一项
        </button>
        <button type="button" onClick={onRestart} className={`${buttonClass} border-rule hover:border-ink`}>
          重录
        </button>
      </div>
      <EventTable events={events} />
    </>
  )
}
