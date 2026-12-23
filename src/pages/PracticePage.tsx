import { HanziCell } from '../components/HanziCell'
import { usePracticeFonts } from '../fonts/usePracticeFonts'

const line: { char: string; pinyin?: string }[] = [
  { char: '床', pinyin: 'chuáng' },
  { char: '前', pinyin: 'qián' },
  { char: '明', pinyin: 'míng' },
  { char: '月', pinyin: 'yuè' },
  { char: '光', pinyin: 'guāng' },
  { char: '，' },
]
const hanzi = line.map(({ char }) => char).join('')
const pinyin = line.map((cell) => cell.pinyin ?? '').join('')

export function PracticePage() {
  const ready = usePracticeFonts(hanzi, pinyin)

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-20">
      <h1 className="sr-only">练习</h1>
      <p className="sr-only">{hanzi}</p>
      <div
        aria-hidden="true"
        data-testid="practice-line"
        data-ready={ready}
        className={`cells justify-center transition-opacity duration-300 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`}
      >
        {line.map(({ char, pinyin: reading }, index) => (
          <HanziCell key={char} char={char} pinyin={reading} state={index === 0 ? 'current' : 'todo'} />
        ))}
      </div>
      <p className="mt-10 text-[15px] text-muted">范字已经摆好，打字功能还在写。</p>
    </div>
  )
}
