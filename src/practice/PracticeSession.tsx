import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { firstMismatch, usesFullPinyin } from '../core/pinyin/letters'
import { countMistakes } from '../core/pinyin/mistakes'
import type { Phonetics } from '../core/pinyin/syllable'
import { groupAt, groupStart, type PracticeText } from '../core/practiceText'
import { createSession, isFinished, reduce, type Commit } from '../core/session'
import type { PinyinMode } from '../store/settings'
import { InputLayer } from './InputLayer'
import { StatusBar } from './StatusBar'
import { TextGroup } from './TextGroup'
import { useQuietPage } from './useQuietPage'
import { useTextareaInput } from './useTextareaInput'

interface PracticeSessionProps {
  text: PracticeText
  phonetics: Phonetics | null
  pinyinMode: PinyinMode
  /** 上一轮的选字记录。换一轮之后不用重新判断用户是不是在用全拼。 */
  previousCommits: readonly Commit[]
  onRestart: (commits: readonly Commit[]) => void
}

const imeHints = { chinese: '请切换到中文输入法', english: '请切换到英文输入' }

export function PracticeSession(props: PracticeSessionProps) {
  const { text, phonetics, pinyinMode, previousCommits, onRestart } = props
  const [session, dispatch] = useReducer(reduce, text, createSession)
  const [focused, setFocused] = useState(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { typed, letters, commits } = session
  const finished = isFinished(session)
  const restart = () => onRestart([...previousCommits, ...commits].slice(-20))
  const restartRef = useRef(restart)
  useEffect(() => {
    restartRef.current = restart
  })
  const finishedRef = useRef(false)
  useEffect(() => {
    finishedRef.current = finished
  }, [finished])

  const onEnter = useCallback(() => {
    if (finishedRef.current) restartRef.current()
  }, [])
  useTextareaInput(textareaRef, dispatch, onEnter)
  useQuietPage(textareaRef, finished)

  const groups = useMemo(
    () => text.groupEnds.map((end, group) => ({ start: groupStart(text, group), chars: text.chars.slice(groupStart(text, group), end) })),
    [text],
  )
  const groupCommits = useMemo(
    () =>
      text.groupEnds.map((end, group) =>
        commits.filter(({ start, chars }) => start < end && start + chars.length > groupStart(text, group)),
      ),
    [text, commits],
  )
  const mismatch =
    phonetics && letters && usesFullPinyin([...previousCommits, ...commits], phonetics.readingsOf)
      ? firstMismatch(letters, typed.length, phonetics, text.chars)
      : null
  const mistakes = finished && phonetics ? countMistakes(session, phonetics) : null
  const activeGroup = finished ? -1 : groupAt(text, typed.length)

  return (
    <>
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
        <p id="practice-text" className="sr-only">
          {text.chars.join('')}
        </p>
        <div aria-hidden="true" className="practice-groups">
          {groups.map(({ start, chars }, group) => (
            <TextGroup
              key={start}
              language={text.language}
              chars={chars}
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
      <StatusBar session={session} mistakes={mistakes} onRestart={restart} />
    </>
  )
}
