import { useCallback, useState } from 'react'
import type { Language } from '../core/practiceText'
import { usePracticeFonts } from '../fonts/usePracticeFonts'
import { PracticeSession } from '../practice/PracticeSession'
import { sampleTexts } from '../practice/texts'

const languages: { value: Language; label: string }[] = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: '英文' },
]

export function PracticePage() {
  const [language, setLanguage] = useState<Language>('zh')
  return (
    <div className="flex flex-1 flex-col pt-8">
      <h1 className="sr-only">练习</h1>
      <fieldset className="practice-options flex gap-6 text-[15px]">
        <legend className="sr-only">语言</legend>
        {languages.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === language}
            onClick={() => setLanguage(value)}
            className={`border-b py-1 transition-colors ${
              value === language ? 'border-ink text-ink' : 'border-transparent text-muted hover:border-rule hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <Practice key={language} language={language} />
    </div>
  )
}

function Practice({ language }: { language: Language }) {
  const text = sampleTexts[language]
  const ready = usePracticeFonts(text)
  const [round, setRound] = useState(0)
  const restart = useCallback(() => setRound((value) => value + 1), [])

  return (
    <div
      data-testid="practice"
      data-ready={ready}
      className={`flex flex-1 flex-col transition-opacity duration-300 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`}
    >
      <PracticeSession key={round} text={text} onRestart={restart} />
    </div>
  )
}
