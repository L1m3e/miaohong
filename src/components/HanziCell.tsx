interface HanziCellProps {
  char: string
  /** 带声调的拼音。标点没有拼音，上方留空。 */
  pinyin?: string
  state?: 'todo' | 'current' | 'done'
}

export function HanziCell({ char, pinyin, state = 'done' }: HanziCellProps) {
  return (
    <span className="cell" data-state={state}>
      <span className="cell-pinyin">{pinyin}</span>
      <span className="cell-char">{char}</span>
    </span>
  )
}
