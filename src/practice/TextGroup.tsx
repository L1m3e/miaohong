import { memo } from 'react'
import { HanziCell, type CellState } from '../components/HanziCell'
import { judge } from '../core/judge'
import { lineUnits } from '../core/lineUnits'
import type { Language } from '../core/practiceText'

interface TextGroupProps {
  language: Language
  chars: readonly string[]
  /** 这一组里已经打的字 */
  typed: readonly string[]
  /** 当前位置在这一组里 */
  active: boolean
}

function stateOf({ chars, typed, active }: TextGroupProps, index: number): CellState {
  if (index < typed.length) return judge(chars[index]!, typed[index]!, false) === 'correct' ? 'ok' : 'wrong'
  return active && index === typed.length ? 'current' : 'todo'
}

function HanziGroup(props: TextGroupProps) {
  const { chars, typed } = props
  return (
    <div className="cells">
      {lineUnits(chars).map(({ start, end }) => (
        <span key={start} className="cell-unit">
          {chars.slice(start, end).map((char, offset) => {
            const index = start + offset
            const state = stateOf(props, index)
            return <HanziCell key={index} char={char} state={state} below={state === 'wrong' ? typed[index] : undefined} />
          })}
        </span>
      ))}
    </div>
  )
}

function LatinGroup(props: TextGroupProps) {
  return (
    <p className="latin-line">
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

const sameItems = (a: readonly string[], b: readonly string[]) =>
  a === b || (a.length === b.length && a.every((item, index) => item === b[index]))

/** 每次输入只重画有变化的那一组。 */
export const TextGroup = memo(
  (props: TextGroupProps) => (props.language === 'zh' ? <HanziGroup {...props} /> : <LatinGroup {...props} />),
  (a, b) => a.chars === b.chars && a.active === b.active && sameItems(a.typed, b.typed),
)
TextGroup.displayName = 'TextGroup'
