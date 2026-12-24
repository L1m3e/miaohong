import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { textButton } from '../components/buttonStyles'
import { HanziCell } from '../components/HanziCell'
import { OptionGroup } from '../components/OptionGroup'
import { PageTitle } from '../components/PageTitle'
import { isHanzi } from '../core/content'
import { lineUnits } from '../core/lineUnits'
import { annotateText, applyReadings, type OwnText } from '../core/ownText'
import { parsePinyin } from '../core/pinyin/syllable'
import { groupStart } from '../core/practiceText'
import { ownTextRound } from '../core/round'
import { useDictionary, type Dictionary } from '../pinyin/useDictionary'
import { setReading } from '../store/db'

/** 看一篇中文文本的拼音，点一个字可以改 */
export function PinyinEditor({ text }: { text: OwnText }) {
  const { settled, dictionary } = useDictionary(true)
  return (
    <>
      <PageTitle title="修改拼音">
        <Link to="/texts" className={textButton}>
          回到我的文本
        </Link>
      </PageTitle>
      <p className="max-w-[40em] text-[15px] leading-relaxed text-muted">
        拼音是自动标的，多音字可能标错。点一个字就能改，马上保存。带虚线的是多音字，加粗的是你改过的。
      </p>
      {settled && !dictionary && <p className="mt-8">拼音字典没有加载成功。请检查网络，然后刷新页面。</p>}
      {dictionary && <Cells text={text} dictionary={dictionary} />}
    </>
  )
}

function Cells({ text, dictionary }: { text: OwnText; dictionary: Dictionary }) {
  const [selected, setSelected] = useState<number | null>(null)
  const { content, form, readings } = text

  /** 分组、自动标的拼音，和每个字是全文第几个汉字。改拼音时不用重新算。 */
  const { practice, auto, ordinals } = useMemo(() => {
    const round = ownTextRound({ id: '', title: '', form, content, readings: {}, createdAt: 0, updatedAt: 0 })
    let count = 0
    return {
      practice: round.text,
      auto: annotateText(round.text, dictionary.annotate, {}),
      ordinals: round.text.chars.map((char) => (isHanzi(char) ? count++ : null)),
    }
  }, [content, form, dictionary])
  const pinyin = applyReadings(practice.chars, auto, readings)

  return (
    <>
      <div className="pinyin-editor">
        <h2 className="mb-4 font-hanzi text-2xl">{text.title}</h2>
        {practice.groupEnds.map((end, group) => {
          const start = groupStart(practice, group)
          return (
            <div key={end} className={`cells ${group > 0 && practice.paragraphStarts?.includes(group) ? 'cells-paragraph' : ''}`}>
              {lineUnits(practice.chars.slice(start, end)).map((unit) => (
                <span key={unit.start} className="cell-unit">
                  {practice.chars.slice(start + unit.start, start + unit.end).map((char, offset) => {
                    const index = start + unit.start + offset
                    const ordinal = ordinals[index]!
                    if (ordinal === null) return <HanziCell key={index} char={char} />
                    const polyphone = dictionary.tonedReadings(char).length > 1
                    return (
                      <button
                        key={index}
                        type="button"
                        // 一篇可能有几千个字，用 Tab 只经过多音字
                        tabIndex={polyphone ? 0 : -1}
                        aria-pressed={selected === index}
                        data-polyphone={polyphone || undefined}
                        data-changed={ordinal in readings || undefined}
                        onClick={() => setSelected(index)}
                      >
                        <HanziCell char={char} pinyin={pinyin[index]} />
                      </button>
                    )
                  })}
                </span>
              ))}
            </div>
          )
        })}
      </div>
      {selected !== null && (
        <ReadingPanel
          key={selected}
          char={practice.chars[selected]!}
          current={pinyin[selected]!}
          options={[...new Set([auto[selected]!, ...dictionary.tonedReadings(practice.chars[selected]!), pinyin[selected]!])]}
          onChange={(reading) =>
            void setReading(text.id, ordinals[selected]!, reading === auto[selected] ? null : reading)
          }
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}

interface ReadingPanelProps {
  char: string
  current: string
  options: readonly string[]
  onChange: (reading: string) => void
  onClose: () => void
}

/** 固定在窗口底部，选一个字的读音 */
function ReadingPanel({ char, current, options, onChange, onClose }: ReadingPanelProps) {
  const [input, setInput] = useState('')
  const [invalid, setInvalid] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const reading = parsePinyin(input)
    setInvalid(reading === null)
    if (reading === null) return
    onChange(reading)
    setInput('')
  }

  return (
    <section className="reading-panel" aria-label={`改"${char}"的拼音`}>
      <span className="font-hanzi text-3xl">{char}</span>
      <div className="font-latin text-lg">
        <OptionGroup
          label="读音"
          options={options.map((reading) => ({ value: reading, label: reading }))}
          value={current}
          onChange={onChange}
        />
      </div>
      <form onSubmit={submit} className="flex items-baseline gap-3 text-[15px]">
        <label className="flex items-baseline gap-3">
          <span className="text-muted">其他读音</span>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="例如 zhao1"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={invalid}
            className="w-28 border-b border-rule bg-transparent py-1"
          />
        </label>
        <button type="submit" className={textButton}>
          确定
        </button>
        <span role="alert" className="text-cinnabar">
          {invalid && '写成 zhao1 或 zhāo 这样'}
        </span>
      </form>
      <button type="button" className={`${textButton} ml-auto text-[15px]`} onClick={onClose}>
        关闭
      </button>
    </section>
  )
}
