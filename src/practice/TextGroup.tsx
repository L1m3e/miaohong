import { memo } from 'react'
import { HanziCell, type CellState } from '../components/HanziCell'
import { judge } from '../core/judge'
import type { LineUnit } from '../core/lineUnits'
import { compareReadings } from '../core/pinyin/compare'
import { spelledAt } from '../core/pinyin/letters'
import type { Phonetics } from '../core/pinyin/syllable'
import type { Language } from '../core/practiceText'
import type { Commit } from '../core/session'
import type { PinyinMode } from '../store/settings'
import { TypedInstead } from './TypedInstead'

interface TextGroupProps {
  language: Language
  chars: readonly string[]
  /** 换行时不能拆开的小块 */
  units: readonly LineUnit[]
  /** units 是一个个词，词和词之间空开 */
  isWords: boolean
  /** 前面空一行 */
  startsParagraph: boolean
  /** 这一组里已经打的字 */
  typed: readonly string[]
  /** 当前位置在这一组里 */
  active: boolean
  /** 这一组第一个字在整段文字里的位置 */
  start: number
  /** 和这一组有关的选字记录 */
  commits: readonly Commit[]
  /** 只有中文有。字典还没加载好时是 null。 */
  phonetics: Phonetics | null
  pinyinMode: PinyinMode
}

function stateOf({ chars, typed, active }: TextGroupProps, index: number): CellState {
  if (index < typed.length) return judge(chars[index]!, typed[index]!, false) === 'correct' ? 'ok' : 'wrong'
  return active && index === typed.length ? 'current' : 'todo'
}

function HanziGroup(props: TextGroupProps) {
  const { chars, units, isWords, startsParagraph, typed, start: groupStart, commits, phonetics, pinyinMode } = props

  const cell = (index: number) => {
    const state = stateOf(props, index)
    const wrong = state === 'wrong'
    const position = groupStart + index
    const pinyin = phonetics?.pinyin[position] ?? ''
    const shown = pinyinMode === 'always' || (pinyinMode === 'on-error' && wrong)
    const char = typed[index]
    const comparison =
      wrong && phonetics && char !== undefined
        ? compareReadings(pinyin, phonetics.readingsOf(char), spelledAt(commits, position, phonetics.readingsOf))
        : null
    return (
      <HanziCell
        key={index}
        char={chars[index]!}
        pinyin={shown ? pinyin : undefined}
        state={state}
        below={wrong && char !== undefined && <TypedInstead char={char} comparison={comparison} />}
      />
    )
  }

  return (
    <div className={`cells ${isWords ? 'cells-words' : ''} ${startsParagraph ? 'cells-paragraph' : ''}`}>
      {units.map(({ start, end }) => (
        <span key={start} className="cell-unit">
          {Array.from({ length: end - start }, (_, offset) => cell(start + offset))}
        </span>
      ))}
    </div>
  )
}

function LatinGroup(props: TextGroupProps) {
  return (
    <p className={`latin-line ${props.startsParagraph ? 'latin-paragraph' : ''}`}>
      {props.chars.map((char, index) => (
        // 字的位置不会变，序号就是它的身份
        // oxlint-disable-next-line react/no-array-index-key
        <span key={index} data-state={stateOf(props, index)} data-space={char === ' ' || undefined}>
          {char}
        </span>
      ))}
    </p>
  )
}

const sameItems = (a: readonly unknown[], b: readonly unknown[]) =>
  a === b || (a.length === b.length && a.every((item, index) => item === b[index]))

/** 每次输入只重画有变化的那一组。 */
export const TextGroup = memo(
  (props: TextGroupProps) => (props.language === 'zh' ? <HanziGroup {...props} /> : <LatinGroup {...props} />),
  (a, b) =>
    a.chars === b.chars &&
    a.active === b.active &&
    a.phonetics === b.phonetics &&
    a.pinyinMode === b.pinyinMode &&
    sameItems(a.typed, b.typed) &&
    sameItems(a.commits, b.commits),
)
TextGroup.displayName = 'TextGroup'
