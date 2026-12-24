import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router'
import { lineUnits } from '../core/lineUnits'
import { firstMismatch, usesFullPinyin } from '../core/pinyin/letters'
import type { Phonetics } from '../core/pinyin/syllable'
import { groupAt, groupStart, type PracticeText } from '../core/practiceText'
import type { Round } from '../core/round'
import { createSession, isFinished, reduce, type Commit } from '../core/session'
import type { PinyinMode } from '../store/settings'
import { InputLayer } from './InputLayer'
import { Results } from './Results'
import { StatusBar } from './StatusBar'
import { TextGroup } from './TextGroup'
import { useQuietPage } from './useQuietPage'
import { useTextareaInput } from './useTextareaInput'

interface PracticeSessionProps {
  round: Round
  phonetics: Phonetics | null
  /** 字典加载好了，可以比较读音 */
  canCompare: boolean
  pinyinMode: PinyinMode
  recentCommits: readonly Commit[]
  nextLabel: string | null
  onRepeat: (commits: readonly Commit[]) => void
  onNext: (commits: readonly Commit[]) => void
}

const imeHints = { chinese: '请切换到中文输入法', english: '请切换到英文输入' }

/** 每一组的文字和换行方式，一轮里不会变 */
function describeGroups(text: PracticeText) {
  return text.groupEnds.map((end, group) => {
    const start = groupStart(text, group)
    const chars = text.chars.slice(start, end)
    const wordEnds = text.wordEnds?.filter((wordEnd) => wordEnd > start && wordEnd <= end).map((wordEnd) => wordEnd - start)
    return {
      start,
      chars,
      units: wordEnds ? wordEnds.map((wordEnd, index) => ({ start: wordEnds[index - 1] ?? 0, end: wordEnd })) : lineUnits(chars),
      isWords: wordEnds !== undefined,
      startsParagraph: group > 0 && (text.paragraphStarts?.includes(group) ?? false),
    }
  })
}

export function PracticeSession(props: PracticeSessionProps) {
  const { round, phonetics, canCompare, pinyinMode, recentCommits, nextLabel, onRepeat, onNext } = props
  const { text, title, byline } = round
  const [session, dispatch] = useReducer(reduce, text, createSession)
  const [focused, setFocused] = useState(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { typed, letters, commits } = session
  const finished = isFinished(session)
  const allCommits = [...recentCommits, ...commits].slice(-20)
  const next = () => (nextLabel === null ? onRepeat : onNext)(allCommits)

  // 打完以后按回车开始下一轮。用 ref 保存，这样不用每次输入都重新绑定事件。
  const enterRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    enterRef.current = finished ? next : null
  })
  const onEnter = useCallback(() => enterRef.current?.(), [])
  useTextareaInput(textareaRef, dispatch, onEnter)
  useQuietPage(textareaRef, finished)

  const groups = useMemo(() => describeGroups(text), [text])
  const groupCommits = useMemo(
    () => groups.map((group) => commits.filter(({ start, chars }) => start < group.start + group.chars.length && start + chars.length > group.start)),
    [groups, commits],
  )
  const mismatch =
    phonetics && letters && usesFullPinyin(allCommits, phonetics.readingsOf)
      ? firstMismatch(letters, typed.length, phonetics, text.chars)
      : null
  const activeGroup = finished ? -1 : groupAt(text, typed.length)

  return (
    <>
      <div aria-live="polite">
        {finished && <Results round={round} session={session} phonetics={canCompare ? phonetics : null} />}
      </div>
      {/* 点文字区的任何地方都能继续打字。键盘用户可以直接用 Tab 到达 textarea。 */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        data-testid="practice-text"
        className={`practice-text ${focused || finished ? '' : 'is-paused'}`}
        onMouseDown={(event) => {
          event.preventDefault()
          textareaRef.current?.focus({ preventScroll: true })
        }}
      >
        {title && (
          <header className={`practice-heading ${text.language === 'zh' ? 'font-hanzi' : 'font-latin'}`}>
            <h2>{title}</h2>
            {byline && <p>{byline}</p>}
            {round.kind === 'texts' && text.language === 'zh' && (
              <p>
                <Link to={`/texts/${round.items[0]}/pinyin`} className="border-b border-rule hover:border-ink">
                  修改拼音
                </Link>
              </p>
            )}
          </header>
        )}
        <p id="practice-text" className="sr-only">
          {groups.map(({ chars }) => chars.join('')).join('\n')}
        </p>
        <div aria-hidden="true" className="practice-groups">
          {groups.map(({ start, chars, units, isWords, startsParagraph }, group) => (
            <TextGroup
              key={start}
              language={text.language}
              chars={chars}
              units={units}
              isWords={isWords}
              startsParagraph={startsParagraph}
              typed={typed.slice(start, start + chars.length)}
              active={group === activeGroup}
              start={start}
              commits={groupCommits[group]!}
              phonetics={phonetics}
              pinyinMode={pinyinMode}
            />
          ))}
        </div>
        <InputLayer
          textareaRef={textareaRef}
          language={text.language}
          letters={letters}
          mismatch={mismatch}
          hint={session.imeHint ? imeHints[session.imeHint] : ''}
          onFocusChange={setFocused}
        />
        {!focused && !finished && <p className="paused-note">已暂停，点一下这里继续</p>}
      </div>
      <StatusBar session={session} nextLabel={nextLabel} onRepeat={() => onRepeat(allCommits)} onNext={next} />
    </>
  )
}
