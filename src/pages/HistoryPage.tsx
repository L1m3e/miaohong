import { useCallback, useState } from 'react'
import { BackupPanel } from '../backup/BackupPanel'
import { textButton } from '../components/buttonStyles'
import { OptionGroup } from '../components/OptionGroup'
import { PageTitle } from '../components/PageTitle'
import { totalScore, type Kind, type PracticeResult } from '../core/history'
import type { Language } from '../core/practiceText'
import { speed } from '../core/score'
import { contentName } from '../history/contentName'
import { SpeedChart } from '../history/SpeedChart'
import { formatAccuracy, formatDateTime, formatDuration, formatSpeed, formatTime, speedUnit } from '../practice/format'
import { kindNames, toOptions } from '../practice/labels'
import { listResults, useLive } from '../store/db'
import { useSettings } from '../store/settings'

const languages = toOptions({ zh: '中文', en: '英文' })

/** 图上最多画这么多轮，再多就看不清了 */
const CHART_ROUNDS = 300
const RECENT = 10
const PAGE = 20

export function HistoryPage() {
  // 先显示正在练的语言，在这里切换不影响练习页
  const { language: practising } = useSettings()
  const [language, setLanguage] = useState<Language>(practising)
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const results = useLive(useCallback(() => listResults(language), [language]))
  const loaded = Array.isArray(results)
  const shown = loaded ? results.filter((result) => kind === 'all' || result.kind === kind) : []

  return (
    <>
      <PageTitle title="成绩" />
      <div className="flex flex-wrap gap-x-10 gap-y-2 text-[15px]">
        <OptionGroup
          label="语言"
          options={languages}
          value={language}
          onChange={(value) => {
            setLanguage(value)
            setKind('all')
          }}
        />
        <OptionGroup
          label="内容"
          options={toOptions<Kind | 'all'>({ all: '全部', ...kindNames[language] })}
          value={kind}
          onChange={setKind}
        />
      </div>
      {results === 'failed' && <p className="mt-10">读不到成绩，浏览器可能不允许这个网站保存数据。</p>}
      {loaded && shown.length === 0 && (
        <p className="mt-10 text-[17px] text-muted">还没有成绩。打完一轮以后，速度和正确率会记在这里。</p>
      )}
      {shown.length > 0 && <Records key={`${language}-${kind}`} results={shown} language={language} />}
      {/* 等成绩读出来再显示，否则跳到 #backup 以后又会被推下去 */}
      {results !== undefined && <BackupPanel />}
    </>
  )
}

function Records({ results, language }: { results: readonly PracticeResult[]; language: Language }) {
  const [rows, setRows] = useState(PAGE)
  const recent = totalScore(results.slice(-RECENT))
  const best = results.reduce((fastest, result) => (speed(result, language) > speed(fastest, language) ? result : fastest))
  return (
    <>
      <dl className="mt-10 flex flex-wrap gap-x-14 gap-y-4">
        <div>
          <dt className="text-[15px] text-muted">最近 {Math.min(RECENT, results.length)} 轮</dt>
          <dd>
            <span className="history-number">{Math.round(speed(recent, language))}</span> {speedUnit(language)}
            <span className="ml-3 text-muted">正确率 {formatAccuracy(recent)}</span>
          </dd>
        </div>
        <div>
          <dt className="text-[15px] text-muted">最快的一轮</dt>
          <dd>
            <span className="history-number">{Math.round(speed(best, language))}</span> {speedUnit(language)}
          </dd>
        </div>
        <div>
          <dt className="text-[15px] text-muted">一共练了</dt>
          <dd>
            <span className="history-number">{results.length}</span> 轮
            <span className="ml-3 text-muted">{formatDuration(totalScore(results).ms)}</span>
          </dd>
        </div>
      </dl>

      <div className="mt-10">
        {results.length > 1 ? (
          <SpeedChart results={results.slice(-CHART_ROUNDS)} language={language} />
        ) : (
          <p className="text-[15px] text-muted">再打一轮，这里会画出速度的变化。</p>
        )}
      </div>

      <table className="history-table">
        <caption className="sr-only">每一轮的成绩，最近的在前</caption>
        <thead>
          <tr>
            <th scope="col">时间</th>
            <th scope="col">内容</th>
            <th scope="col">速度</th>
            <th scope="col">正确率</th>
            <th scope="col">用时</th>
          </tr>
        </thead>
        <tbody>
          {results
            .slice(-rows)
            .toReversed()
            .map((result) => (
              <tr key={result.id}>
                <td>{formatDateTime(result.at)}</td>
                <td>{contentName(result)}</td>
                <td>{formatSpeed(result, language)}</td>
                <td>{formatAccuracy(result)}</td>
                <td>{formatTime(result.ms)}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {rows < results.length && (
        <button type="button" className={`${textButton} mt-4 self-start text-[15px]`} onClick={() => setRows(rows + 50)}>
          显示更早的成绩（还有 {results.length - rows} 轮）
        </button>
      )}
    </>
  )
}
