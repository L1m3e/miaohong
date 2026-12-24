import { useCallback, useMemo, useState } from 'react'
import { OptionGroup } from '../components/OptionGroup'
import type { Language } from '../core/practiceText'
import type { Commit } from '../core/session'
import { usePracticeFonts } from '../fonts/usePracticeFonts'
import { useDictionary } from '../pinyin/useDictionary'
import { PracticeSession } from '../practice/PracticeSession'
import { sampleTexts } from '../practice/texts'
import { updateSettings, useSettings, type PinyinMode } from '../store/settings'

const languages: { value: Language; label: string }[] = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: '英文' },
]

const pinyinModes: { value: PinyinMode; label: string }[] = [
  { value: 'always', label: '一直显示' },
  { value: 'on-error', label: '打错才显示' },
  { value: 'never', label: '不显示' },
]

export function PracticePage() {
  const [language, setLanguage] = useState<Language>('zh')
  const { pinyin } = useSettings()
  return (
    <div className="flex flex-1 flex-col pt-8">
      <h1 className="sr-only">练习</h1>
      <div className="practice-options flex flex-wrap justify-between gap-x-10 gap-y-2 text-[15px]">
        <OptionGroup label="语言" options={languages} value={language} onChange={setLanguage} />
        {language === 'zh' && (
          <OptionGroup
            label="拼音"
            showLabel
            options={pinyinModes}
            value={pinyin}
            onChange={(mode) => updateSettings({ pinyin: mode })}
          />
        )}
      </div>
      <Practice key={language} language={language} pinyinMode={pinyin} />
    </div>
  )
}

function Practice({ language, pinyinMode }: { language: Language; pinyinMode: PinyinMode }) {
  const text = sampleTexts[language]
  const fontsReady = usePracticeFonts(text)
  const { settled, dictionary } = useDictionary(language === 'zh')
  const ready = fontsReady && settled
  const phonetics = useMemo(
    () => dictionary && { pinyin: dictionary.annotate(text.chars), readingsOf: dictionary.readingsOf },
    [dictionary, text],
  )
  const [round, setRound] = useState<{ id: number; previousCommits: readonly Commit[] }>({ id: 0, previousCommits: [] })
  const restart = useCallback(
    (commits: readonly Commit[]) => setRound(({ id }) => ({ id: id + 1, previousCommits: commits })),
    [],
  )

  return (
    <div
      data-testid="practice"
      data-ready={ready}
      className={`flex flex-1 flex-col transition-opacity duration-300 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`}
    >
      <PracticeSession
        key={round.id}
        text={text}
        phonetics={phonetics}
        pinyinMode={pinyinMode}
        previousCommits={round.previousCommits}
        onRestart={restart}
      />
    </div>
  )
}
