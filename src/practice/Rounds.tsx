import { useMemo, useState } from 'react'
import { annotateText } from '../core/ownText'
import type { Phonetics } from '../core/pinyin/syllable'
import type { Round } from '../core/round'
import type { Commit } from '../core/session'
import { usePracticeFonts } from '../fonts/usePracticeFonts'
import { useDictionary } from '../pinyin/useDictionary'
import type { PinyinMode } from '../store/settings'
import { PracticeSession } from './PracticeSession'

interface RoundsProps {
  /** 选了别的内容时会变，变了就重新抽 */
  selection: string
  /** 抽一轮，尽量避开 previous 里的内容 */
  draw: (previous: readonly string[]) => Round
  /** 下一轮的内容由选项决定时，在这里改选项。没有就直接再抽一轮。 */
  onNext?: () => void
  /** null 表示没有别的内容可以换，只能再打一遍 */
  nextLabel: string | null
  pinyinMode: PinyinMode
}

interface Current {
  id: number
  selection: string
  round: Round
}

const noReadings = () => []

/** 一轮接一轮地练同一类内容 */
export function Rounds({ selection, draw, onNext, nextLabel, pinyinMode }: RoundsProps) {
  const [current, setCurrent] = useState<Current>(() => ({ id: 0, selection, round: draw([]) }))
  // 最近的选字记录。换一轮之后不用重新判断用户是不是在用全拼。
  const [recentCommits, setRecentCommits] = useState<readonly Commit[]>([])
  if (current.selection !== selection) {
    setCurrent({ id: current.id + 1, selection, round: draw(current.round.items) })
  }

  const { id, round } = current
  const zh = round.text.language === 'zh'
  const fontsReady = usePracticeFonts(round)
  const { settled, dictionary } = useDictionary(zh)
  const ready = fontsReady && settled
  const phonetics = useMemo<Phonetics | null>(() => {
    if (!zh) return null
    // 没有字典时，自带的内容仍然可以显示拼音，只是不能比较读音。自己的文本只有手动改过的拼音。
    const pinyin = round.pinyin ?? annotateText(round.text, dictionary?.annotate ?? noReadings, round.readings ?? {})
    return { pinyin, readingsOf: dictionary?.readingsOf ?? noReadings }
  }, [zh, round, dictionary])

  const start = (next: Round) => setCurrent({ id: id + 1, selection, round: next })

  return (
    <div
      data-testid="practice"
      data-ready={ready}
      className={`flex flex-1 flex-col transition-opacity duration-300 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`}
    >
      <PracticeSession
        key={id}
        round={round}
        phonetics={phonetics}
        canCompare={dictionary !== null}
        pinyinMode={pinyinMode}
        recentCommits={recentCommits}
        nextLabel={nextLabel}
        onRepeat={(commits) => {
          setRecentCommits(commits)
          start(round)
        }}
        onNext={(commits) => {
          setRecentCommits(commits)
          if (onNext) onNext()
          else start(draw(round.items))
        }}
      />
    </div>
  )
}
