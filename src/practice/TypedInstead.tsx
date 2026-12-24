import type { Comparison } from '../core/pinyin/compare'

interface TypedInsteadProps {
  /** 打成的字 */
  char: string
  /** 没法比较读音时是 null，例如标点，或者字典还没加载好 */
  comparison: Comparison | null
}

/** 打错的字下方的说明：读音不同就显示打成的拼音，读音相同就标"同音字"。 */
export function TypedInstead({ char, comparison }: TypedInsteadProps) {
  if (comparison === null) return char
  if (comparison.kind === 'homophone') {
    return (
      <>
        {char}
        <span className="typed-note">同音字</span>
      </>
    )
  }
  return (
    <span className="typed-pinyin">
      {comparison.parts.map(({ letters, kind }, index) => (
        // 每次都整个重新算，没有别的身份可用
        // oxlint-disable-next-line react/no-array-index-key
        <span key={index} data-kind={kind}>
          {letters}
        </span>
      ))}
    </span>
  )
}
