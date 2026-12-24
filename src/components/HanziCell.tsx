import type { ReactNode } from 'react'

export type CellState = 'todo' | 'current' | 'ok' | 'wrong'

interface HanziCellProps {
  char: string
  /** 带声调的拼音。标点没有拼音，上方留空。 */
  pinyin?: string
  state?: CellState
  /** 显示在字下方的内容，例如打成了哪个字 */
  below?: ReactNode
}

export function HanziCell({ char, pinyin, state = 'ok', below }: HanziCellProps) {
  return (
    <span className="cell" data-state={state}>
      <span className="cell-pinyin">{pinyin}</span>
      <span className="cell-char">{char}</span>
      <span className="cell-below">{below}</span>
    </span>
  )
}
