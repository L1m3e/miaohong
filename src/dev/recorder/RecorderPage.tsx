import { useEffect, useState } from 'react'
import type { Recording } from '../../input/recording'
import { browserName, fetchRecordedIds, saveRecording } from './recordingsApi'
import { RecorderField } from './RecorderField'
import { scenarios } from './scenarios'

const browser = browserName(navigator.userAgent)
const browserLabel = { chrome: 'Chrome', safari: 'Safari', other: '其他浏览器' }[browser]

/** 只在开发时出现。录下真实输入法触发的事件，当作自动化测试的数据。 */
export default function RecorderPage() {
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [recorded, setRecorded] = useState<string[]>([])
  const [error, setError] = useState('')
  const scenario = scenarios[index]!
  const done = scenarios.every(({ id }) => recorded.includes(id))

  useEffect(() => {
    fetchRecordedIds().then(
      (ids) => {
        setRecorded(ids)
        setIndex(Math.max(0, scenarios.findIndex(({ id }) => !ids.includes(id))))
      },
      (reason: unknown) => setError(String(reason)),
    )
  }, [])

  const select = (next: number) => {
    setIndex(next)
    setAttempt((value) => value + 1)
  }

  const save = async (recording: Recording) => {
    await saveRecording(scenario.id, recording)
    const ids = [...new Set([...recorded, scenario.id])]
    setRecorded(ids)
    // 从下一项开始，找还没录的
    const order = scenarios.map((_, offset) => (index + 1 + offset) % scenarios.length)
    select(order.find((next) => !ids.includes(scenarios[next]!.id)) ?? index)
  }

  return (
    <div className="grid gap-x-14 gap-y-10 pt-12 pb-24 md:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <h1 className="font-hanzi text-3xl font-medium">事件录制</h1>
        <p className="mt-3 text-[15px] text-muted">
          {browserLabel}：已录 {scenarios.filter(({ id }) => recorded.includes(id)).length} / {scenarios.length}
        </p>
        <ol className="mt-6 text-[15px]">
          {scenarios.map(({ id, title }, position) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => select(position)}
                aria-current={position === index ? 'step' : undefined}
                className={`flex w-full justify-between border-b py-1.5 text-left ${
                  position === index ? 'border-ink text-ink' : 'border-rule text-muted hover:text-ink'
                }`}
              >
                <span>
                  {position + 1}. {title}
                </span>
                {recorded.includes(id) && <span aria-label="已录">✓</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby="scenario-title">
        {error && <p className="mb-6 text-cinnabar">读取已有的录制时出错：{error}</p>}
        {done && <p className="mb-6 border-b border-ink pb-4">{browserLabel} 全部录完了。选左边的任意一项可以重录。</p>}
        <h2 id="scenario-title" className="font-hanzi text-2xl font-medium">
          {scenario.title}
        </h2>
        <p className="mt-3 text-[15px] text-muted">请先切换到{scenario.ime}输入。</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[17px]">
          {scenario.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <RecorderField
          key={`${scenario.id}-${attempt}`}
          scenario={scenario}
          onSave={save}
          onRestart={() => setAttempt((value) => value + 1)}
        />
      </section>
    </div>
  )
}
