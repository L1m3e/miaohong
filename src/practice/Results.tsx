import { useLayoutEffect } from 'react'
import { BackupReminder } from '../backup/BackupReminder'
import type { MistakeType } from '../core/pinyin/compare'
import { countMistakes } from '../core/pinyin/mistakes'
import type { Phonetics } from '../core/pinyin/syllable'
import { groupStart, type PracticeText } from '../core/practiceText'
import { charsPerMinute, commonMistakes, scoreGroups, speed } from '../core/score'
import type { Round } from '../core/round'
import type { Session } from '../core/session'
import { formatAccuracy, formatTime, speedUnit } from './format'
import { useSavedResult } from './useSavedResult'

const mistakeNames: [MistakeType, string][] = [
  ['nasal', '前后鼻音'],
  ['retroflex', '平翘舌'],
  ['n-l', 'n 和 l'],
  ['homophone', '同音字选错'],
  ['other', '其他'],
]

interface ResultsProps {
  round: Round
  session: Session
  /** 不能比较读音时是 null，不显示错误分类 */
  phonetics: Phonetics | null
}

/** 一组的文字。中文的词用空格隔开，看得出是一个个词。 */
function groupText({ chars, wordEnds = [] }: PracticeText, start: number, end: number): string {
  return chars
    .slice(start, end)
    .map((char, index) => (wordEnds.includes(start + index) ? ` ${char}` : char))
    .join('')
    .trimStart()
}

const showChar = (char: string) => (char === ' ' ? '空格' : char)

/** 打完一轮后的总成绩 */
export function Results({ round, session, phonetics }: ResultsProps) {
  const { text, commits } = session
  const { language, groupEnds } = text
  const total = scoreGroups(session, 0, groupEnds.length - 1)
  const saved = useSavedResult(round, total)
  const mistakes = phonetics && countMistakes(session, phonetics)
  const types = mistakeNames.filter(([type]) => mistakes?.[type])
  const common = commonMistakes(text, commits)

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
  }, [])

  return (
    <section className="results" aria-label="总成绩" data-testid="results">
      <dl className="results-total">
        <div>
          <dt>速度</dt>
          <dd>
            <span className="results-number">{Math.round(speed(total, language))}</span> {speedUnit(language)}
            {language === 'en' && <span className="results-extra">{Math.round(charsPerMinute(total))} 字符/分</span>}
          </dd>
        </div>
        <div>
          <dt>正确率</dt>
          <dd>
            <span className="results-number">{formatAccuracy(total)}</span>
          </dd>
        </div>
        <div>
          <dt>用时</dt>
          <dd>
            <span className="results-number">{formatTime(total.ms)}</span>
          </dd>
        </div>
      </dl>

      <div className="results-details">
        <div>
          {types.length > 0 && (
            <>
              <h2>错误分类</h2>
              <ul data-testid="mistake-types" className="results-types">
                {types.map(([type, name]) => (
                  <li key={type}>
                    {name} <b>{mistakes![type]}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2>最常打错的字</h2>
          {common.length === 0 && <p>一次都没有打错。</p>}
          {common.length > 0 && (
            <ul data-testid="common-mistakes" className="results-common">
              {common.map(({ expected, count, typed }) => (
                <li key={expected}>
                  <span className="results-char">{showChar(expected)}</span> {count} 次，打成{' '}
                  {typed.slice(0, 4).map(showChar).join('、')}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2>每组的速度</h2>
          <ol data-testid="group-scores" className="results-groups">
            {groupEnds.map((end, group) => {
              const score = scoreGroups(session, group, group)
              return (
                <li key={end}>
                  <span className="results-group-text">{groupText(text, groupStart(text, group), end)}</span>
                  <span>{Math.round(speed(score, language))}</span>
                  <span>{formatAccuracy(score)}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
      <div className="mt-6 -mb-6 empty:hidden">
        {saved ? <BackupReminder /> : <p>这次的成绩没有存下来，浏览器可能不允许这个网站保存数据。</p>}
      </div>
    </section>
  )
}
